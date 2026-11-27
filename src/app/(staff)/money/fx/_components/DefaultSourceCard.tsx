import { Card, Pill } from "@/components/ui";
import { DEFAULT_RATE_PREFERENCE } from "@/server/fx/rate-preference";

const OPTIONS = [
  { value: "MAS_MONTHLY", label: "MAS monthly end of period", detail: "End-of-month rates from MAS" },
  { value: "MAS_DAILY", label: "MAS daily rate", detail: "More precise for specific dates" },
] as const;

// The default rate source, as the mockup's two bordered choices. It is a fixed setting until workspace settings can
// hold it (no column yet), so the choices cannot be changed here.
export function DefaultSourceCard() {
  return (
    <Card title="Default rate source" subtitle="Used when a document needs conversion">
      <div className="grid money-min-240">
        {OPTIONS.map((option) => {
          const selected = option.value === DEFAULT_RATE_PREFERENCE;
          return (
            <div key={option.value} className={selected ? "li boxed money-source money-source-on" : "li boxed money-source"}>
              <span className="a">
                <b>{option.label}</b>
                <span>{option.detail}</span>
              </span>
              {selected ? <Pill tone="green">Selected</Pill> : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
