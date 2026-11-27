import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import { type DataColumn } from "@/components/ui";
import type { CommunicationRow } from "./to-communication-rows";

// The table columns of the Communication page (mockup "Matched emails"): subject, company, from, received. The log of
// calls and meetings (withDetail) adds the channel, direction and summary under the subject. Company names are
// links only when the person can read companies.
export function communicationColumns(canLinkCompanies: boolean, withDetail = false): readonly DataColumn<CommunicationRow>[] {
  return [
    {
      key: "subject",
      label: "Subject",
      render: (row) => <b>{row.subject || row.summary}</b>,
      sub: withDetail ? (row) => row.channel + " · " + row.direction + (row.subject ? " · " + row.summary : "") : undefined,
    },
    {
      key: "companyName",
      label: "Company",
      render: (row) => (canLinkCompanies ? <Link href={"/companies/" + row.companyId}>{shortCompanyName(row.companyName)}</Link> : shortCompanyName(row.companyName)),
    },
    { key: "from", label: "From" },
    { key: "when", label: "Received", width: "nowrap" },
  ];
}
