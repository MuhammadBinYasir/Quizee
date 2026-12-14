import { Types } from "mongoose";
import Quiz from "./models/quiz.model";
import User from "./models/user.model";

export interface Summary {
  _id: string;
  title: string;
  desc: string;
  category: string;
  visibility: string;
  attempts: number;
  ratio: number;
  total: number;
}
export type Taken = {
  quizId: { _id: string; title: string; userId?: { username: string } } | null;
  total: number;
  obtained: number;
};
export type Filters = { q?: string; category?: string; page?: string };
const size = 9;
export function pageOf(value?: string) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 && n <= 100000 ? n : 1;
}
export async function dashboard(userId: Types.ObjectId, params: Filters) {
  const page = pageOf(params.page);
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const category =
    typeof params.category === "string" ? params.category : "All";
  const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = {
    userId,
    ...(category !== "All" ? { category } : {}),
    ...(q
      ? { $or: [{ title: pattern }, { desc: pattern }, { category: pattern }] }
      : {}),
  };
  const [items, count, categories, stats, activity, recent] = await Promise.all(
    [
      Quiz.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * size)
        .limit(size)
        .select("title desc category visibility attempts ratio total")
        .lean<Summary[]>(),
      Quiz.countDocuments(filter),
      Quiz.distinct("category", { userId }),
      Quiz.aggregate<{
        total: number;
        questions: number;
        attempts: number;
        points: number;
      }>([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            questions: { $sum: "$total" },
            attempts: { $sum: "$attempts" },
            points: { $sum: { $multiply: ["$attempts", "$ratio"] } },
          },
        },
      ]),
      User.aggregate<{ total: number; avg: number }>([
        { $match: { _id: userId } },
        { $unwind: "$takens" },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            avg: {
              $avg: {
                $cond: [
                  { $gt: ["$takens.total", 0] },
                  { $divide: ["$takens.obtained", "$takens.total"] },
                  0,
                ],
              },
            },
          },
        },
      ]),
      User.findById(userId, { takens: { $slice: -4 }, _id: 1 })
        .populate({
          path: "takens.quizId",
          select: "title userId",
          model: Quiz,
          populate: { path: "userId", model: User, select: "username" },
        })
        .lean<{ takens: Taken[] }>(),
    ],
  );
  const s = stats[0];
  return {
    items: items.map((item) => ({ ...item, _id: String(item._id) })),
    count,
    page,
    pages: Math.ceil(count / size),
    q,
    category,
    categories: ["All", ...categories.map(String)],
    recent: JSON.parse(JSON.stringify(recent?.takens ?? [])) as Taken[],
    totalQuizzes: s?.total ?? 0,
    totalQuestionsCreated: s?.questions ?? 0,
    totalAttempts: s?.attempts ?? 0,
    avgPerformance: s?.attempts ? Math.round(s.points / s.attempts) : 0,
    totalTakens: activity[0]?.total ?? 0,
    userAvgScore: Math.round(100 * (activity[0]?.avg ?? 0)),
  };
}
export type Dashboard = Awaited<ReturnType<typeof dashboard>>;
