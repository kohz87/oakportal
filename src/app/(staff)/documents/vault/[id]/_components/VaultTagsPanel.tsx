import { tagTone } from "../../_lib/tag-tone";
import type { VaultTagView } from "@/server/vault/load-vault-tags";
import { VaultTagChip } from "./VaultTagChip";
import { VaultTagForm } from "./VaultTagForm";

export interface VaultTagsPanelProps {
  documentId: string;
  tags: VaultTagView[];
}

// Tags on the document and the form to add one.
export function VaultTagsPanel({ documentId, tags }: VaultTagsPanelProps) {
  return (
    <div className="stack vault-panel">
      {tags.length === 0 ? <p className="mut">No tags yet.</p> : null}
      <div className="acts">
        {tags.map((tag) => (
          <VaultTagChip key={tag.tagId} documentId={documentId} tagId={tag.tagId} name={tag.name} tone={tagTone(tag.color)} />
        ))}
      </div>
      <VaultTagForm documentId={documentId} />
    </div>
  );
}
