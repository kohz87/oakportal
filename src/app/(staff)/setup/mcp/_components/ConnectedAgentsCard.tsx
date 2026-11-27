import { Card } from "@/components/ui";
import type { TokenDisplayRow } from "../_lib/token-rows";
import { AgentTile } from "./AgentTile";

// The "Connected agents" card: a grid of tiles (260px columns), one per active token. Expired and revoked tokens are
// not tiles; a note says how many there are. A token is shown once, when it is made.
export function ConnectedAgentsCard({ rows }: { rows: readonly TokenDisplayRow[] }) {
  const active = rows.filter((row) => row.canRevoke);
  const gone = rows.length - active.length;
  return (
    <Card title="Connected agents" subtitle="A token is shown once, when it is made. Only its prefix stays visible.">
      {active.length === 0 ? (
        <div className="empty">
          <b>No agents connected yet</b>
          <span>Use Connect an agent to make a token.</span>
        </div>
      ) : (
        <div className="grid min-260 mcp-tiles">
          {active.map((row) => (
            <AgentTile key={row.id} row={row} />
          ))}
        </div>
      )}
      {gone > 0 ? <span className="foot-note">{gone} expired or revoked {gone === 1 ? "token is" : "tokens are"} not shown.</span> : null}
    </Card>
  );
}
