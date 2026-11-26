"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { copyRequestLinkAction } from "../../actions/copy-request-link-action";

export interface CopyLinkButtonProps {
  requestId: string;
}

// Fetches the request link and copies it. If the browser will not copy, the link is shown so it can be copied by hand.
export function CopyLinkButton({ requestId }: CopyLinkButtonProps) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);

  function run() {
    start(async () => {
      const result = await copyRequestLinkAction(requestId);
      if (!result.ok) {
        setNote(result.error);
        return;
      }
      try {
        await navigator.clipboard.writeText(result.link);
        setNote("Link copied");
      } catch {
        setNote(result.link);
      }
    });
  }

  return (
    <>
      <Button size="sm" icon="copy" disabled={pending} onClick={run}>
        Copy link
      </Button>
      {note ? <span className="mut" role="status">{note}</span> : null}
    </>
  );
}
