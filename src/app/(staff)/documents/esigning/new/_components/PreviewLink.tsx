"use client";

import { Icon } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";

export interface PreviewLinkProps {
  href: string;
  name: string;
}

// An icon link that opens a document's PDF in a new tab, so the wizard stays where it is. The name is in the label for screen readers.
export function PreviewLink({ href, name }: PreviewLinkProps) {
  return (
    <a className={buttonClasses({ size: "sm" })} href={href} target="_blank" rel="noopener noreferrer" aria-label={"Preview " + name + " in a new tab"} title="Preview">
      <Icon name="eye" size={16} />
    </a>
  );
}
