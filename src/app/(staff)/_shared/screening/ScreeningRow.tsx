import Link from "next/link";
import { ButtonLink, ListRow, StatusPill } from "@/components/ui";

export interface ScreeningRowProps {
  name: string;
  href?: string;
  line: string;
  /** The word on the pill, or null when this person may not see it. */
  pill: string | null;
  progress: string | null;
  reportId: string | null;
}

// One name on the Screening tab, with its report and its status, or how far its check is.
export function ScreeningRow({ name, href, line, pill, progress, reportId }: ScreeningRowProps) {
  return (
    <ListRow
      className="screening-row"
      title={href ? <Link href={href}>{name}</Link> : name}
      subtitle={line}
      right={
        progress ? (
          <span className="screening-progress">{progress}</span>
        ) : (
          <span className="acts">
            {reportId ? (
              <ButtonLink size="sm" href={"/documents/vault/" + reportId} aria-label={"Report of " + name}>
                Report
              </ButtonLink>
            ) : null}
            {pill ? <StatusPill status={pill} /> : null}
          </span>
        )
      }
    />
  );
}
