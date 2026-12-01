import { Stat, StatRow } from "@/components/ui";
import type { StatusFilterKey } from "@/server/vault/vault-status-groups";
import { VAULT_TILES } from "../_lib/vault-tiles";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultStatusTilesProps {
  counts: Record<StatusFilterKey, number>;
  params: VaultListParams;
}

// Status tiles. Each one is a link that sets the status filter and keeps the other filters. Their counts follow the search.
export function VaultStatusTiles({ counts, params }: VaultStatusTilesProps) {
  return (
    <StatRow min={130}>
      {VAULT_TILES.map((tile) => (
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
