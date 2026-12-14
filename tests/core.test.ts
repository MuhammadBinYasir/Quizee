import test from "node:test";
import assert from "node:assert/strict";
import { quizSchema, availability, grade } from "../lib/quiz";
import { csv, leaderboard, resultRows } from "../lib/report";

const q = {
  question: "Planet?",
  options: ["Mars", "Sun", "Moon", "Pluto"],
  ans: "1",
  explanation: "Mars is a planet",
};
const input = {
  title: "Space",
  category: "Science",
  visibility: "public",
  desc: "Astronomy",
  questions: [q],
};
test("legacy input and malformed JSON data", () => {
  assert.equal(quizSchema.parse(input).maxAttempts, 1);
  for (const invalid of [
    { ans: 5 },
    { options: [] },
    { options: ["A", "a", "B", "C"] },
    { question: "  " },
  ]) {
    assert.equal(
      quizSchema.safeParse({ ...input, questions: [{ ...q, ...invalid }] })
        .success,
      false,
    );
  }
  assert.equal(
    quizSchema.safeParse({
      ...input,
      opens: new Date(3).toISOString(),
      closes: new Date(2).toISOString(),
    }).success,
    false,
  );
});
test("opening is inclusive and closing exclusive", () => {
  const rules = quizSchema.parse({
    ...input,
    opens: new Date(1).toISOString(),
    closes: new Date(3).toISOString(),
  });
  assert.ok(availability(rules, 0));
  assert.equal(availability(rules, 1), "");
  assert.ok(availability(rules, 3));
});
test("grade against one-based keys and count skipped questions as missed", () => {
  assert.deepEqual(grade([q, q], [0]), {
    score: 1,
    keys: [0, 0],
    explanations: [q.explanation, q.explanation],
  });
});
test("leaderboard keeps best score and CSV escapes names and formula prefixes", () => {
  const rows = resultRows(
    [0, 1].map((n) => ({
      _id: String(n),
      obtained: n,
      total: 1,
      userId: { _id: "1", username: "test", name: '=A,"B"' },
    })),
  );
  assert.deepEqual(leaderboard(rows), [rows[1]]);
  assert.ok(csv(rows).includes(`"'=A,""B"""`));
});
