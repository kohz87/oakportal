"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";

// The "…" in the envelope header: the signer's view of the envelope.
export function EnvelopeMoreMenu({ previewHref }: { previewHref: string | null }) {
  if (!previewHref) return null;
  return (
    <MoreMenu label="More actions">
      {(close) => (
        <Link href={previewHref} onClick={close}>
          Preview as the signer
        </Link>
      )}
    </MoreMenu>
  );
}
