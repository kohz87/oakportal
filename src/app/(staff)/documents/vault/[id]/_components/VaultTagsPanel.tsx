import { Pill } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { tagTone } from "../../_lib/tag-tone";
import type { VaultTagView } from "@/server/vault/load-vault-tags";
import { VaultTagChip } from "./VaultTagChip";
import { VaultTagForm } from "./VaultTagForm";

export interface VaultTagsPanelProps {
  documentId: string;
  category: string | null;
  tags: VaultTagView[];
}

// The category and tags of the document as one row of chips, ending with the Add tag chip.
export function VaultTagsPanel({ documentId, category, tags }: VaultTagsPanelProps) {
  return (
    <div className="stack vault-panel">
      <div className="chips">
        {category ? <Pill tone="blue">{humanizeEnum(category)}</Pill> : null}
        {tags.map((tag) => (
          <VaultTagChip key={tag.tagId} documentId={documentId} tagId={tag.tagId} name={tag.name} tone={tagTone(tag.color)} />
        ))}
        <VaultTagForm documentId={documentId} />
      </div>
    </div>
  );
}
