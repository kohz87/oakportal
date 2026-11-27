import { Card } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";

export interface FormDropoffCardProps {
  rows: DropoffRow[];
  /** How many browser sessions opened the public link. */
  views: number;
}

// Where people stop: how many people got to each question, as the mockup's reach funnel, starting with "Opened the link". The
// question where most saved drafts stopped is amber. Everyone who reached a question opened the link, so the first row is
// never lower than the first question (forms opened before views were counted).
export function FormDropoffCard({ rows, views }: FormDropoffCardProps) {
  const opened = Math.max(views, ...rows.map((row) => row.reached));
  const first = Math.max(1, opened);
  const most = Math.max(...rows.map((row) => row.stopped), 0);
  const worst = most > 0 ? rows.find((row) => row.stopped === most) : undefined;
  return (
    <Card title="Where people stop" className="grow">
      {opened === 0 ? (
        <p className="foot-note">No one has opened the link yet. Once people do, how far they get shows here.</p>
      ) : (
        <>
          <div className="frm-drop">
            <span className="frm-drop-l">Opened the link</span>
            <span className="bar frm-drop-bar" role="img" aria-label={opened + " people opened the link"}>
              <span style={{ ["--w" as string]: (opened / first) * 100 + "%" }} />
            </span>
            <b className="num">{opened}</b>
          </div>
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
