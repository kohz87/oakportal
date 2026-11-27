"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { useCopyText } from "@/app/(staff)/_shared/use-copy-text";
import { copyRequestLinkAction } from "../../actions/copy-request-link-action";

export interface CopyLinkButtonProps {
  requestId: string;
}

// Fetches the request link and copies it. If the browser will not copy, the link is shown selected so it can be copied by hand.
export function CopyLinkButton({ requestId }: CopyLinkButtonProps) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const copy = useCopyText();

  function run() {
    start(async () => {
      setManual(null);
      const result = await copyRequestLinkAction(requestId);
      if (!result.ok) {
        setNote(result.error);
        return;
      }
      const ok = await copy(result.link, "Link copied");
      setNote(ok ? "Link copied" : null);
      setManual(ok ? null : result.link);
    });
  }

  return (
    <>
      <Button size="sm" icon="copy" disabled={pending} onClick={run}>
        Copy link
      </Button>
      {note ? <span className="mut" role="status">{note}</span> : null}
      {manual ? <ManualCopyField text={manual} label="Request link" /> : null}
    </>
  );
}
