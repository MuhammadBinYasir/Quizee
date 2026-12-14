export type Result = {
  id: string;
  username: string;
  title: string;
  total: number;
  obtained: number;
  percentage: number;
};
export type Participant = {
  _id: string;
  userId: { _id: string; name: string; username: string } | null;
  obtained: number;
  total: number;
};
export function resultRows(entries: Participant[]): Result[] {
  return entries.map((t) => ({
    id: String(t._id),
    username: t.userId?.username ?? "Unknown",
    title: t.userId?.name ?? "Unknown",
    total: t.total,
    obtained: t.obtained,
    percentage: t.total ? Number(((100 * t.obtained) / t.total).toFixed(2)) : 0,
  }));
}
export function leaderboard(rows: Result[]) {
  const best = new Map<string, Result>();
  for (const row of rows) {
    if (row.username === "Unknown") continue;
    if ((best.get(row.username)?.percentage ?? -1) < row.percentage)
      best.set(row.username, row);
  }
  return [...best.values()]
    .sort(
      (a, b) =>
        b.percentage - a.percentage || a.username.localeCompare(b.username),
    )
    .slice(0, 10);
}
function cell(v: string | number) {
  const raw = String(v);
  const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function csv(rows: Result[]) {
  return [
    ["Username", "Name", "Correct", "Total", "Percent"],
    ...rows.map((r) => [
      r.username,
      r.title,
      r.obtained,
      r.total,
      r.percentage,
    ]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
