import Link from "next/link";
import type { ReactNode } from "react";
import type { DetailChange } from "@/lib/diff/detail-change";
import type { DiffRow } from "@/lib/diff/diff-types";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { ComparePaper } from "./ComparePaper";
import { CompareWith } from "./CompareWith";
import { DetailChanges } from "./DetailChanges";
import { historyHref } from "./history-href";
import type { HistoryVersion, HistoryView } from "./history-types";
import { VersionList } from "./VersionList";

export interface VersionHistoryProps {
  /** The history page's own address, without a query. */
  baseHref: string;
  /** Newest first. */
  versions: readonly HistoryVersion[];
  current: number;
  view: HistoryView;
  /** Settings that differ, from the older version to the newer. */
  changes: readonly DetailChange[];
  /** The compared wording, from the older version to the newer (diffHtml), or null when it cannot be compared word by word. */
  rows: readonly DiffRow[] | null;
  /** The font and spacing the newer version is set in; without it, the default. */
  letter?: PageLetter | null;
  /** Lines worth knowing about the chosen version, e.g. that a standard clause has changed since. */
  notes?: readonly string[];
  /** Shown in place of the wording when rows is null (a Word file's download links). */
  children?: ReactNode;
  /** The RestoreBar, for someone who may restore. */
  restore?: ReactNode;
}

// A history page's body: the versions at the left, what differs at the right, the restore bar at the foot. On a phone two tabs switch
// between the two halves. Whichever version was picked first, "removed" and "added" always read from the older to the newer.
export function VersionHistory({ baseHref, versions, current, view, changes, rows, letter, notes = [], children, restore }: VersionHistoryProps) {
  const same = view.selected === view.compared;
  const unchanged = !same && rows !== null && rows.every((row) => row.kind === "same");
  const lines = [...notes, ...(same ? ["Choose another version to compare."] : []), ...(unchanged ? ["The wording is the same in both versions."] : [])];
  return (
    <div className="hist" data-show={view.show}>
      <nav className="seg hist-switch" aria-label="Show">
        {(["list", "compare"] as const).map((show) => (
          <Link key={show} href={historyHref(baseHref, { ...view, show })} scroll={false} className={view.show === show ? "on" : undefined} aria-current={view.show === show ? "true" : undefined}>
            {show === "list" ? "Versions" : "Compare"}
          </Link>
        ))}
      </nav>
      <div className="hist-cols">
        <VersionList baseHref={baseHref} versions={versions} current={current} view={view} />
        <div className="hist-compare">
          <div className="hist-strip">
            <span>Version {view.selected} compared with</span>
            <CompareWith baseHref={baseHref} view={view} numbers={versions.map((version) => version.number)} current={current} />
            <span className="hist-legend">
              <del>removed</del> <ins>added</ins>
            </span>
          </div>
          {lines.map((line) => (
            <p key={line} className="hist-note">
              {line}
            </p>
          ))}
          <DetailChanges changes={changes} />
          {rows ? <ComparePaper rows={rows} letter={letter} /> : children}
        </div>
      </div>
      {restore}
    </div>
  );
}
