import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("notify once on failure and once on recovery", async () => {
  const file = join(await mkdtemp(join(tmpdir(), "quizee-")), "state");
  process.env.QUIZEE_STATE_FILE = file;
  process.env.QUIZEE_URL = "https://example.invalid";
  process.env.ALERT_WEBHOOK_URL = "https://example.invalid/hook";
  let healthy = false;
  const alerts: string[] = [];
  const original = global.fetch;
  global.fetch = async (url, opts) => {
    if (opts?.method === "POST") alerts.push(String(opts.body));
    return Response.json({ healthy });
  };
  try {
    for (const key of [1, 2, 3]) {
      healthy = key === 3;
      await import("../scripts/monitor.mjs?run=" + key);
      assert.equal(process.exitCode ?? 0, healthy ? 0 : 1);
      process.exitCode = 0;
    }
    assert.equal(alerts.length, 2);
    assert.match(alerts[0], /failed/);
    assert.match(alerts[1], /recovered/);
    assert.equal(await readFile(file, "utf8"), "up");
  } finally {
    global.fetch = original;
  }
});
