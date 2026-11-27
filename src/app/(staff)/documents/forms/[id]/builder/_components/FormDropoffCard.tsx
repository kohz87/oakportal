import { Card } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";

export interface FormDropoffCardProps {
  submitted: number;
  drafts: number;
  rows: DropoffRow[];
}

// Where people stop: for each question, how many saved drafts last stopped there. The worst one is amber.
export function FormDropoffCard({ submitted, drafts, rows }: FormDropoffCardProps) {
  const most = Math.max(1, ...rows.map((row) => row.stopped));
  const worst = rows.find((row) => row.stopped === most && most > 0);
  const subtitle = drafts + (drafts === 1 ? " saved draft" : " saved drafts") + " · " + submitted + " submitted";
  return (
    <Card title="Where people stop" subtitle={subtitle} className="grow">
      {drafts === 0 ? (
        <p className="foot-note">No saved drafts yet. When people save part of the form, the question they stopped at shows here.</p>
      ) : (
        <>
          {rows.map((row) => (
            <div key={row.fieldKey} className="frm-drop">
              <span className="frm-drop-l">{row.label}</span>
              <span className={row === worst ? "bar frm-drop-bar frm-worst" : "bar frm-drop-bar"} role="img" aria-label={row.stopped + " stopped here"}>
                <span style={{ ["--w" as string]: (row.stopped / most) * 100 + "%" }} />
              </span>
              <b className="num">{row.stopped}</b>
            </div>
          ))}
          {worst ? <p className="foot-note">{"Most people who stop do so at " + worst.label + "."}</p> : null}
        </>
      )}
    </Card>
  );
}
