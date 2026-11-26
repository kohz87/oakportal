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
    <span ref={ref} style={{ position: "relative" }}>
      <button type="button" className="iconbtn" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="bell" size={18} />
      </button>
      {open ? (
        <div className="pop">
          <b>Notifications</b>
          {items.length === 0 ? <span>Nothing needs your attention.</span> : null}
          {items.map((item) =>
            item.href ? (
              <Link key={item.id} href={item.href} onClick={() => setOpen(false)}>
                <span>{item.title}</span>
                {item.detail ? <small>{item.detail}</small> : null}
              </Link>
            ) : (
              <div key={item.id}>
                <span>{item.title}</span>
                {item.detail ? <small>{item.detail}</small> : null}
              </div>
            ),
          )}
        </div>
      ) : null}
    </span>
  );
}
