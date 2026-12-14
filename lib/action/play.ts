"use server";
import { account, objectId } from "../access";
import { advance, type Move } from "../attempts";
import { z } from "zod";

const moveSchema = z.object({
  token: z.string().uuid(),
  index: z.number().int().min(0),
  answer: z.number().int().min(0).max(3).nullable(),
});
export async function play(id: string, move?: Move) {
  return advance(
    await account(),
    objectId.parse(id),
    moveSchema.optional().parse(move),
  );
}
