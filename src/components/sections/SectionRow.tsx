"use client";

import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { Icon, MoreMenu, TogglePill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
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
  /** What stands under a chosen row. */
  under?: ReactNode;
}

// One row of the list of sections: its handle, its switch (or a lock), its name with its number, and its menu.
export function SectionRow({ row, chosen, hot, switchWords = "", canEdit, first, last, dragged, drop, onHandle, onChoose, onHot, onSwitch, onStep, menuBefore, menuAfter, under }: SectionRowProps) {
  const step = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    onStep(event.key === "ArrowUp" ? -1 : 1);
  };
  return (
    <div className={cx("secs-item", chosen && "on", !chosen && hot && "hot", !row.on && "is-off", dragged && "drag", drop && "drop-" + drop)} onPointerEnter={() => onHot(true)} onPointerLeave={() => onHot(false)}>
      <div className="secs-row">
        {canEdit ? (
          <button type="button" className="secs-grip" data-grip={row.id} aria-label={"Move " + row.name + ": up and down arrow keys"} title="Drag to move" onKeyDown={step} {...onHandle}>
            <Icon name="grip" size={16} />
          </button>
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
                {([[-1, "Move up", first], [1, "Move down", last]] as const).map(([by, words, isEnd]) => (
                  <button
                    key={words}
                    type="button"
                    aria-disabled={isEnd}
                    onClick={() => {
                      if (isEnd) return;
                      close();
                      onStep(by);
                    }}
                  >
                    {words}
                  </button>
                ))}
                {menuAfter?.(close)}
              </>
            )}
          </MoreMenu>
        ) : null}
      </div>
      {chosen && under ? <div className="secs-under">{under}</div> : null}
    </div>
  );
}
