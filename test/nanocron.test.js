const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCron, matchesCron } = require('../src/cron-parser');
const { NanoScheduler, runWithRetry } = require('../index');

test('parseCron supports wildcards, steps, ranges, and lists', () => {
  const sched = parseCron('*/15 9-17 1,15 * 1-5');
  assert.deepEqual([...sched.minutes], [0, 15, 30, 45]);
  assert.equal(sched.hours.has(12), true);
  assert.equal(sched.hours.has(20), false);
  assert.equal(matchesCron(sched, new Date(2026, 11, 15, 10, 30)), true);
});

test('runWithRetry retries transient failures with backoff', async () => {
  let count = 0;
  const res = await runWithRetry(
    async () => {
      count++;
      if (count < 3) throw new Error('temporary failure');
      return 'recovered';
    },
    { maxRetries: 3, baseDelayMs: 10 }
  );
  assert.equal(res.ok, true);
  assert.equal(res.attempts, 3);
  assert.equal(res.result, 'recovered');
});

test('NanoScheduler executes matching jobs once per minute', async () => {
  const scheduler = new NanoScheduler();
  let ran = 0;
  scheduler.addJob({
    name: 'hourly-sync',
    cron: '0 * * * *',
    task: async () => ++ran
  });

  const targetTime = new Date(2026, 11, 13, 0, 0, 10);
  const first = await scheduler.tick(targetTime);
  const duplicate = await scheduler.tick(new Date(2026, 11, 13, 0, 0, 45));

  assert.equal(first.length, 1);
  assert.equal(duplicate.length, 0);
  assert.equal(ran, 1);
});
