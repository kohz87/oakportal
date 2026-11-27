"use client";

import { useActionState, useState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import { DocumentLinkType } from "@/generated/prisma/enums";
import { linkVaultDocumentAction } from "../../actions/link-vault-document-action";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultLinkFormProps {
  documentId: string;
  others: { id: string; fileName: string }[];
}

// Links this document to another vault document, with the kind of link.
export function VaultLinkForm({ documentId, others }: VaultLinkFormProps) {
  const [state, formAction, pending] = useActionState(linkVaultDocumentAction, IDLE_VAULT_STATE);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className="acts">
        <Button size="sm" icon="link" onClick={() => setOpen(true)}>
          Link document
        </Button>
      </div>
    );
  }
  return (
    <form action={formAction} className="stack vault-form-tight">
      <input type="hidden" name="documentId" value={documentId} />
      <Field label="Document to link">
        <SelectInput
          name="targetDocumentId"
          options={others.map((other) => ({ value: other.id, label: other.fileName }))}
          disabled={others.length === 0}
        />
      </Field>
      <Field label="Kind of link">
        <SelectInput
          name="linkType"
          defaultValue="RELATED"
          options={Object.values(DocumentLinkType).map((value) => ({ value, label: humanizeEnum(value) }))}
        />
      </Field>
      <Button type="submit" icon="link" disabled={pending || others.length === 0}>
        Link document
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
