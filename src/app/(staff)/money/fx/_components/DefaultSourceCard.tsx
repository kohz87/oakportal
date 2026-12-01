import { Card, Pill } from "@/components/ui";
import { DEFAULT_RATE_PREFERENCE } from "@/server/fx/rate-preference";

const OPTIONS = [
  { value: "MAS_MONTHLY", label: "MAS monthly end of period", detail: "End-of-month rates from MAS" },
  { value: "MAS_DAILY", label: "MAS daily rate", detail: "More precise for specific dates" },
] as const;

// The default rate source, as the mockup's two bordered choices. It is a fixed setting until workspace settings can
// hold it (no column yet), so the choices cannot be changed here, and the card says so instead of looking clickable.
export function DefaultSourceCard() {
  return (
    <Card title="Default rate source" subtitle="Used when a document needs conversion. This is fixed for now and cannot be changed here.">
      <div className="grid money-min-240">
        {OPTIONS.map((option) => {
          const selected = option.value === DEFAULT_RATE_PREFERENCE;
          return (
            <div key={option.value} className={selected ? "li boxed money-source money-source-on" : "li boxed money-source money-source-off"} aria-disabled={selected ? undefined : true}>
              <span className="a">
                <b>{option.label}</b>
                <span>{selected ? option.detail : option.detail + ". Not in use."}</span>
              </span>
              {selected ? <Pill tone="green">In use</Pill> : <Pill tone="grey">Not in use</Pill>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
