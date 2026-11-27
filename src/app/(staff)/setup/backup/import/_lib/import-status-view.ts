import type { PillTone } from "@/components/ui";

export type ImportStatusView = { tone: PillTone; label: string };

const VIEWS: Record<string, ImportStatusView> = {
  UPLOADED: { tone: "grey", label: "Uploaded" },
  PREVIEWING: { tone: "blue", label: "Previewing" },
  PREVIEWED: { tone: "amber", label: "Previewed" },
  IMPORTING: { tone: "blue", label: "Importing" },
  DONE: { tone: "green", label: "Done" },
  FAILED: { tone: "red", label: "Failed" },
};

// The pill for a status. An unknown status reads as Failed, never as a success.
export function importStatusView(status: string): ImportStatusView {
  return VIEWS[status] ?? { tone: "red", label: "Failed" };
}
