import Link from "next/link";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { VaultLinkView } from "@/server/vault/load-vault-links";
import { VaultLinkForm } from "./VaultLinkForm";
import { VaultUnlinkButton } from "./VaultUnlinkButton";

export interface VaultLinksPanelProps {
  documentId: string;
  links: VaultLinkView[];
  others: { id: string; fileName: string }[];
}

// Documents linked to this one, and the form to link another.
export function VaultLinksPanel({ documentId, links, others }: VaultLinksPanelProps) {
  return (
    <div className="stack vault-panel">
      {links.length === 0 ? <p className="mut">Not linked to any other document yet.</p> : null}
      <div className="list">
        {links.map((link) => (
          <div key={link.linkId} className="li">
            <span className="a">
              <Link href={"/documents/vault/" + link.otherDocumentId}>{link.otherFileName}</Link>
              <span>
                {humanizeEnum(link.linkType)} · {link.direction === "to" ? "This document is the source" : "Links to this document"}
              </span>
            </span>
            <VaultUnlinkButton documentId={documentId} linkId={link.linkId} />
          </div>
        ))}
      </div>
      <VaultLinkForm documentId={documentId} others={others} />
    </div>
  );
}
