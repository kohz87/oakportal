"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Dialog, MoreMenu, PopDivider, SearchBox } from "@/components/ui";
import { VaultBinButton } from "./VaultBinButton";
import { VaultDetailsForm, type VaultDetailsFormProps } from "./VaultDetailsForm";
import { VaultFacts, type VaultFactsProps } from "./VaultFacts";
import { VaultLinkForm } from "./VaultLinkForm";

export interface VaultMoreMenuProps {
  documentId: string;
  term: string;
  showText: boolean;
  others: { id: string; fileName: string }[];
  details: VaultDetailsFormProps;
  facts: VaultFactsProps;
}

type Open = "link" | "details" | null;

// The "…" menu in the document header. It holds what the mockup's viewer and tabs do not show: find in the document,
// the page text, linking another document, the file details and facts, and moving the document to the bin.
export function VaultMoreMenu({ documentId, term, showText, others, details, facts }: VaultMoreMenuProps) {
  const [open, setOpen] = useState<Open>(null);
  const close = useCallback(() => setOpen(null), []);
  const base = "/documents/vault/" + documentId;
  const textHref = showText ? base : base + "?text=1" + (term ? "&q=" + encodeURIComponent(term) : "");
  return (
    <>
      <MoreMenu label="More actions">
        {(closeMenu) => (
          <>
            <form method="get" action={base} className="vault-find">
              <SearchBox type="search" name="q" placeholder="Find in this document" defaultValue={term} autoComplete="off" />
            </form>
            <Link href={textHref} scroll={false} onClick={closeMenu}>
              {showText ? "Hide page text" : "Page text"}
            </Link>
            <button type="button" onClick={() => { closeMenu(); setOpen("link"); }}>Link document</button>
            <button type="button" onClick={() => { closeMenu(); setOpen("details"); }}>File details</button>
            <PopDivider />
            <VaultBinButton documentId={documentId} deleted={false} inMenu onDone={closeMenu} />
          </>
        )}
      </MoreMenu>
      <Dialog open={open === "link"} onClose={close} label="Link a document">
        <h2>Link a document</h2>
        <VaultLinkForm documentId={documentId} others={others} />
      </Dialog>
      <Dialog open={open === "details"} onClose={close} label="File details">
        <h2>File details</h2>
        <VaultFacts {...facts} />
        <VaultDetailsForm {...details} />
      </Dialog>
    </>
  );
}
