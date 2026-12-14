import connect from "@/lib/db";
export const dynamic = "force-dynamic";

async function ping() {
  const db = (await connect()).connection.db;
  if (!db) throw new Error("Database unavailable");
  await db.command({ ping: 1, maxTimeMS: 4000 });
}

export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const headers = { "Cache-Control": "no-store" };
  try {
    await Promise.race([
      ping(),
      new Promise((_, reject) => {
        timer = setTimeout(reject, 6000);
      }),
    ]);
    return Response.json({ healthy: true }, { headers });
  } catch {
    return Response.json({ healthy: false }, { status: 503, headers });
  } finally {
    clearTimeout(timer);
  }
}
