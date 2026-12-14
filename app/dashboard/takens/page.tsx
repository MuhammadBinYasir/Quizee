import Dashboardlay from "@/components/reusable/Dashboardlay";
import React from "react";
import { columns } from "@/components/tables/userTakens/colums";
import { DataTable } from "@/components/tables/userTakens/data-table";
import { pageOf, type Taken } from "@/lib/dashboard";
import Link from "next/link";
import User from "@/lib/models/user.model";
import Quiz from "@/lib/models/quiz.model";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Taken Quizzes",
  description:
    "Track and review your past quiz performances, total questions, and scores.",
};

const page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const current = pageOf((await searchParams).page);
  const [batch] = await User.aggregate<{ takens: Taken[]; count: number }>([
    { $match: { _id: user._id } },
    {
      $project: {
        count: { $size: "$takens" },
        takens: {
          $slice: [{ $reverseArray: "$takens" }, (current - 1) * 20, 20],
        },
      },
    },
  ]);
  await User.populate(batch, {
    path: "takens.quizId",
    model: Quiz,
    select: "title userId",
    populate: { path: "userId", model: User, select: "username" },
  });
  const data = batch.takens.map((taken, idx) => ({
    id: String(idx),
    username: taken.quizId?.userId?.username || "Unknown",
    title: taken.quizId?.title || "Untitled Quiz",
    obtained: taken.obtained,
    total: taken.total,
    percentage: Number(
      ((taken.obtained / (taken.total || 1)) * 100).toFixed(2),
    ),
  }));

  return (
    <Dashboardlay
      title="Taken Quizzes & History"
      desc="Track and review your past quiz performances, total questions, and scores."
    >
      <div className="bg-white border border-[#e3e3e0] rounded-2xl p-6 shadow-xs">
        <DataTable columns={columns} data={data} />
        <nav className="mt-4 flex justify-center gap-4 text-xs font-medium text-[#616271] [&_a]:rounded-lg [&_a]:border [&_a]:px-4 [&_a]:py-2.5">
          {current > 1 && <Link href={`?page=${current - 1}`}>Previous</Link>}
          {batch.count > current * 20 && (
            <Link href={`?page=${current + 1}`}>Next</Link>
          )}
        </nav>
      </div>
    </Dashboardlay>
  );
};

export default page;
