#!/usr/bin/env node
const fs = require('fs');
const { execSync } = require('child_process');
const { NanoScheduler } = require('../index');

const [, , cmd, arg1, arg2] = process.argv;

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log(`
NanoCron v1.0.0 - Zero-Dependency Cron Scheduler & Retry Daemon

Usage:
  nanocron run "<cron>" "<shellCommand>"   Run a shell command on a 5-field cron schedule
  nanocron config <jobs.json>              Run multiple jobs defined in a JSON array
`);
  process.exit(0);
}

const scheduler = new NanoScheduler();

if (cmd === 'run') {
  if (!arg1 || !arg2) {
    console.error('Usage: nanocron run "<cron>" "<shellCommand>"');
    process.exit(1);
  }
  scheduler.addJob({
    name: arg2,
    cron: arg1,
    task: () => execSync(arg2, { stdio: 'inherit' }),
    onResult: (r) => console.log(`[NanoCron] ${r.timestamp} | ${r.job} -> ok=${r.ok} (attempts=${r.attempts})`)
  });
} else if (cmd === 'config') {
  const jobs = JSON.parse(fs.readFileSync(arg1, 'utf8'));
  for (const j of jobs) {
    scheduler.addJob({
      name: j.name || j.command,
      cron: j.cron,
      retries: j.retries ?? 2,
      task: () => execSync(j.command, { stdio: 'inherit' }),
      onResult: (r) => console.log(`[NanoCron] ${r.timestamp} | ${r.job} -> ok=${r.ok} (attempts=${r.attempts})`)
    });
  }
}

console.log(`[NanoCron] Scheduler started with ${scheduler.jobs.length} job(s). Press Ctrl+C to stop.`);
scheduler.start(1000);
setInterval(() => {}, 60_000);
