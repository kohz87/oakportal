"use client";

import Link from "next/link";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { countUnreadNotifications } from "./count-unread-notifications";
import { markNotificationsRead } from "./mark-notifications-read";
import { notificationKey } from "./notification-key";
import { parseNotificationMarks } from "./parse-notification-marks";
import { readNotificationMarks } from "./read-notification-marks";
import { subscribeNotificationMarks } from "./subscribe-notification-marks";
import { useDismiss } from "./useDismiss";
import type { NotificationItem } from "./types";

export interface NotificationsProps {
  items: readonly NotificationItem[];
  /** "<userId>:<workspaceId>": whose read marks these are. */
  scope: string;
  /** The workspace these belong to, named under the heading so the list is not mistaken for another workspace's. */
  workspaceName?: string;
}

/** Bell with an unread count and a popover listing the items passed in; each can be marked read (remembered in this browser, for this person and workspace). */
export function Notifications({ items, scope, workspaceName }: NotificationsProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  // Before the page is live nothing is known to be read, so the server and the first paint agree.
  const subscribe = useCallback((onChange: () => void) => subscribeNotificationMarks(scope, onChange), [scope]);
  const marks = useSyncExternalStore(subscribe, () => readNotificationMarks(scope), () => "");
  const read = parseNotificationMarks(marks);
  const unread = countUnreadNotifications(items, read);
  const label = unread > 0 ? "Notifications, " + unread + " unread" : "Notifications";

  return (
    <span ref={ref} className="rel">
      <button type="button" className="iconbtn" aria-label={label} title="Notifications" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="bell" size={18} />
        {unread > 0 ? (
          <span className="bell-n" aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="card notif-card">
          <div className="notif-head">
            <h3>Notifications</h3>
            {workspaceName ? <span className="mut grow" title="Only this workspace's items are listed">in {workspaceName}</span> : null}
            {unread > 0 ? (
              <button type="button" className="btn sm" onClick={() => markNotificationsRead(scope, items.map(notificationKey))}>
                Mark all as read
              </button>
            ) : null}
          </div>
          <div className="list">
            {items.length === 0 ? <span className="mut">Nothing needs your attention.</span> : null}
            {items.map((item) => {
              const key = notificationKey(item);
              const isRead = read.has(key);
              const text = (
                <span className="a">
                  <b>{item.title}</b>
                  {item.detail ? <span>{item.detail}</span> : null}
                </span>
              );
              return item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cx("li", isRead ? "read" : "unread")}
                  onClick={() => {
                    markNotificationsRead(scope, [key]);
                    setOpen(false);
                  }}
                >
                  {text}
                </Link>
              ) : (
                <div key={item.id} className={cx("li", isRead ? "read" : "unread")}>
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
