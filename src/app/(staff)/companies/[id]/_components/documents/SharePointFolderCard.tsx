import { Button, Card, ListRow } from "@/components/ui";
import { FolderManageButtons } from "./FolderManageButtons";
import { LinkFolderButton } from "./LinkFolderButton";
import type { SharePointFolderView } from "./sharepoint-folder-view";

export interface SharePointFolderCardProps {
  companyId: string;
  /** The mapped folder, or null when none is linked. */
  folder: SharePointFolderView | null;
  /** The Microsoft 365 connector has a SharePoint site. */
  ready: boolean;
  /** The person may change the company (link, check, unlink). */
  canEdit: boolean;
  statements: number;
  corporateSecretarial: number;
  signed: number;
}

const SHAREPOINT_OFF = "SharePoint is switched off, so nothing is saved to this folder. An admin turns it on in Setup › Connectors › Microsoft 365.";

// "SharePoint folder" (mockup): where files here are also saved, with a file count per folder. A company with no folder gets "Link a folder"
// (search Clients, or create Clients › <company>); without a SharePoint site (or with SharePoint switched off), or without the right to change the company, the button is off and says why, and a
// linked folder is only shown (no link, no Check), with a note: only Unlink, which never calls SharePoint, stays.
export function SharePointFolderCard({ companyId, folder, ready, canEdit, statements, corporateSecretarial, signed }: SharePointFolderCardProps) {
  // With SharePoint on, a signed copy of a company with no folder still goes there, under Ad hoc signing.
  const unlinked = "No folder linked yet. " + (ready ? "Signed copies are saved under Ad hoc signing." : "Files are kept in Oakportal only.");
  return (
    <Card title="SharePoint folder" subtitle={folder ? "Files here are also saved to" : unlinked}>
      {folder ? (
        <>
          <div className="mono co-path">
            {folder.url && ready ? (
              <a href={folder.url} target="_blank" rel="noopener noreferrer">
                {"Clients › " + folder.name}
              </a>
            ) : (
              "Clients › " + folder.name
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
      <div className="list">
        <ListRow title="Statements" subtitle={statements + (statements === 1 ? " file" : " files")} />
        <ListRow title="Corporate secretarial" subtitle={corporateSecretarial + (corporateSecretarial === 1 ? " file" : " files")} />
        <ListRow title="Signed documents" subtitle={signed + (signed === 1 ? " file" : " files")} />
      </div>
    </Card>
  );
}
