"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { SWITCH_LABELS } from "@/lib/templates/switch/switch-labels";
import type { TemplateSwitchKind } from "@/lib/templates/switch/template-switch-types";
import { TemplateSwitchDialog } from "./TemplateSwitchDialog";

// The button that opens the switch dialog, named after what it does now.
export function TemplateSwitchButton({ templateId, kind, primary = false }: { templateId: string; kind: TemplateSwitchKind; primary?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={primary ? "primary" : undefined} onClick={() => setOpen(true)}>
        {SWITCH_LABELS[kind]}
      </Button>
      {open ? <TemplateSwitchDialog templateId={templateId} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
