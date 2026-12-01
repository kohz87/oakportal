import type { StatusFilterKey } from "@/server/vault/vault-status-groups";

// Order, notes and number colours follow the mockup: Pending review amber, Failed red, Duplicates violet.
export const VAULT_TILES: { key: StatusFilterKey; label: string; sub: string; tone?: "red" | "amber" | "violet" }[] = [
  { key: "all", label: "Total", sub: "Documents" },
  { key: "queued", label: "Queued", sub: "AI extraction" },
  { key: "processing", label: "Processing", sub: "AI extraction" },
  { key: "review", label: "Pending review", sub: "Check extraction", tone: "amber" },
  { key: "approved", label: "Approved", sub: "AI extraction" },
  { key: "filed", label: "Filed, not read", sub: "No reading needed" },
  { key: "failed", label: "Failed", sub: "Could not read", tone: "red" },
  { key: "duplicates", label: "Duplicates", sub: "Possible copies", tone: "violet" },
];

// With no AI connector nothing is read, so the notes that talk about extraction say what the person does instead.
export const VAULT_TILE_SUBS_NO_AI: Partial<Record<StatusFilterKey, string>> = {
  queued: "Waiting for a check",
  processing: "In progress",
  review: "Check the file",
  approved: "Checked and approved",
};
