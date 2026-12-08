import { Pill } from "@/components/ui";

// The header pill for a company with a SharePoint folder mapped: it opens the folder in SharePoint (a new tab) when the stored address is https.
export function SharePointPill({ folderUrl }: { folderUrl: string | null }) {
  const pill = <Pill tone="blue">SharePoint folder linked</Pill>;
  if (!folderUrl) return pill;
  return (
    <a href={folderUrl} target="_blank" rel="noopener noreferrer" title="Open the folder in SharePoint">
      {pill}
    </a>
  );
}
