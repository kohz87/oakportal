import { Card } from "@/components/ui";

// "How this form behaves": the three behaviours every form has. They are fixed for now, so the toggles show as on.
export function FormBehaviourCard() {
  const rows = ["Prefill from the client record", "Clients can save and come back", "AI review of answers"];
  return (
    <Card title="How this form behaves">
      <div className="list">
        {rows.map((label) => (
          <label key={label} className="li">
            <span className="a">
              <b>{label}</b>
            </span>
            <input type="checkbox" checked readOnly className="frm-fixed" />
          </label>
        ))}
      </div>
      <p className="foot-note">These are on for every form.</p>
    </Card>
  );
}
