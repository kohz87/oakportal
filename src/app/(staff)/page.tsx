import type { Metadata } from "next";
import { Fragment } from "react";
import { readCompanyScope } from "./_shared/read-company-scope";
import { requireCtx } from "@/lib/auth/require-ctx";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { greetingForHour } from "@/server/home/greeting-for-hour";
import { homeSubtitle } from "@/server/home/home-subtitle";
import { needFixCategories } from "@/server/home/need-fix-categories";
import { loadFirstSteps } from "@/server/home/load-first-steps";
import { loadBackupNotices } from "@/server/home/load-backup-notices";
import { loadSystemNotices } from "@/server/home/load-system-notices";
import { loadHomeData } from "@/server/home/load-home-data";
import { SystemNoticeStrip } from "./_shared/SystemNoticeStrip";
import { givenNameOf } from "./_home/given-name-of";
import { FirstStepsCard } from "./_home/FirstStepsCard";
import { DueThisWeekCard } from "./_home/DueThisWeekCard";
import { ForApprovalCard } from "./_home/ForApprovalCard";
import { HomeGreeting } from "./_home/HomeGreeting";
import { HomeScoreOffStrip } from "./_home/HomeScoreOffStrip";
import { HomeScoreStripSlot } from "./_home/HomeScoreStripSlot";
import { NeedAFixCard } from "./_home/NeedAFixCard";
import { StartHereCard } from "./_home/StartHereCard";

export const metadata: Metadata = { title: "Home · Oakportal" };

export default async function StaffHomePage() {
  const ctx = await requireCtx();
  const now = new Date();
  const companyId = await readCompanyScope(ctx);
  const home = await loadHomeData(ctx, now, companyId);
  const connected = home.scoreConnected;
  const notices = (await Promise.all([loadBackupNotices(ctx).catch(() => []), loadSystemNotices(ctx).catch(() => [])])).flat();
  const firstSteps = home.startHere === null ? await loadFirstSteps(ctx) : null;
  // The chosen company is the key: with the same key, React would keep the old company on the screen until Score has answered.
  return (
    <Fragment key={companyId ?? "all"}>
      <HomeGreeting
        greeting={greetingForHour(singaporeParts(now).hour)}
        name={givenNameOf(ctx.actorName)}
        subtitle={homeSubtitle({
          needFix: home.needFixTotal,
          startHere: home.startHere !== null,
          weekCount: home.dueThisWeek.count,
          firstSteps: firstSteps !== null,
          categories: needFixCategories([...(home.startHere ? [home.startHere.source] : []), ...home.needAFix.items.map((item) => item.source)]),
        })}
      />
      {firstSteps ? <FirstStepsCard steps={firstSteps} /> : <StartHereCard item={home.startHere} score={home.startHereScore} connected={connected} />}
      <SystemNoticeStrip notices={notices} workspaceId={ctx.workspaceId} />
      <div className="big3">
        <NeedAFixCard section={home.needAFix} connected={connected} hasTop={home.startHere !== null} />
        <ForApprovalCard section={home.forApproval} connected={connected} />
        <DueThisWeekCard week={home.dueThisWeek} connected={connected} />
      </div>
      {connected ? <HomeScoreStripSlot jobs={home.scoreJobs} /> : <HomeScoreOffStrip />}
    </Fragment>
  );
}
