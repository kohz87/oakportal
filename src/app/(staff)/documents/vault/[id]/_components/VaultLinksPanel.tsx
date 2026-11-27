import Link from "next/link";
import { ListRow } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { VaultLinkView } from "@/server/vault/load-vault-links";
import { VaultLinkForm } from "./VaultLinkForm";
import { VaultUnlinkButton } from "./VaultUnlinkButton";

export interface VaultLinksPanelProps {
  documentId: string;
  links: VaultLinkView[];
  companyId: string | null;
  companyName: string | null;
  contacts: { contactId: string; fullName: string }[];
  others: { id: string; fileName: string }[];
}

// The records the document belongs to (company and contacts), the documents linked to it, and the form to link another.
export function VaultLinksPanel({ documentId, links, others, companyId, companyName, contacts }: VaultLinksPanelProps) {
  return (
    <div className="stack vault-panel">
      <div className="list">
        {companyId && companyName ? <ListRow title={companyName} subtitle="Company" href={"/companies/" + companyId} /> : null}
        {contacts.map((contact) => (
          <ListRow key={contact.contactId} title={contact.fullName} subtitle="Contact" href={"/contacts/" + contact.contactId} />
        ))}
      </div>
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
