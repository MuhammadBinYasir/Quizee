"use client";

import { Button } from "@/components/ui/button";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";

export type Type = {
  id: string;
  username: string;
  title: string;
  obtained: number;
  total: number;
  percentage: number;
};

function makeColumns(label: string): ColumnDef<Type>[] {
  return [
    {
      accessorKey: "title",
      header: label,
      cell: ({ row: { original: r } }) => (
        <div className="whitespace-normal [overflow-wrap:anywhere]">
          <div className="font-semibold">{r.title}</div>
          {r.username !== r.title && (
            <span className="text-xs text-[#696b78]">@{r.username}</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "obtained",
      header: "Score",
      cell: ({ row: { original: r } }) => (
        <span className="tabular-nums">
          {r.obtained}/{r.total}
        </span>
      ),
    },
    {
      accessorKey: "percentage",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="px-1 text-xs"
          aria-label="Sort by percentage"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Result
          <ArrowUpDown size={14} />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="rounded-lg bg-[#f0eef6] px-2 py-1 font-semibold text-[#605681]">
          {row.original.percentage}%
        </span>
      ),
    },
  ];
}
export const columns = makeColumns("Quiz");
export const participantColumns = makeColumns("Participant");
