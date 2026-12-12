const { parseCron, matchesCron } = require('./src/cron-parser');

async function runWithRetry(fn, { maxRetries = 3, baseDelayMs = 100, factor = 2 } = {}) {
  let attempt = 0;
  while (true) {
    try {
      attempt++;
      const result = await fn(attempt);
      return { ok: true, attempts: attempt, result };
    } catch (err) {
      if (attempt > maxRetries) {
        return { ok: false, attempts: attempt, error: err.message };
      }
      const delay = baseDelayMs * Math.pow(factor, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

class NanoScheduler {
  constructor() {
    this.jobs = [];
    this.timer = null;
    this.lastTickMinute = -1;
  }

  addJob({ name, cron, task, retries = 2, baseDelayMs = 100, onResult = null }) {
    const schedule = parseCron(cron);
    this.jobs.push({ name, cron, schedule, task, retries, baseDelayMs, onResult });
  }

  async tick(now = new Date()) {
    const currentMinute = Math.floor(now.getTime() / 60_000);
    if (currentMinute === this.lastTickMinute) return [];
    this.lastTickMinute = currentMinute;

    const results = [];
    for (const job of this.jobs) {
      if (matchesCron(job.schedule, now)) {
        const outcome = await runWithRetry(job.task, {
          maxRetries: job.retries,
          baseDelayMs: job.baseDelayMs
        });
        const record = { job: job.name, timestamp: now.toISOString(), ...outcome };
        if (job.onResult) job.onResult(record);
        results.push(record);
      }
    }
    return results;
  }

  start(pollMs = 1000) {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.tick(new Date());
    }, pollMs);
    this.timer.unref();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

module.exports = { NanoScheduler, runWithRetry };
