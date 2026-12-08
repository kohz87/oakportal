import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import { type DataColumn } from "@/components/ui";
import { CommunicationSubLine } from "../_components/CommunicationSubLine";
import { OutlookMark } from "../_components/OutlookMark";
import type { CommunicationRow } from "./to-communication-rows";

const NO_SUBJECT = "(no subject)";

export interface CommunicationColumnOptions {
  /** Company names are links only when the person can read companies. */
  canLinkCompanies: boolean;
  /** The log of calls, meetings and notes: Logged by and When, with the channel, direction and summary under the subject. Matched emails use From and Received. */
  log?: boolean;
  /** False on a company's own page, where every row is that company. */
  showCompany?: boolean;
}

// The table columns of the Communication page (mockup "Matched emails": subject, company, from, received) and of the call log,
// which says who logged each entry and when it happened.
export function communicationColumns({ canLinkCompanies, log = false, showCompany = true }: CommunicationColumnOptions): readonly DataColumn<CommunicationRow>[] {
  const company: DataColumn<CommunicationRow> = {
    key: "companyName",
    label: "Company",
    render: (row) => (canLinkCompanies ? <Link href={"/companies/" + row.companyId}>{shortCompanyName(row.companyName)}</Link> : shortCompanyName(row.companyName)),
  };
  return [
    {
      key: "subject",
      label: "Subject",
      render: (row) => <b>{row.subject || row.summary || NO_SUBJECT}</b>,
      sub: log ? (row) => <CommunicationSubLine row={row} /> : (row) => (row.fromMailbox ? <OutlookMark webUrl={row.webUrl} /> : null),
    },
    ...(showCompany ? [company] : []),
    log ? { key: "loggedBy", label: "Logged by" } : { key: "from", label: "From" },
    { key: "when", label: log ? "When" : "Received", width: "nowrap", sortValue: (row) => row.whenMs },
  ];
}
