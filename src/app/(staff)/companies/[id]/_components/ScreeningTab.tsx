import Link from "next/link";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { Card, ClipText, DeferredControl, ListRow, Pill, StatusPill } from "@/components/ui";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
}

// The Screening tab (mockup): one row for the company and one for each current officer, each with its status. The
// company's result is stored; per-person results arrive with the Sentroweb connector, so people show the company's
// status and a possible match is never shown as clear. Run check is deferred (DeferredControl); the risk rating is shown in the first row and is set by hand from the card's More menu.
export async function ScreeningTab({ companyId, view, ctx }: ScreeningTabProps) {
  // The Setup link is only for people who can open Setup > Connectors; others are told to ask an administrator.
  const canOpenSetup = await hasPermission(ctx, "connectors", "read");
  const c = view.company;
  const status = c.screeningStatus ?? "Not run";
  const people = view.officers.filter((officer) => officer.isCurrent);
  return (
    <Card
      title="Screening"
      subtitle="Sentroweb AML/CFT checks of the company, its directors and shareholders. A possible match is never shown as clear."
      actions={
        <span className="acts">
          <DeferredControl label="Run check" connector="Sentroweb" size="sm" />
          <SetRiskForm companyId={companyId} riskRating={c.riskRating} />
        </span>
      }
    >
      <p className="foot-note">
        Run check is switched off because the Sentroweb connector isn&apos;t set up yet.{" "}
        {canOpenSetup ? <Link href="/setup/connectors">Set it up in Setup › Connectors</Link> : "Ask an administrator to set it up."}
      </p>
      <div className="list">
        <ListRow title="Risk rating" subtitle="Set by hand with More actions" right={<Pill tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>} />
        <ListRow
          title={<ClipText text={c.name} />}
          subtitle={"Entity" + (c.screenedAt ? " · last screened " + dateText(c.screenedAt) : "")}
          right={<StatusPill status={status} />}
        />
        {people.map((person) => (
          <ListRow key={person.id} title={<ClipText text={person.name} />} subtitle={humanizeEnum(person.role)} right={<StatusPill status={status} />} />
        ))}
      </div>
    </Card>
  );
}
