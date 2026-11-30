import { Icon, Pill } from "@/components/ui";
import type { TokenDisplayRow } from "../_lib/token-rows";
import { RevokeTokenButton } from "./RevokeTokenButton";

// One connected agent as a tile: a bot avatar, the agent's name and token prefix, a scope pill, when it was last
// used, and Revoke while the token is active.
export function AgentTile({ row }: { row: TokenDisplayRow }) {
  return (
    <div className="li boxed mcp-tile mcp-agent">
      <span className="who">
        <span className="avatar mcp-bot">
          <Icon name="bot" size={18} />
        </span>
        <span className="a">
          <b>{row.name}</b>
          <span><code>{row.prefixText}</code></span>
        </span>
      </span>
      <span className="pills">
        <Pill tone="violet">{row.followsSwitches ? "Follows the switches" : row.toolCount === 1 ? "1 tool" : row.toolCount + " tools"}</Pill>
      </span>
      <span className="mcp-meta">Last used {row.lastUsed} · expires {row.expires}</span>
      <span className="acts">
        <RevokeTokenButton tokenId={row.id} name={row.name} />
      </span>
    </div>
  );
}
