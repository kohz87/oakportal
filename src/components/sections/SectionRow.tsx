"use client";

import type { PointerEvent, ReactNode } from "react";
import { Icon, MoreMenu, TogglePill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { MoveGrip } from "./MoveGrip";
import { MoveItems } from "./MoveItems";
import type { SectionRowData } from "./section-row-data";

export interface SectionRowProps {
  row: SectionRowData;
  chosen: boolean;
  hot: boolean;
  /** Said after the name on the switch: ", on at the start" in a template. */
  switchWords?: string;
  canEdit: boolean;
  first: boolean;
  last: boolean;
  dragged: boolean;
  /** The edge a dragged row would come to stand at. */
  drop: "above" | "below" | null;
  onHandle: { onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void };
  onChoose: () => void;
  onHot: (on: boolean) => void;
  onSwitch: (on: boolean) => void;
  onStep: (by: -1 | 1) => void;
  /** Its own entries of the menu, before and after Move up and Move down. */
  menuBefore?: (close: () => void) => ReactNode;
  menuAfter?: (close: () => void) => ReactNode;
  /** What always stands under it. */
  below?: ReactNode;
  /** What stands under a chosen row. */
  under?: ReactNode;
}

// One row of the list of sections: its handle, its switch (or a lock), its name with its number, and its menu.
export function SectionRow({ row, chosen, hot, switchWords = "", canEdit, first, last, dragged, drop, onHandle, onChoose, onHot, onSwitch, onStep, menuBefore, menuAfter, below, under }: SectionRowProps) {
  return (
    <div className={cx("secs-item", chosen && "on", !chosen && hot && "hot", !row.on && "is-off", dragged && "drag", drop && "drop-" + drop)} onPointerEnter={() => onHot(true)} onPointerLeave={() => onHot(false)}>
      <div className="secs-row">
        {canEdit ? (
          <MoveGrip id={row.id} name={row.name} onHandle={onHandle} onStep={onStep} />
        ) : null}
        {row.always ? (
          <span className="secs-slot">
            <Icon name="lock" size={15} />
          </span>
        ) : (
          <TogglePill label={row.name} hideLabel aria-label={row.name + switchWords} checked={row.on} disabled={!canEdit} onChange={onSwitch} />
        )}
        <button type="button" className="secs-pick" aria-pressed={chosen} onClick={onChoose}>
          <b>
            {row.number ? row.number + " " : ""}
            {row.name}
          </b>
          {row.about ? <span>{row.about}</span> : null}
        </button>
        {row.always ? <span className="secs-always">Always on</span> : null}
        {canEdit ? (
          <MoreMenu label={"More for " + row.name}>
            {(close) => (
              <>
                {menuBefore?.(close)}
                <MoveItems first={first} last={last} close={close} onStep={onStep} />
                {menuAfter?.(close)}
              </>
            )}
          </MoreMenu>
        ) : null}
      </div>
      {below ? <div className="secs-below">{below}</div> : null}
      {chosen && under ? <div className="secs-under">{under}</div> : null}
    </div>
  );
}
