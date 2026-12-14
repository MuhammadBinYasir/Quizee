// Run on an independent scheduler so a Vercel outage also triggers an alert.
import { readFile, writeFile } from "node:fs/promises";
const { QUIZEE_URL, ALERT_WEBHOOK_URL, QUIZEE_STATE_FILE } = process.env;
if (!QUIZEE_URL || !ALERT_WEBHOOK_URL || !QUIZEE_STATE_FILE)
  throw Error("Missing monitor configuration");
if (new URL(ALERT_WEBHOOK_URL).protocol !== "https:")
  throw Error("HTTPS webhook required");
async function check() {
  try {
    const response = await fetch(new URL("/api/health", QUIZEE_URL), {
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    return response.ok && (await response.json()).healthy === true;
  } catch {
    return false;
  }
}
const previous = await readFile(QUIZEE_STATE_FILE, "utf8").catch((e) => {
  if (e.code === "ENOENT") return "up";
  throw e;
});
const state = (await check()) || (await check()) ? "up" : "down";
if (state !== previous) {
  const text =
    state === "up"
      ? "Quizee health check recovered."
      : "Quizee health check failed twice. Check Vercel and MongoDB.";
  const response = await fetch(ALERT_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) throw Error("Alert delivery failed");
  await writeFile(QUIZEE_STATE_FILE, state, { mode: 0o600 });
}
console.log("Quizee health:", state);
if (state === "down") process.exitCode = 1;
