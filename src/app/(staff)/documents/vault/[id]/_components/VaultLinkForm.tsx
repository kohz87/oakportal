"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, SelectInput } from "@/components/ui";
import { DocumentLinkType } from "@/generated/prisma/enums";
import { linkVaultDocumentAction } from "../../actions/link-vault-document-action";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { IDLE_VAULT_STATE, type VaultActionState } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultLinkFormProps {
  documentId: string;
  others: { id: string; fileName: string }[];
}

// Links this document to another vault document, with the kind of link. It sits in the dialog opened from the header "…".
export function VaultLinkForm({ documentId, others }: VaultLinkFormProps) {
  const { state, blocked, formProps } = useKeptForm<VaultActionState>(linkVaultDocumentAction, IDLE_VAULT_STATE);
  return (
    <form {...formProps} className="stack vault-form-tight">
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
      <Button type="submit" icon="link" disabled={blocked || others.length === 0}>
        Link document
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
