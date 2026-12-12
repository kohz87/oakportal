import { Pill, StatusPill } from "@/components/ui";

// The status pill of the list. Sent and in progress read the same here ("In progress"); the stored status and the shared labels are unchanged.
export function ListStatusPill({ status }: { status: string }) {
  if (status === "SENT" || status === "IN_PROGRESS")
    return <Pill tone="amber">In progress</Pill>;
  return <StatusPill status={status} />;
}
