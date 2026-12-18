"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { archiveSsicAction } from "../actions/archive-ssic-action";
import { restoreSsicAction } from "../actions/restore-ssic-action";

export interface SsicArchiveButtonProps {
  ssicId: string;
  code: string;
  archived: boolean;
}

// Archives a code (or restores an archived one). A failure shows beside the button.
export function SsicArchiveButton({ ssicId, code, archived }: SsicArchiveButtonProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = () => {
    setError(null);
    start(async () => {
      const result = archived ? await restoreSsicAction(ssicId) : await archiveSsicAction(ssicId);
      if (!result.ok) setError(result.error);
    });
  };
  const verb = archived ? "Restore" : "Archive";
  return (
    <>
      <Button size="sm" variant="ghost" disabled={pending} onClick={run} aria-label={verb + " " + code}>
        {verb}
      </Button>
      {error ? <span className="form-error" role="alert">{error}</span> : null}
    </>
  );
}
