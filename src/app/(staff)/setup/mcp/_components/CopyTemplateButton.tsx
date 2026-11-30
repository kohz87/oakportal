"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { useCopyText } from "@/app/(staff)/_shared/use-copy-text";

export interface CopyTemplateButtonProps {
  text: string;
  label: string;
}

// Copies one Score template as plain text. If the browser refuses, the text is shown selected so Ctrl C can finish the job.
export function CopyTemplateButton({ text, label }: CopyTemplateButtonProps) {
  const [manual, setManual] = useState(false);
  const copyText = useCopyText();
  return (
    <>
      <Button type="button" size="sm" icon="copy" onClick={async () => setManual(!(await copyText(text, label + " copied")))}>
        Copy
      </Button>
      {manual ? <ManualCopyField text={text} label={label} /> : null}
    </>
  );
}
