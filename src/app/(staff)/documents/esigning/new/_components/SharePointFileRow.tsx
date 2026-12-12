"use client";

import { ListRow } from "@/components/ui";
import { PreviewLink } from "./PreviewLink";

export interface SharePointFileRowProps {
  name: string;
  subtitle: string;
  checked: boolean;
  disabled: boolean;
  previewHref: string;
  onToggle: () => void;
}

// One PDF in SharePoint: its name, where it is, a preview icon and the Pick tick box. Used by the folder listing and the search results.
export function SharePointFileRow({ name, subtitle, checked, disabled, previewHref, onToggle }: SharePointFileRowProps) {
  return (
    <ListRow
      title={name}
      subtitle={subtitle}
      right={
        <span className="row-center">
          <PreviewLink href={previewHref} name={name} />
          <label className="row-center">
            <input type="checkbox" aria-label={"Pick " + name} checked={checked} onChange={onToggle} disabled={disabled} />
            <span>Pick</span>
          </label>
        </span>
      }
    />
  );
}
