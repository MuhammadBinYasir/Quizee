import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { dashboard, type Filters } from "@/lib/dashboard";

import type { Metadata } from "next";
import DashboardClient from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Manage your quizzes, view performance metrics, and track learning activity.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const authUser = await getCurrentUser();

  if (!authUser) {
    redirect("/login");
  }

  const library = await dashboard(authUser._id, await searchParams);
  return (
    <DashboardClient
      key={JSON.stringify([library.q, library.category, library.page])}
      user={{ name: authUser.name, username: authUser.username }}
      library={library}
    />
  );
}
