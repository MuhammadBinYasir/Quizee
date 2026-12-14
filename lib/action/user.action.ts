"use server";

import User from "@/lib/models/user.model";
import QuizModel from "@/lib/models/quiz.model";
import connectToDatabase from "../db";
import { getCurrentUser } from "../auth";
import { account } from "../access";
import { z } from "zod";

export const fetchUserWithUsername = async ({
  username,
}: {
  username: string;
}) => {
  await connectToDatabase();
  const viewer = await getCurrentUser();
  const mine = viewer?.username === username;
  const query = User.findOne({ username: z.string().parse(username) })
    .select("name username img desc yt lkd quiz" + (mine ? " takens" : ""))
    .populate({
      path: "quiz",
      match: { visibility: "public" },
      select: "title desc category visibility attempts total",
      model: QuizModel,
    });
  if (mine)
    query.populate({
      path: "takens.quizId",
      model: QuizModel,
      select: "title userId",
      populate: { path: "userId", model: User, select: "username" },
    });
  const user = await query.exec();
  if (!user) {
    return "404";
  }
  const firstname = user.name?.split(" ")[0] ?? "Unknown";

  return { firstname, user: user.toObject() };
};

export const updateUser = async ({
  userId,
  name,
  image,
  desc,
  yt,
  lkd,
}: {
  userId: string;
  name: string;
  image: string;
  desc: string;
  yt: string;
  lkd: string;
}) => {
  const profile = z
    .object({
      name: z.string().trim().min(1).max(120),
      img: z.union([
        z.literal(""),
        z.string().url().startsWith("https://").max(2048),
      ]),
      desc: z.string().max(1500),
      yt: z.string().max(100),
      lkd: z.string().max(100),
    })
    .parse({ name, img: image, desc, yt, lkd });
  const res = await User.updateOne(
    { _id: await account() },
    { $set: profile },
    { runValidators: true },
  );
  return res.matchedCount ? "ok" : null;
};
