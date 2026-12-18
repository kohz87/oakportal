"use client";

import { Fragment } from "react";
import { MoreMenu } from "./MoreMenu";

export interface PathCrumbsProps {
  crumbs: readonly { id: string; name: string; plain?: boolean }[];
  /** Called with the ID and position of a crumb a person chose (a plain crumb is never passed here). */
  onJump: (id: string, index: number) => void;
  disabled?: boolean;
  label?: string;
}

// The folder path as a row of buttons, the last one being the current folder. A plain crumb is text only. With more than three crumbs the
// clickable ones between the first and the last two fold into a "…" menu on a narrow screen (CSS decides which is shown); plain crumbs are never
// folded, so the path never loses its place above the clients folder.
export function PathCrumbs({ crumbs, onJump, disabled = false, label = "Folder path" }: PathCrumbsProps) {
  if (crumbs.length === 0) return null;
  const last = crumbs.length - 1;
  const folded = (index: number) => index > 0 && index < last - 1 && !crumbs[index].plain;
  const menu = crumbs.flatMap((crumb, index) => (folded(index) ? [{ crumb, index }] : []));
  return (
    <nav className="pk-crumbs" aria-label={label}>
      <ol>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.id + "-" + index}>
            {/* The menu stands where the first folded crumb was, so the narrow path still reads in order. */}
            {index === menu[0]?.index ? (
              <li className="pk-more">
                <span aria-hidden="true">/</span>
                <MoreMenu label="Show hidden folders" text="…">
                  {(close) =>
                    menu.map(({ crumb, index: at }) => (
                      <button key={crumb.id + "-" + at} type="button" disabled={disabled} onClick={() => { close(); onJump(crumb.id, at); }}>
                        {crumb.name}
                      </button>
                    ))
                  }
                </MoreMenu>
              </li>
            ) : null}
            <li className={folded(index) ? "pk-mid" : undefined}>
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {index === last ? (
                <span aria-current="page">{crumb.name}</span>
              ) : crumb.plain ? (
                <span className="pk-plain">{crumb.name}</span>
              ) : (
                <button type="button" className="pk-crumb" disabled={disabled} onClick={() => onJump(crumb.id, index)}>
                  {crumb.name}
                </button>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
