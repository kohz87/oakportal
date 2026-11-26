import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui";

export interface PreviewBannerProps {
  backHref: string;
  /** Extra controls, for example a switch between signers. */
  children?: ReactNode;
}

// Tells staff they are looking at a read-only copy of a client page: nothing is sent, recorded or marked as opened.
export function PreviewBanner({ backHref, children }: PreviewBannerProps) {
  return (
    <div className="tools" role="note">
      <span className="foot-note">Preview as client. Nothing is sent, recorded or marked as opened, and the controls on the page are switched off.</span>
      {children}
      <ButtonLink href={backHref} size="sm">
        Back
      </ButtonLink>
    </div>
  );
}
