import { Types } from "mongoose";
import { runs } from "@/lib/attempts";
import { leaderboard, type Result } from "@/lib/report";

export async function QuizReport({
  id,
  revision,
  questions,
  rows,
}: {
  id: string;
  revision: number;
  questions: string[];
  rows: Result[];
}) {
  const counts = await runs()
    .aggregate<{ _id: number; total: number; correct: number }>([
      { $match: { quizId: new Types.ObjectId(id), revision, completed: true } },
      { $unwind: { path: "$order", includeArrayIndex: "position" } },
      {
        $group: {
          _id: "$order",
          total: { $sum: 1 },
          correct: {
            $sum: {
              $cond: [{ $arrayElemAt: ["$correct", "$position"] }, 1, 0],
            },
          },
        },
      },
    ])
    .toArray();
  const leaders = leaderboard(rows);
  return (
    <section className="mb-6 space-y-3 text-sm">
      <a
        className="text-[#665c90] underline"
        href={`/api/quizzes/${id}/results`}
        download
      >
        Export all results (CSV)
      </a>
      <h3 className="font-semibold">
        Leaderboard · best score per participant
      </h3>
      {leaders.length ? (
        <ol className="list-inside list-decimal">
          {leaders.map((r) => (
            <li key={r.id}>
              @{r.username} — {r.percentage}%
            </li>
          ))}
        </ol>
      ) : (
        <p>No results yet.</p>
      )}
      <h3 className="font-semibold">Question accuracy · current revision</h3>
      {counts.length ? (
        <ul>
          {counts
            .sort((a, b) => a.correct / a.total - b.correct / b.total)
            .map((q) => (
              <li className="border-b py-2" key={q._id}>
                {questions[q._id]} — {q.correct}/{q.total} correct (
                {Math.round((100 * q.correct) / q.total)}%),{" "}
                {q.total - q.correct} missed
              </li>
            ))}
        </ul>
      ) : (
        <p>No question-level data for this revision yet.</p>
      )}
    </section>
  );
}
