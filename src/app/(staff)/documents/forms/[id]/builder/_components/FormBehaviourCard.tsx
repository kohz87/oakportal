import { Card } from "@/components/ui";

const ROWS: readonly [label: string, sub: string][] = [
  ["Prefill from the client record", "New in Oakportal"],
  ["Clients can save and come back", "Drafts and resume"],
  ["AI review of answers", "Flags go to the intake inbox"],
];

// "How this form behaves": the three behaviours every form has. They are fixed for now, so the toggles show as on.
export function FormBehaviourCard() {
  return (
    <Card title="How this form behaves">
      <div className="list">
        {ROWS.map(([label, sub]) => (
          <label key={label} className="li">
            <span className="a">
              <b>{label}</b>
              <span>{sub}</span>
            </span>
            <input type="checkbox" checked readOnly className="frm-fixed" />
          </label>
        ))}
      </div>
    </Card>
  );
}
