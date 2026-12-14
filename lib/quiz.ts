import { z } from "zod";

export const categories = [
  "General Knowledge",
  "Technology",
  "Educational",
  "Science",
  "Mathematics",
  "History",
  "Entertainment",
  "Sports",
  "Games & Puzzles",
] as const;
const text = (max: number) => z.string().trim().min(1).max(max);
export const questionSchema = z.object({
  question: text(1000),
  options: z
    .array(text(400))
    .length(4)
    .refine(
      (o) => new Set(o.map((v) => v.toLowerCase())).size === 4,
      "Use four different options",
    ),
  ans: z
    .union([z.enum(["1", "2", "3", "4"]), z.number().int().min(1).max(4)])
    .transform(String),
  explanation: z.string().trim().max(1500).optional(),
});
export const quizSchema = z
  .object({
    title: text(150),
    desc: text(1500),
    category: z.enum(categories),
    visibility: z.enum(["public", "private"]),
    questions: z.array(questionSchema).min(1).max(100),
    minutes: z.number().int().min(0).max(240).default(0),
    maxAttempts: z.number().int().min(1).max(20).default(1),
    shuffle: z.boolean().default(false),
    opens: z.string().datetime().nullable().default(null),
    closes: z.string().datetime().nullable().default(null),
  })
  .refine(
    (q) => !q.opens || !q.closes || Date.parse(q.closes) > Date.parse(q.opens),
    "Closing time must be after opening time",
  );
export type QuizInput = z.infer<typeof quizSchema>;
export type QuestionData = z.infer<typeof questionSchema>;
export type Rules = Pick<
  QuizInput,
  "minutes" | "maxAttempts" | "shuffle" | "opens" | "closes"
>;
export const defaultRules: Rules = {
  minutes: 0,
  maxAttempts: 1,
  shuffle: false,
  opens: null,
  closes: null,
};
export function rulesOf(q: Partial<Rules>): Rules {
  return {
    minutes: q.minutes ?? 0,
    maxAttempts: q.maxAttempts ?? 1,
    shuffle: q.shuffle ?? false,
    opens: q.opens ?? null,
    closes: q.closes ?? null,
  };
}
export function availability(q: Rules, now: number) {
  if (q.opens && now < Date.parse(q.opens))
    return "This quiz has not opened yet.";
  if (q.closes && now >= Date.parse(q.closes)) return "This quiz has closed.";
  return "";
}
export type Prompt = Pick<QuestionData, "question" | "options">;
export type Review = { score: number; keys: number[]; explanations: string[] };
export type PlayState = {
  token: string;
  prompts: Prompt[];
  answers: number[];
  deadline: number | null;
  now: number;
  review?: Review;
  remaining: number;
};
export function grade(questions: QuestionData[], answers: number[]): Review {
  const keys = questions.map((q) => Number(q.ans) - 1);
  return {
    keys,
    explanations: questions.map((q) => q.explanation ?? ""),
    score: keys.filter((k, i) => answers[i] === k).length,
  };
}
