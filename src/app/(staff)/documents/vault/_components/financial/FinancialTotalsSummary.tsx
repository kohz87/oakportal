import { formatOptionalMoney } from "./format-optional-money";
import type { LiveTotals } from "./compute-live-totals";
import { flagLabel } from "@/server/vault/financial/flag-label";

// The totals as worked out from the lines and the three totals boxes, with any findings listed under them.
export function FinancialTotalsSummary({ totals }: { totals: LiveTotals }) {
  return (
    <div className="vault-panel">
      <dl className="kv">
        <dt>Lines add up to</dt>
        <dd>{formatOptionalMoney(totals.linesCents)}</dd>
        <dt>Subtotal</dt>
        <dd>{formatOptionalMoney(totals.subtotalCents)}</dd>
        <dt>Tax</dt>
        <dd>{formatOptionalMoney(totals.taxCents)}</dd>
        <dt>Total</dt>
        <dd>{formatOptionalMoney(totals.totalCents)}</dd>
      </dl>
      {totals.flags.length === 0 ? null : (
        <ul role="alert">
          {totals.flags.map((flag) => (
            <li key={flag.code + ":" + String(flag.position)}>{flagLabel(flag)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
