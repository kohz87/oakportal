"use client";

import { Button, ListRow } from "@/components/ui";
import { PreviewLink } from "./PreviewLink";

export interface SharePointFileRowProps {
  name: string;
  subtitle: string;
  /** The file is already in the envelope. */
  added: boolean;
  disabled: boolean;
  previewHref: string;
  onAdd: () => void;
}

// One PDF in SharePoint: its name, where it is, a preview icon and the same Add or Added button as the vault list. Used by the folder listing and
// the search results.
export function SharePointFileRow({ name, subtitle, added, disabled, previewHref, onAdd }: SharePointFileRowProps) {
  return (
    <ListRow
      title={name}
      subtitle={subtitle}
      right={
        <span className="esg-row-acts">
          <PreviewLink href={previewHref} name={name} />
          {added ? (
            <Button size="sm" icon="check" disabled>
              Added
            </Button>
          ) : (
            <Button size="sm" icon="plus" disabled={disabled} onClick={onAdd}>
              Add
            </Button>
          )}
        </span>
      }
    />
  );
}
