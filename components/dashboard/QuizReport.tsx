import { Trophy, ChartNoAxesColumn, Download } from "lucide-react";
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
  const panel =
    "min-w-0 rounded-2xl border border-[#e7e6ea] bg-[#fcfbfd] p-4 sm:p-5";
  const heading =
    "font-display flex items-center gap-2 text-sm font-bold text-[#353640]";
  const hint = "mt-1 text-xs leading-5 text-[#686976]";
  return (
    <section className="mb-5 space-y-5">
      <div className="grid gap-4 lg:grid-cols-5">
        <section className={panel + " lg:col-span-2"}>
          <h3 className={heading}>
            <Trophy className="text-[#8279a9]" size={18} />
            Leaderboard
          </h3>
          <p className={hint}>Best score per participant</p>
          {leaders.length ? (
            <ol className="mt-3 divide-y divide-[#eae9ee]">
              {leaders.map((r, i) => (
                <li key={r.id} className="flex items-center gap-2 py-3 text-xs">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full font-bold ${i === 0 ? "bg-[#8279a9] text-white" : "bg-[#efedf5] text-[#655a85]"}`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 break-all text-[#41434e] font-medium">
                    @{r.username}
                  </span>
                  <strong className="ml-auto tabular-nums text-[#514870]">
                    {r.percentage}%
                  </strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-5 text-sm text-[#666874]">
              Scores will appear after the first submission.
            </p>
          )}
        </section>
        <section className={panel + " lg:col-span-3"}>
          <h3 className={heading}>
            <ChartNoAxesColumn className="text-[#8279a9]" size={18} />
            Question accuracy
          </h3>
          <p className={hint}>Current revision · Lowest accuracy first</p>
          {counts.length ? (
            <ul className="mt-3 max-h-96 overflow-y-auto pr-1 divide-y divide-[#eae9ee]">
              {counts
                .sort((a, b) => a.correct / a.total - b.correct / b.total)
                .map((q) => {
                  const percent = Math.round((100 * q.correct) / q.total);
                  return (
                    <li key={q._id} className="space-y-2 py-3 text-xs">
                      <div className="flex gap-3 text-[#353640] font-semibold">
                        <span className="break-words min-w-0">
                          <span className="text-[#70618d] mr-2">
                            Q{q._id + 1}
                          </span>
                          {questions[q._id]}
                        </span>
                        <span className="ml-auto">{percent}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#eae8ef]">
                        <div
                          className="h-full rounded-full bg-[#8279a9]"
                          style={{ width: percent + "%" }}
                        />
                      </div>
                      <p className="text-[#666874]">
                        {q.correct}/{q.total} correct · {q.total - q.correct}{" "}
                        missed
                      </p>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-[#666874]">
              Waiting for answers to this version of the quiz.
            </p>
          )}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h3 className={heading}>
          All attempts{" "}
          <span className="rounded-lg px-2 py-1 bg-[#f0eef6] text-xs text-[#665c90]">
            {rows.length}
          </span>
        </h3>
        <a
          className="inline-flex items-center gap-2 rounded-xl bg-[#30323c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#41434e]"
          href={`/api/quizzes/${id}/results`}
          download
        >
          <Download size={15} />
          Export CSV
        </a>
      </div>
    </section>
  );
}
