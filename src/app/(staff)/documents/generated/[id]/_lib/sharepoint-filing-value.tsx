import type { ReactNode } from "react";
import { httpsUrlOrNull } from "@/lib/sharepoint/https-url-or-null";
import type { DocumentFiling } from "@/server/sharepoint/filing/get-document-filing";

// The Details value for SharePoint: "Filed to SharePoint" (a link when the address is https), "Waiting to file", or a note that a person closed it or that a person must look.
export function sharePointFilingValue(filing: DocumentFiling): ReactNode {
  if (filing.state === "waiting") return "Waiting to file";
  if (filing.state === "closed") return "Not filed here (closed by a person)";
  if (filing.state === "needs-person") return "Not filed. A person needs to look (E-signing page)";
  const url = httpsUrlOrNull(filing.webUrl);
  return url ? <a href={url} target="_blank" rel="noopener noreferrer">Filed to SharePoint</a> : "Filed to SharePoint";
}
