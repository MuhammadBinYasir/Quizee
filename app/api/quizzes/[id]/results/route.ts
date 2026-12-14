import { getCurrentUser } from "@/lib/auth";
import { fetchQuiz } from "@/lib/action/quiz.action";
import { csv, resultRows } from "@/lib/report";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const quiz = await fetchQuiz(await params);
  if (!quiz) return new Response(null, { status: 404 });
  return new Response(csv(resultRows(quiz.takens.flat())), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=quiz-results.csv",
      "Cache-Control": "private, no-store",
    },
  });
}
