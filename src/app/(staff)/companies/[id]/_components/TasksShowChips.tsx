"use client";

import { useRouter } from "next/navigation";
import { ChipGroup } from "@/components/ui";
import { parseTaskShow, type TaskShow } from "./task-show";
import { taskShowHref } from "./task-show-href";

const OPTIONS = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
];

// Open, Done or All: the Tasks tab's filter. Choosing one replaces the address (no new history entry) and keeps the page where it is.
export function TasksShowChips({ companyId, show }: { companyId: string; show: TaskShow }) {
  const router = useRouter();
  return (
    <ChipGroup
      label="Show tasks"
      options={OPTIONS}
      value={show}
      onChange={(next) => {
        router.replace(taskShowHref(companyId, parseTaskShow(next)), { scroll: false });
      }}
    />
  );
}
