import { Pill } from "@/components/ui";
import { importStatusView } from "../_lib/import-status-view";

export function ImportStatusPill({ status }: { status: string }) {
  const view = importStatusView(status);
  return <Pill tone={view.tone}>{view.label}</Pill>;
}
