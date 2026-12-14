import { getCurrentUser } from "./auth";
import { Types } from "mongoose";
import { z } from "zod";
export const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
export async function account() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in required");
  return new Types.ObjectId(String(user._id));
}
export async function ownedQuiz(id: string) {
  return { _id: objectId.parse(id), userId: await account() };
}
