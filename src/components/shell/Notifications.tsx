"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui";
import { useDismiss } from "./useDismiss";
import type { NotificationItem } from "./types";

export interface NotificationsProps {
  items: readonly NotificationItem[];
}

/** Bell with a popover listing the items passed in. */
export function Notifications({ items }: NotificationsProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <span ref={ref} className="rel">
      <button type="button" className="iconbtn" aria-label="Notifications" title="Notifications" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="bell" size={18} />
        {items.length > 0 ? <span className="bell-n" aria-label={items.length + " notifications"}>{items.length}</span> : null}
      </button>
      {open ? (
        <div className="card notif-card">
          <h3>Notifications</h3>
          <div className="list">
            {items.length === 0 ? <span className="mut">Nothing needs your attention.</span> : null}
            {items.map((item) => {
              const text = (
                <span className="a">
                  <b>{item.title}</b>
                  {item.detail ? <span>{item.detail}</span> : null}
                </span>
              );
              return item.href ? (
                <Link key={item.id} href={item.href} className="li" onClick={() => setOpen(false)}>
                  {text}
                </Link>
              ) : (
                <div key={item.id} className="li">
                  {text}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </span>
  );
}
