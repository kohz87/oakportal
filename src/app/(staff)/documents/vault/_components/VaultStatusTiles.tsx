import { Stat, StatRow } from "@/components/ui";
import type { StatusFilterKey } from "@/server/vault/vault-status-groups";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultStatusTilesProps {
  counts: Record<StatusFilterKey, number>;
  params: VaultListParams;
}

const TILES: { key: StatusFilterKey; label: string; sub: string; tone?: "red" }[] = [
  { key: "all", label: "Total", sub: "Documents" },
  { key: "queued", label: "Queued", sub: "Waiting to be read" },
  { key: "processing", label: "Processing", sub: "Being read now" },
  { key: "review", label: "Pending review", sub: "Ready to check" },
  { key: "failed", label: "Failed", sub: "Could not read", tone: "red" },
  { key: "duplicates", label: "Duplicates", sub: "Possible copies" },
  { key: "approved", label: "Approved", sub: "Financial readings approved" },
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
          sub={tile.sub}
          tone={tile.tone}
          on={params.status === tile.key}
          href={buildVaultHref(params, { status: tile.key })}
        />
      ))}
    </StatRow>
  );
}
