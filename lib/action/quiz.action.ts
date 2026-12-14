"use server";
import mongoose from "mongoose";
import Quiz from "@/lib/models/quiz.model";
import User from "@/lib/models/user.model";
import { account, ownedQuiz, objectId } from "../access";
import { quizSchema } from "../quiz";
import connect from "../db";

export async function createQuiz(input: unknown) {
  const userId = await account();
  const data = quizSchema.parse(input);
  await mongoose.connection.transaction(async (session) => {
    const [quiz] = await Quiz.create(
      [{ ...data, userId, total: data.questions.length }],
      { session },
    );
    const result = await User.updateOne(
      { _id: userId },
      { $push: { quiz: quiz._id } },
      { session },
    );
    if (!result.matchedCount) throw new Error("Missing author");
  });
  return "ok";
}
export async function updateQuiz(input: {
  id: string;
  [key: string]: unknown;
}) {
  const data = quizSchema.parse(input);
  const result = await Quiz.updateOne(
    await ownedQuiz(input.id),
    { $set: { ...data, total: data.questions.length }, $inc: { revision: 1 } },
    { runValidators: true },
  );
  return result.matchedCount ? "ok" : null;
}
export async function duplicateQuiz(id: string) {
  const original = await Quiz.findOne(await ownedQuiz(id));
  if (!original) return null;
  return createQuiz({
    ...original.toObject(),
    title: ("Copy of " + original.title).slice(0, 150),
    visibility: "private",
    opens: null,
    closes: null,
  });
}
export async function fetchQuiz({ id }: { id: string }) {
  if (!objectId.safeParse(id).success) return null;
  const quiz = await Quiz.findOne(await ownedQuiz(id))
    .populate("userId", "username name", User)
    .populate("takens.userId", "username name", User);
  return quiz ? JSON.parse(JSON.stringify(quiz)) : null;
}
export async function publicQuiz(id: string) {
  await connect();
  const quiz = await Quiz.findOne({
    _id: objectId.parse(id),
    visibility: "public",
  })
    .select(
      "title desc category visibility total minutes opens closes maxAttempts",
    )
    .populate("userId", "username name", User);
  return quiz ? JSON.parse(JSON.stringify(quiz)) : null;
}
export async function TopQuiz() {
  await connect();
  return JSON.parse(
    JSON.stringify(
      await Quiz.find({ visibility: "public" })
        .select("title desc category visibility total attempts ratio userId")
        .sort({ attempts: -1 })
        .limit(10)
        .populate("userId", "username", User),
    ),
  );
}
