import Link from "next/link";
import { ClipText, Icon } from "@/components/ui";
import { httpsUrlOrNull } from "@/lib/sharepoint/https-url-or-null";

export interface SharePointFactProps {
  companyId: string;
  folder: { folderName: string; folderWebUrl: string } | null;
  /** SharePoint is switched on for the workspace; while it is off the folder is not opened from here. */
  sharePointOn: boolean;
}

// The SharePoint folder fact. A linked folder opens in SharePoint (a new tab) only when SharePoint is on and the stored address is https;
// otherwise, and when nothing is linked, the chevron goes to the Documents tab, where the folder is linked.
export function SharePointFact({ companyId, folder, sharePointOn }: SharePointFactProps) {
  const documents = "/companies/" + companyId + "?tab=documents";
  if (!folder) {
    return (
      <Link href={documents} className="co-fact-link co-fact-row" aria-label="Not linked. Link a SharePoint folder in Documents.">
        <span>Not linked</span>
        <Icon name="chevron" size={16} />
      </Link>
    );
  }
  const external = sharePointOn ? httpsUrlOrNull(folder.folderWebUrl) : null;
  if (external) {
    return (
      <a href={external} target="_blank" rel="noopener noreferrer" title="Open the folder in SharePoint" className="co-fact-link co-fact-row">
        <ClipText text={folder.folderName} />
        <Icon name="chevron" size={16} />
      </a>
    );
  }
  return (
    <Link href={documents} className="co-fact-link co-fact-row" aria-label={"Folder " + folder.folderName + ". Open Documents to see it."}>
      <ClipText text={folder.folderName} />
      <Icon name="chevron" size={16} />
    </Link>
  );
}
