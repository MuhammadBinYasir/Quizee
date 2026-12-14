# Quiz delivery

Use Node 24 and MongoDB Atlas or a replica set. Configure MONGODB_URI and a unique, random JWT_SECRET per deployment environment. Missing JWT_SECRET disables sign-in. Use a separate database and signing key for preview. Never commit environment files.

## Compatibility and limits

Existing quizzes default to one lifetime attempt per account, no shuffle, no deadline and no schedule. Maximums are 100 questions with four options, 20 attempts and 240 minutes. Schedule inputs use browser local time and are stored in UTC. Save creates a revision. Existing completed scores count towards the lifetime limit. A revision change invalidates unfinished runs. Private quizzes are owner-editable and previewable only.

Next and Finish commit answers. Timers count from Start, including time away. Only submitted answers count. The active page requests completion on expiry. If closed, the server finalizes an expired run on the next interaction. No background submission job runs. Reports aggregate best scores across revisions and question accuracy only for the current revision. Old records do not include item-level results.

The quiz_runs collection stores one record per attempt with the order and answer indexes. Retain these records for item analysis. Keep the existing embedded histories for compatibility. Monitor the MongoDB document size limit for high-volume quizzes. Before large deployments create indexes on quiz_runs for {quizId:1,actor:1,token:1} and {quizId:1,revision:1,completed:1}.

Local drafts live in browser storage keyed by user and quiz. Restore or discard them on this device. Publishing clears them. Preview is ungraded practice in editor order without a timer.

## Health checks and alerting

GET /api/health returns 200 after a MongoDB ping or 503 on failure. Run the following command every five minutes from one independent scheduler with a persistent writable state directory. Keep its environment in the scheduler's secret store.

    node scripts/monitor.mjs

- QUIZEE_URL is the deployed origin.
- QUIZEE_STATE_FILE is a persistent path such as /var/lib/quizee/health.
- ALERT_WEBHOOK_URL is an HTTPS endpoint that accepts a JSON text field.

The monitor retries a failed check once. It sends a generic outage or recovery message on transitions only, and exits nonzero while down. Failed delivery leaves the prior state intact for retry. Alerting requires scheduler configuration after deployment. No webhook is embedded or called by the tests.

## Verify on a disposable local replica set

    npm ci --legacy-peer-deps
    TEST_MONGODB_URI=mongodb://127.0.0.1:27038 npm test
    npm run build

The database test creates and drops its own random database. Without TEST_MONGODB_URI it skips that test. For the browser test install Python Playwright and Chromium, set MONGODB_URI to a disposable local database and JWT_SECRET to a test-only secret, then start the production build.

    npm run start -- -H 127.0.0.1 -p 3182

In another terminal run npm run test:e2e. Set CHROMIUM_PATH for a system Chromium binary. The browser test creates two accounts and quiz data. Never point the local server at production.
