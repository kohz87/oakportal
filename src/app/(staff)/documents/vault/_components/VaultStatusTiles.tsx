import { Stat, StatRow } from "@/components/ui";
import type { StatusFilterKey } from "@/server/vault/vault-status-groups";
import { VAULT_TILES, VAULT_TILE_SUBS_NO_AI } from "../_lib/vault-tiles";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultStatusTilesProps {
  counts: Record<StatusFilterKey, number>;
  params: VaultListParams;
  /** False with no AI connector: the notes under the counts stop talking about extraction. */
  aiAvailable: boolean;
}

// Status tiles. Each one is a link that sets the status filter and keeps the other filters. Their counts follow the search.
export function VaultStatusTiles({ counts, params, aiAvailable }: VaultStatusTilesProps) {
  return (
    <StatRow min={130}>
      {VAULT_TILES.map((tile) => (
        <Stat
          key={tile.key}
          label={tile.label}
          value={counts[tile.key]}
          tone={tile.tone}
          sub={aiAvailable ? tile.sub : (VAULT_TILE_SUBS_NO_AI[tile.key] ?? tile.sub)}
          on={params.status === tile.key}
          href={buildVaultHref(params, { status: tile.key })}
        />
      ))}
    </StatRow>
  );
}
