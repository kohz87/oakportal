import { Card } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";

export interface FormDropoffCardProps {
  rows: DropoffRow[];
}

// Where people stop: how many people got to each question, as the mockup's reach funnel. The question where most saved drafts
// stopped is amber.
export function FormDropoffCard({ rows }: FormDropoffCardProps) {
  const first = Math.max(1, ...rows.map((row) => row.reached));
  const most = Math.max(...rows.map((row) => row.stopped), 0);
  const worst = most > 0 ? rows.find((row) => row.stopped === most) : undefined;
  return (
    <Card title="Where people stop" className="grow">
      {first <= 1 && rows.every((row) => row.reached === 0) ? (
        <p className="foot-note">No responses or saved drafts yet. When people start the form, how far they get shows here.</p>
      ) : (
        <>
          {rows.map((row) => (
            <div key={row.fieldKey} className="frm-drop">
              <span className="frm-drop-l">{row.label}</span>
              <span className={row === worst ? "bar frm-drop-bar frm-worst" : "bar frm-drop-bar"} role="img" aria-label={row.reached + " people got here"}>
                <span style={{ ["--w" as string]: (row.reached / first) * 100 + "%" }} />
              </span>
              <b className="num">{row.reached}</b>
            </div>
          ))}
          {worst ? <p className="foot-note">{"Most people who stop do so at " + worst.label + "."}</p> : null}
        </>
      )}
    </Card>
  );
}
