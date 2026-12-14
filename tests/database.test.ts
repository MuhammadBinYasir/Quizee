import mongoose from "mongoose";
import test from "node:test";
import assert from "node:assert/strict";
import Quiz from "../lib/models/quiz.model";
import User from "../lib/models/user.model";
import { advance, runs } from "../lib/attempts";
import { dashboard } from "../lib/dashboard";
import type { PlayState } from "../lib/quiz";

const uri = process.env.TEST_MONGODB_URI;
test(
  "replica set: parallel finishes, retries, isolation, deadlines, revisions, pagination",
  { skip: !uri },
  async () => {
    if (!uri?.startsWith("mongodb://127.0.0.1:"))
      throw Error("Use a disposable local replica set");
    await mongoose.connect(uri, {
      dbName: "quizee_test_" + new mongoose.Types.ObjectId(),
      serverSelectionTimeoutMS: 5000,
    });
    try {
      const [a, b] = await User.create(
        ["a", "b"].map((name) => ({
          name,
          email: name + "@example.org",
          username: name,
        })),
      );
      const data = {
        title: "Quiz",
        desc: "Example",
        userId: a._id,
        category: "Science",
        visibility: "public",
        total: 1,
        questions: [
          { question: "Test", options: ["A", "B", "C", "D"], ans: "2" },
        ],
      };
      const quiz = await Quiz.create(data);
      const id = String(quiz._id);
      const start = async (actor = a._id) =>
        (await advance(actor, id)) as PlayState;
      const first = await start(),
        other = await start(b._id);
      assert.equal((await start()).token, first.token);
      assert.equal("ans" in first.prompts[0], false);
      const move = { token: first.token, index: 0, answer: 1 };
      assert.ok("error" in (await advance(b._id, id, move)));
      await Promise.all([
        advance(a._id, id, move),
        advance(a._id, id, move),
        advance(b._id, id, { ...move, token: other.token, answer: 0 }),
      ]);
      const saved = await Quiz.findById(id);
      assert.equal(saved.attempts, 2);
      assert.equal(Number(saved.ratio), 50);
      assert.equal((await User.findById(a._id)).takens.length, 1);
      assert.ok("error" in (await start()));
      await Quiz.updateOne({ _id: id }, { maxAttempts: 2, minutes: 1 });
      const retry = await start();
      assert.ok(retry.deadline);
      await runs().updateOne({ token: retry.token }, { $set: { deadline: 1 } });
      const late = (await advance(a._id, id, {
        ...move,
        token: retry.token,
      })) as PlayState;
      assert.equal(late.review?.score, 0);
      const pending = await start(b._id);
      await Quiz.updateOne({ _id: id }, { $inc: { revision: 1 } });
      assert.ok(
        "error" in
          (await advance(b._id, id, { ...move, token: pending.token })),
      );
      await Quiz.insertMany(
        Array.from({ length: 10 }, (_, i) => ({ ...data, title: "Copy " + i })),
      );
      const page = await dashboard(a._id, { q: "Copy", page: "2" });
      assert.equal(page.totalQuizzes, 11);
      assert.equal(page.count, 10);
      assert.equal(page.items.length, 1);
      assert.equal(page.totalTakens, 2);
      assert.equal(page.totalAttempts, 3);
      assert.ok(!("questions" in page.items[0]));
    } finally {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  },
);
