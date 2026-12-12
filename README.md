# NanoCron v1.0.0

Zero-dependency Node.js 5-field cron expression parser, task scheduler, and exponential-backoff retry daemon.

## Features
- **Standard 5-Field Cron Parser (`src/cron-parser.js`):** Supports wildcards (`*`), step intervals (`*/15`), ranges (`9-17`), and comma lists (`1,15,30`).
- **Exponential-Backoff Retry Runner (`runWithRetry`):** Automatically retries flaky API calls, webhooks, or shell commands with configurable backoff multipliers.
- **Duplicate-Tick Protection (`NanoScheduler`):** Guarantees each scheduled job runs at most once per matching minute.

## Quick Start
    node bin/nanocron.js run "*/5 * * * *" "node sync.js"
    npm test
