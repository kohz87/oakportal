"use client";

import { MoreMenu } from "@/components/ui";
import { VaultBinButton } from "./VaultBinButton";

// The "…" menu in the document header: move to the bin.
export function VaultMoreMenu({ documentId }: { documentId: string }) {
  return (
    <MoreMenu label="More actions">{() => <VaultBinButton documentId={documentId} deleted={false} />}</MoreMenu>
  );
}
