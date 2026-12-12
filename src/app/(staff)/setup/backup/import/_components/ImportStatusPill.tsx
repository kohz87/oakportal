import { Pill } from "@/components/ui";
import { importStatusView } from "../_lib/import-status-view";

// A waiting import whose file is gone says so. Done and Failed record what happened, so they keep their pill.
export function ImportStatusPill({ status, hasFile }: { status: string; hasFile: boolean }) {
  const view = !hasFile && (status === "UPLOADED" || status === "PREVIEWED") ? { tone: "grey" as const, label: "File removed" } : importStatusView(status);
  return <Pill tone={view.tone}>{view.label}</Pill>;
}
