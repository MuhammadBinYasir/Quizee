import { randomInt, randomUUID } from "node:crypto";
import mongoose, { Types } from "mongoose";
import User from "./models/user.model";
import Quiz from "./models/quiz.model";
import {
  availability,
  grade,
  rulesOf,
  type PlayState,
  type QuestionData,
  type Rules,
} from "./quiz";

export interface Run {
  _id: string;
  token: string;
  quizId: Types.ObjectId;
  actor: Types.ObjectId;
  revision: number;
  order: number[];
  answers: number[];
  deadline: number | null;
  completed: boolean;
  correct?: boolean[];
}
export const runs = () => mongoose.connection.collection<Run>("quiz_runs");
type RecordQuiz = Rules & {
  _id: Types.ObjectId;
  revision?: number;
  questions: QuestionData[];
  used: number;
  attempts: number;
};
export type Move = { token: string; index: number; answer: number | null };
export type ResponseState = PlayState | { error: string };
function permutation(size: number, shuffle: boolean) {
  const order = Array.from({ length: size }, (_, i) => i);
  if (shuffle)
    for (let i = size - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
  return order;
}

// Only server code can supply the authenticated actor. Each ordinal has one unique run.
export async function advance(
  actor: Types.ObjectId,
  id: string,
  move?: Move,
): Promise<ResponseState> {
  const quizId = new Types.ObjectId(id);
  return mongoose.connection.transaction(async (session) => {
    // Keep other participants' data off the application server on every answer.
    const [quiz] = await Quiz.aggregate<RecordQuiz>([
      { $match: { _id: quizId, visibility: "public" } },
      {
        $project: {
          questions: 1,
          revision: 1,
          minutes: 1,
          shuffle: 1,
          maxAttempts: 1,
          opens: 1,
          closes: 1,
          attempts: { $size: { $ifNull: ["$takens", []] } },
          used: {
            $size: {
              $filter: {
                input: { $ifNull: ["$takens", []] },
                as: "entry",
                cond: { $eq: ["$$entry.userId", actor] },
              },
            },
          },
        },
      },
    ]).session(session);
    if (!quiz?.questions.length) return { error: "Quiz unavailable." };
    const now = Date.now(),
      rules = rulesOf(quiz),
      revision = quiz.revision ?? 0;
    const used = quiz.used;
    const key = String(quizId) + ":" + actor + ":" + used;
    const collection = runs();
    let run = await collection.findOne(
      move ? { quizId, actor, token: move.token } : { _id: key },
      { session },
    );
    if (move && (!run || run.revision !== revision))
      return { error: "Quiz changed. Reload to start again." };
    if (!run || run.revision !== revision) {
      const unavailable = availability(rules, now);
      if (unavailable) return { error: unavailable };
      if (used >= rules.maxAttempts) return { error: "No attempts remaining." };
      const deadline = Math.min(
        rules.minutes ? now + rules.minutes * 60000 : Infinity,
        rules.closes ? Date.parse(rules.closes) : Infinity,
      );
      run = {
        _id: key,
        token: randomUUID(),
        quizId,
        actor,
        revision,
        order: permutation(quiz.questions.length, rules.shuffle),
        answers: [],
        deadline: Number.isFinite(deadline) ? deadline : null,
        completed: false,
      };
      await collection.replaceOne({ _id: key }, run, { session, upsert: true });
    }
    const ordered = run.order.map((i) => quiz.questions[i]);
    const expired = run.deadline !== null && now >= run.deadline;
    if (!run.completed) {
      if (run._id !== key || used >= rules.maxAttempts)
        return { error: "No attempts remaining." };
      if (
        !expired &&
        move &&
        move.index === run.answers.length &&
        move.answer !== null
      ) {
        run.answers.push(move.answer);
      }
      if (expired || run.answers.length === ordered.length) {
        const { score: obtained, keys } = grade(ordered, run.answers);
        const total = ordered.length;
        const attempts = quiz.attempts + 1;
        const [stats] = await Quiz.aggregate<{ sum: number }>([
          { $match: { _id: quizId } },
          {
            $project: {
              sum: {
                $sum: {
                  $map: {
                    input: "$takens",
                    as: "t",
                    in: {
                      $cond: [
                        { $gt: ["$$t.total", 0] },
                        { $divide: ["$$t.obtained", "$$t.total"] },
                        0,
                      ],
                    },
                  },
                },
              },
            },
          },
        ]).session(session);
        const sum = stats.sum + obtained / total;
        const result = await User.updateOne(
          { _id: actor },
          { $push: { takens: { quizId, total, obtained } } },
          { session },
        );
        if (!result.matchedCount) throw new Error("Missing participant");
        const updated = await Quiz.updateOne(
          { _id: quizId },
          {
            $push: { takens: { userId: actor, total, obtained } },
            $set: { attempts, ratio: (100 * sum) / attempts },
          },
          { session },
        );
        if (!updated.matchedCount) throw new Error("Missing quiz");
        run.completed = true;
        run.correct = keys.map((k, i) => run!.answers[i] === k);
      }
      if (move || expired)
        await collection.replaceOne({ _id: run._id }, run, { session });
    }
    return {
      token: run.token,
      now,
      deadline: run.deadline,
      answers: run.answers,
      prompts: ordered.map(({ question, options }) => ({ question, options })),
      remaining: Math.max(
        0,
        rules.maxAttempts - used - (run.completed && run._id === key ? 1 : 0),
      ),
      ...(run.completed ? { review: grade(ordered, run.answers) } : {}),
    };
  });
}
