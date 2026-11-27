"use client";

import { createElement, Fragment, useRef, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { PriorityMore } from "./PriorityMore";
import { usePriorityFit } from "./use-priority-fit";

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
 * stays visible; nothing scrolls sideways. Shared by the section tabs, the Setup tabs and pills, and the tab rows of the
 * client, form and document pages.
 */
export function PriorityNav({ as = "div", className, moreClass = "", items, role, "aria-label": label }: PriorityNavProps) {
  const box = useRef<HTMLElement>(null);
  const off = usePriorityFit(box, items.length, items.findIndex((item) => item.active));
  const hidden = off.length > 0;
  return createElement(
    as,
    { className: cx(className, "pn"), ref: box, role, "aria-label": label },
    items.map((item, index) => (
      <span key={item.key} className="pn-i" data-off={off.includes(index) ? "" : undefined}>
        {item.render(false)}
      </span>
    )),
    <PriorityMore key="more" buttonClass={moreClass} needed={hidden}>
      {off.map((index) => <Fragment key={items[index]?.key}>{items[index]?.render(true)}</Fragment>)}
    </PriorityMore>,
  );
}
