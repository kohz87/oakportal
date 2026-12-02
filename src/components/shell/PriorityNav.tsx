"use client";

import { createElement, Fragment, useRef, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { PriorityCue } from "./PriorityCue";
import { PriorityMore } from "./PriorityMore";
import { usePriorityFit } from "./use-priority-fit";
import { usePriorityScrollActive } from "./use-priority-scroll-active";
import { usePriorityScrollCue } from "./use-priority-scroll-cue";

export interface PriorityItem {
  key: string;
  active: boolean;
  /** inMenu is true for the copy inside the More menu: render a plain link or button with role="menuitem". */
  render: (inMenu: boolean) => ReactNode;
}

export interface PriorityNavProps {
  as?: "div" | "nav";
  /** The strip's own class (sn-tabs, ssn or tabs). */
  className: string;
  /** The More button wears the item class of that strip (sn, none, or tabs' own button style). */
  moreClass?: string;
  items: readonly PriorityItem[];
  role?: string;
  "aria-label"?: string;
}

/**
 * A strip of tabs on one line. The tabs that do not fit collapse into a trailing "More" menu and the active tab always
 * stays visible. On a phone or at high zoom (600px and narrower, see nav.css) the strip scrolls sideways instead (with a fade and arrow on the side that still hides tabs) and More is not shown. Shared by the section tabs, the Setup tabs and pills, and the tab rows of the
 * client, form and document pages.
 */
export function PriorityNav({ as = "div", className, moreClass = "", items, role, "aria-label": label }: PriorityNavProps) {
  const box = useRef<HTMLElement>(null);
  const active = items.findIndex((item) => item.active);
  const off = usePriorityFit(box, items.length, active);
  usePriorityScrollActive(box, active);
  usePriorityScrollCue(box);
  const hidden = off.length > 0;
  const entries = items.map((item, index) => (
    <span key={item.key} className="pn-i" data-off={off.includes(index) ? "" : undefined}>
      {item.render(false)}
    </span>
  ));
  const tabs = role === "tablist";
  // A role (tablist) goes on an inner wrapper that owns only the tabs; the More button and its menu stay outside it.
  return createElement(
    as,
    { className: cx(className, "pn"), ref: box, role: tabs ? undefined : role, "aria-label": tabs ? undefined : label },
    <PriorityCue key="cue-l" box={box} side="left" />,
    tabs ? (
      <div className="pn-tl" role="tablist" aria-label={label}>
        {entries}
      </div>
    ) : (
      entries
    ),
    <PriorityMore key="more" buttonClass={moreClass} needed={hidden}>
      {off.map((index) => <Fragment key={items[index]?.key}>{items[index]?.render(true)}</Fragment>)}
    </PriorityMore>,
    <PriorityCue key="cue-r" box={box} side="right" />,
  );
}
