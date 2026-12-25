"use client";

import { FieldWarning } from "@/components/ui/FieldWarning";
import { MoreMenu } from "@/components/ui/MoreMenu";
import { TogglePill } from "@/components/ui/TogglePill";
import type { ResolutionItem } from "@/lib/templates/resolutions/resolution-list-schema";

export interface ResolutionRowProps {
  item: ResolutionItem;
  /** Its number in the document; null while it is off. */
  number: number | null;
  first: boolean;
  last: boolean;
  disabled: boolean;
  /** Why it cannot be printed. */
  problem?: string;
  /** Left out where its words are changed in the text beside the list. */
  onEdit?: () => void;
  onSwitch: (on: boolean) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}

// One resolution of a list: its switch, and a menu to move it or take it out.
export function ResolutionRow({ item, number, first, last, disabled, problem, onEdit, onSwitch, onMove, onRemove }: ResolutionRowProps) {
  const heading = item.heading || "Resolution without a heading";
  return (
    <li className="live-switch">
      <div className="res-row">
        <div className="tgl">
          <TogglePill label={<b>{(number === null ? "" : number + ". ") + heading}</b>} description={item.kind === "CUSTOM" ? "Own wording" : undefined} checked={item.on !== false} disabled={disabled} onChange={onSwitch} />
        </div>
        {disabled ? null : (
          <MoreMenu label={"Change “" + heading + "”"}>
            {(close) => {
              const run = (action: () => void) => () => {
                close();
                action();
              };
              return (
                <>
                  {onEdit ? <button type="button" onClick={run(onEdit)}>Edit</button> : null}
                  <button type="button" disabled={first} onClick={run(() => onMove(-1))}>Move up</button>
                  <button type="button" disabled={last} onClick={run(() => onMove(1))}>Move down</button>
                  <button type="button" onClick={run(onRemove)}>Remove</button>
                </>
              );
            }}
          </MoreMenu>
        )}
      </div>
      {problem ? <FieldWarning>{problem}</FieldWarning> : null}
    </li>
  );
}
