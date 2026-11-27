"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { PresetSummary } from "../_lib/rule-authority";
import { NewRuleForm } from "./NewRuleForm";

export interface NewRuleButtonProps {
  presets: PresetSummary[];
  draftCodes: string[];
  /** The button's words; "Add IRAS rule" and "Add ACRA rule" pass only that authority's presets. */
  label?: string;
  primary?: boolean;
}

// Opens the New rule dialog. The form mounts on each open, so it starts clean every time.
export function NewRuleButton({ presets, draftCodes, label = "Add deadline rule", primary = true }: NewRuleButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={primary ? "primary" : "default"} icon={primary ? "plus" : undefined} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label={label}>
        <h2>{label}</h2>
        <NewRuleForm presets={presets} draftCodes={draftCodes} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
