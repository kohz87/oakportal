"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui";
import type { SystemNotice } from "@/server/home/build-system-notices";
import { dismissNotice } from "./dismiss-notice";
import { noticesNotHidden } from "./notices-not-hidden";
import { readDismissedNotices } from "./read-dismissed-notices";
import { subscribeDismissedNotices } from "./subscribe-dismissed-notices";

// The mail, scheduler, job and backup notices, as a card on Home and on the Setup pages that need them. Each can be hidden with
// "Hide for now"; it then stays hidden in this workspace, on every page, until the browser session ends or the notice changes. Nothing when there are none.
export function SystemNoticeStrip({ notices, workspaceId }: { notices: SystemNotice[]; workspaceId: string }) {
  const hidden = useSyncExternalStore(subscribeDismissedNotices, () => readDismissedNotices(workspaceId), () => "");
  const shown = noticesNotHidden(notices, hidden);
  if (shown.length === 0) return null;
  return (
    <section className="card home-score-strip home-notice-strip" aria-label="Mail, scheduler, jobs and backups">
      {shown.map((notice) => (
        <div className="home-score-head" key={notice.id}>
          <span className="smk off home-strip-mark">!</span>
          <div className="flex-fill">
            <b>{notice.title}</b>
            <span>{notice.text}</span>
          </div>
          <Button size="sm" variant="ghost" onClick={() => dismissNotice(workspaceId, notice)} title="Hide this notice for now">
            Hide for now
          </Button>
        </div>
      ))}
    </section>
  );
}
