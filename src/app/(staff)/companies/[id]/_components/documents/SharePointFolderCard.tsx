import { Card, DeferredControl, ListRow } from "@/components/ui";

export interface SharePointFolderCardProps {
  /** The mapped folder name, or null when none is linked. */
  folderName: string | null;
  statements: number;
  corporateSecretarial: number;
  signed: number;
}

// "SharePoint folder" (mockup): where files here are also saved, with a file count per folder. SharePoint is a
// deferred feature, so a company with no folder mapped shows the deferred control instead of a path.
export function SharePointFolderCard({ folderName, statements, corporateSecretarial, signed }: SharePointFolderCardProps) {
  return (
    <Card title="SharePoint folder" subtitle="Files here are also saved to">
      {folderName ? (
        <div className="mono co-path">{"Clients › " + folderName}</div>
      ) : (
        <DeferredControl label="Link a folder" connector="SharePoint" size="sm" />
      )}
      <div className="list">
        <ListRow title="Statements" subtitle={statements + (statements === 1 ? " file" : " files")} />
        <ListRow title="Corporate secretarial" subtitle={corporateSecretarial + (corporateSecretarial === 1 ? " file" : " files")} />
        <ListRow title="Signed documents" subtitle={signed + (signed === 1 ? " file" : " files")} />
      </div>
    </Card>
  );
}
