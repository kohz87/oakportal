import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pager } from "@/components/ui/Pager";
import { cx } from "@/components/ui/cx";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { formatDateTime } from "@/lib/time/format-date-time";
import { historyHref } from "./history-href";
import type { HistoryVersion, HistoryView } from "./history-types";
import { VERSIONS_PER_PAGE } from "./versions-per-page";

export interface VersionListProps {
  baseHref: string;
  /** Newest first. */
  versions: readonly HistoryVersion[];
  current: number;
  view: HistoryView;
}

// The kept versions, newest first. Choosing one shows what differs between it and the version it is compared with.
export function VersionList({ baseHref, versions, current, view }: VersionListProps) {
  return (
    <Card title="Versions" className="hist-list">
      <ol className="hist-versions" reversed>
        {paginateRows(versions, view.page, VERSIONS_PER_PAGE).map((version) => {
          const on = version.number === view.selected;
          return (
            <li key={version.number}>
              <Link href={historyHref(baseHref, { ...view, selected: version.number, show: "compare" })} scroll={false} className={cx("hist-version", on && "on")} aria-current={on ? "true" : undefined}>
                <b>
                  Version {version.number}
                  {version.number === current ? " · current" : ""}
                </b>
                <span>{version.what}</span>
                <span>{(version.who ? version.who + ", " : "") + formatDateTime(version.at)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <Pager page={view.page} pageSize={VERSIONS_PER_PAGE} total={versions.length} baseHref={historyHref(baseHref, { ...view, page: 1, show: "list" })} noun={["version", "versions"]} scroll={false} />
    </Card>
  );
}
