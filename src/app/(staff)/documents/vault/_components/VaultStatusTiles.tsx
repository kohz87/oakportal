import { Stat, StatRow } from "@/components/ui";
import type { StatusFilterKey } from "@/server/vault/vault-status-groups";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultStatusTilesProps {
  counts: Record<StatusFilterKey, number>;
  params: VaultListParams;
}

// Order, notes and number colours follow the mockup: Pending review amber, Failed red, Duplicates violet.
const TILES: { key: StatusFilterKey; label: string; sub: string; tone?: "red" | "amber" | "violet" }[] = [
  { key: "all", label: "Total", sub: "Documents" },
  { key: "queued", label: "Queued", sub: "AI extraction" },
  { key: "processing", label: "Processing", sub: "AI extraction" },
  { key: "review", label: "Pending review", sub: "Check extraction", tone: "amber" },
  { key: "approved", label: "Approved", sub: "AI extraction" },
  { key: "filed", label: "Filed, not read", sub: "No reading needed" },
  { key: "failed", label: "Failed", sub: "Could not read", tone: "red" },
  { key: "duplicates", label: "Duplicates", sub: "Possible copies", tone: "violet" },
];

// Status tiles. Each one is a link that sets the status filter and keeps the other filters.
export function VaultStatusTiles({ counts, params }: VaultStatusTilesProps) {
  return (
    <StatRow min={130}>
      {TILES.map((tile) => (
        <Stat
          key={tile.key}
          label={tile.label}
          value={counts[tile.key]}
          tone={tile.tone}
          sub={tile.sub}
          on={params.status === tile.key}
          href={buildVaultHref(params, { status: tile.key })}
        />
      ))}
    </StatRow>
  );
}
