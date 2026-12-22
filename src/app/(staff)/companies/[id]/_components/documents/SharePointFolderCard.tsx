import { Button, Card, ListRow } from "@/components/ui";
import { linkedFolderLabel } from "@/lib/sharepoint/linked-folder-label";
import { FolderManageButtons } from "./FolderManageButtons";
import { LinkFolderButton } from "./LinkFolderButton";
import type { SharePointFolderView } from "./sharepoint-folder-view";

export interface SharePointFolderCardProps {
  companyId: string;
  /** The mapped folder, or null when none is linked. */
  folder: SharePointFolderView | null;
  /** The clients folder setting, so the linked folder reads from there down. */
  clientsFolder: string;
  /** The Microsoft 365 connector has a SharePoint site. */
  ready: boolean;
  /** The person may change the company (link, check, unlink). */
  canEdit: boolean;
  /** Files in the Treasury category. */
  treasury: number;
  /** Files in the Corporate secretarial category only. */
  corporateSecretarial: number;
  /** Generated documents, counted apart from the vault categories; null when the person may not see them (no row then). */
  generated: number | null;
  signed: number;
  /** More vault files than were read, so the two category counts are at least these. */
  vaultCut?: boolean;
  /** More generated documents than were read. */
  generatedCut?: boolean;
}

const SHAREPOINT_OFF = "SharePoint is switched off, so nothing is saved to this folder. An admin turns it on in Setup › Connectors › Microsoft 365.";

// "SharePoint folder" (mockup): where files here are also saved, with a file count per folder. A company with no folder gets "Link a folder"
// (search or browse the clients folder, or create a folder there); without a SharePoint site (or with SharePoint switched off), or without the right to change the company, the button is off and says why, and a
// linked folder is only shown (no link, no Check), with a note: only Unlink, which never calls SharePoint, stays.
export function SharePointFolderCard({ companyId, folder, clientsFolder, ready, canEdit, treasury, corporateSecretarial, generated, signed, vaultCut = false, generatedCut = false }: SharePointFolderCardProps) {
  // With SharePoint on, a signed copy of a company with no folder still goes there, under Ad hoc signing.
  const unlinked = "No folder linked yet. " + (ready ? "Signed copies are saved under Ad hoc signing." : "Files are kept in Oakportal only.");
  const path = folder ? linkedFolderLabel({ name: folder.name, webUrl: folder.url }, clientsFolder) : "";
  return (
    <Card title="SharePoint folder" subtitle={folder ? "Files here are also saved to" : unlinked}>
      {folder ? (
        <>
          <div className="mono co-path">
            {folder.url && ready ? (
              <a href={folder.url} target="_blank" rel="noopener noreferrer">
                {path}
              </a>
            ) : (
              path
            )}
          </div>
          {ready ? (
            folder.checked ? <p className="foot-note">{"Checked " + folder.checked}</p> : null
          ) : (
            <p className="foot-note">{SHAREPOINT_OFF}</p>
          )}
          {canEdit ? <FolderManageButtons companyId={companyId} ready={ready} /> : null}
        </>
      ) : ready && canEdit ? (
        <LinkFolderButton companyId={companyId} label="Link a folder" />
      ) : (
        <Button size="sm" reason={canEdit ? SHAREPOINT_OFF : "You can't change this company"}>
          Link a folder
        </Button>
      )}
      {folder ? (
        <div className="list">
          <ListRow title="Treasury" subtitle={treasury + (vaultCut ? "+" : "") + (treasury === 1 && !vaultCut ? " file" : " files")} />
          <ListRow title="Corporate secretarial" subtitle={corporateSecretarial + (vaultCut ? "+" : "") + (corporateSecretarial === 1 && !vaultCut ? " file" : " files")} />
          {generated === null ? null : <ListRow title="Generated" subtitle={generated + (generatedCut ? "+" : "") + (generated === 1 && !generatedCut ? " file" : " files")} />}
          <ListRow title="Signed documents" subtitle={signed + (signed === 1 ? " file" : " files")} />
        </div>
      ) : null}
    </Card>
  );
}
