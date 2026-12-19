import { Card, Icon, Pill, ResizableTableBox } from "@/components/ui";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { formatDateTime } from "@/lib/time/format";
import type { ConnectorUsageDto } from "@/server/connectors/connector-dto";

export interface ConnectorUsageCardProps {
  rows: readonly ConnectorUsageDto[];
}

// The usage log: connection tests and AI calls, newest first. Error text is always a fixed message.
export function ConnectorUsageCard({ rows }: ConnectorUsageCardProps) {
  return (
    <Card title="Usage log" subtitle="Connection tests and AI calls, newest first">
      <ResizableTableBox>
        <table className="t">
          <thead>
            <tr>
              <th data-col="when">When</th>
              <th data-col="connector">Connector</th>
              <th data-col="operation">Operation</th>
              <th data-col="model">Model</th>
              <th data-col="result">Result</th>
              <th className="num" data-col="tokens">Tokens</th>
              <th className="num" data-col="cost">Cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td data-l="When">{formatDateTime(new Date(row.createdAt))}</td>
                <td data-l="Connector">{row.connectorName}</td>
                <td data-l="Operation">{row.operation ?? "AI call"}</td>
                <td data-l="Model">{row.model}</td>
                <td data-l="Result">
                  <Pill tone={row.success ? "green" : "red"}>{row.success ? "Passed" : "Failed"}</Pill>
                  {row.errorMessage ? <span className="s"> {row.errorMessage}</span> : null}
                </td>
                <td data-l="Tokens" className="num">{row.totalTokens}</td>
                <td data-l="Cost" className="num">{formatMoneyCents(row.costCents)}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="empty">
                    <Icon name="inbox" size={22} />
                    <b>No connector activity yet</b>
                    <span>Tests and AI calls appear here.</span>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </ResizableTableBox>
    </Card>
  );
}
