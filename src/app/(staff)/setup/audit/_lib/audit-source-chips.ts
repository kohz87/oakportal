import type { AuditPageFilter } from "@/server/audit-log/schemas";

export type AuditSourceChip = { key: string; label: string; channel: string | null; resource: string | null };

// The mockup's source chips and what each one filters on: MCP and Manual are channels, E-signing and Forms are areas.
export const AUDIT_SOURCE_CHIPS: readonly AuditSourceChip[] = [
  { key: "all", label: "All", channel: null, resource: null },
  { key: "mcp", label: "MCP", channel: "MCP", resource: null },
  { key: "esigning", label: "E-signing", channel: null, resource: "esigning" },
  { key: "forms", label: "Forms", channel: null, resource: "forms" },
  { key: "manual", label: "Manual", channel: "PORTAL", resource: null },
];

// The chip the current filter matches: its channel and area both equal the chip's (an empty one means "not set").
export function activeSourceChip(filter: Pick<AuditPageFilter, "channel" | "resource">): string | null {
  const match = AUDIT_SOURCE_CHIPS.find((chip) => (chip.channel ?? "") === filter.channel && (chip.resource ?? "") === filter.resource);
  return match?.key ?? null;
}
