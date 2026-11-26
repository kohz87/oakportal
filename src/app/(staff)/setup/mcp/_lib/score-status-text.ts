import { formatDate } from "@/lib/time/format";

// The line under the Score heading. Connected means Score can call the tools its token allows.
export function scoreStatusText(connected: boolean, connectedAt: Date | null, baseUrl: string | null): string {
  if (!connected) return "Not connected. Connect Score to let its agents work in this workspace.";
  const since = connectedAt ? " since " + formatDate(connectedAt) : "";
  return "Connected to " + (baseUrl ?? "Score") + since + ".";
}
