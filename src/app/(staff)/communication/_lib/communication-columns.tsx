import Link from "next/link";
import { type DataColumn } from "@/components/ui";
import type { CommunicationRow } from "./to-communication-rows";

// The table columns of the Communication page (mockup "Matched emails"): subject, company, from, received. Company
// names are links only when the person can read companies.
export function communicationColumns(canLinkCompanies: boolean): readonly DataColumn<CommunicationRow>[] {
  return [
    {
      key: "subject",
      label: "Subject",
      render: (row) => <b>{row.subject || row.summary}</b>,
      sub: (row) => row.channel + " · " + row.direction + (row.subject ? " · " + row.summary : ""),
    },
    {
      key: "companyName",
      label: "Company",
      render: (row) => (canLinkCompanies ? <Link href={"/companies/" + row.companyId}>{row.companyName}</Link> : row.companyName),
    },
    { key: "from", label: "From" },
    { key: "when", label: "Received", width: "nowrap" },
  ];
}
