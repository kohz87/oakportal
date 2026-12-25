"use client";

import { useContext, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/useToast";
import { closeOlderConversionAction } from "../actions/close-older-conversion-action";
import { TemplateVersionContext } from "./template-version-context";

// "It is corrected": closes the note about an older conversion for everyone, as a version of the template. The page reads itself again and draws no note then.
export function CloseOlderConversion({ templateId }: { templateId: string }) {
  const { toast } = useToast();
  const token = useContext(TemplateVersionContext);
  const [saving, setSaving] = useState(false);
  const close = async () => {
    setSaving(true);
    const result = await token
      .save((seenVersion) => closeOlderConversionAction({ templateId, seenVersion }), (done) => (done.ok ? done.version : undefined))
      .catch(() => ({ ok: false as const, error: "Oakportal could not be reached. Check your connection and try again." }));
    setSaving(false);
    toast(result.ok ? "Noted. It is in the history of the template." : result.error);
  };
  return (
    <Button disabled={saving} onClick={() => void close()}>
      It is corrected
    </Button>
  );
}
