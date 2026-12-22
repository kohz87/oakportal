import Link from "next/link";
import { Card } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadLoggedCommunications } from "../_lib/load-logged-communications";
import { LogCommunicationButton } from "./LogCommunicationButton";
import type { LogCompanyOption } from "./LogCommunicationForm";
import { LoggedCommunicationTable } from "./LoggedCommunicationTable";

const MAX_COMPANIES = 100;

export interface CommunicationLogCardProps {
  ctx: Ctx;
  /** One company (its own page) or the companies a contact is linked to. */
  companyId?: string;
  companyIds?: readonly string[];
  /** The companies the Log button can choose from, for a page that has more than one. */
  logCompanies?: readonly LogCompanyOption[];
  subtitle: string;
}

// "Calls, meetings and notes" on a company or contact page: the team's log for those companies, with Logged by and When and Open,
// Edit and Remove on each row, and a Log button for people who may log. Left out when the person cannot read communications.
export async function CommunicationLogCard({ ctx, companyId, companyIds, logCompanies, subtitle }: CommunicationLogCardProps) {
  if (!companyId && (!companyIds || companyIds.length === 0)) return null;
  // A contact linked to more than 100 companies shows the first 100 (the most one query takes), and the card says so.
  const capped = companyIds !== undefined && companyIds.length > MAX_COMPANIES;
  const ids = capped ? companyIds.slice(0, MAX_COMPANIES) : companyIds;
  const [log, canLog] = await Promise.all([
    loadLoggedCommunications(ctx, companyId ? { companyId } : { companyIds: [...(ids ?? [])] }),
    hasPermission(ctx, "communication", "create"),
  ]);
  if (!log) return null;
  return (
    <Card
      title="Calls, meetings and notes"
      subtitle={capped ? subtitle + " (first " + MAX_COMPANIES + " companies)" : subtitle}
      actions={canLog ? <LogCommunicationButton companyId={companyId} companies={logCompanies} /> : undefined}
    >
      <LoggedCommunicationTable
        rows={log.rows}
        canLinkCompanies={log.canLinkCompanies}
        canEdit={log.canEdit}
        canRemove={log.canRemove}
        showCompany={!companyId}
        emptyText="Nothing logged yet"
        emptyHint="Use Log a call or note to record a call, meeting or note."
      />
      {log.total > log.rows.length ? (
        <p className="foot-note">
          Showing the newest {log.rows.length} of {log.total}.
          {/* A contact's companies have no single Communication filter, so only one company's page can link to all of its entries. */}
          {companyId ? <> <Link href={"/communication?company=" + encodeURIComponent(companyId)}>See them all in Communication</Link></> : null}
        </p>
      ) : null}
    </Card>
  );
}
