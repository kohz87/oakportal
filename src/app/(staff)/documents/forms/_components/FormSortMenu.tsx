"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ValueMenu } from "@/components/ui";
import { readFormSort, type FormSort } from "../_lib/read-form-sort";

const SORT_ITEMS: readonly { value: FormSort; label: string }[] = [
  { value: "updated", label: "Last changed" },
  { value: "created", label: "Newest first" },
  { value: "name", label: "Name A to Z" },
];

// The sort control above the forms list. Picking a sort moves to the URL with that sort and keeps the search and the status tab.
export function FormSortMenu() {
  const router = useRouter();
  const params = useSearchParams();
  const current = readFormSort(params.get("sort") ?? undefined);
  const hrefFor = (sort: FormSort) => {
    const query = new URLSearchParams();
    const search = params.get("q");
    const status = params.get("status");
    if (search) query.set("q", search);
    if (status) query.set("status", status);
    query.set("sort", sort);
    return "/documents/forms?" + query.toString();
  };
  return (
    <ValueMenu
      label="Sort forms"
      value={SORT_ITEMS.find((item) => item.value === current)!.label}
      items={SORT_ITEMS.map((item) => ({ value: item.value, label: item.label, current: item.value === current }))}
      onPick={(value) => router.replace(hrefFor(value as FormSort), { scroll: false })}
    />
  );
}
