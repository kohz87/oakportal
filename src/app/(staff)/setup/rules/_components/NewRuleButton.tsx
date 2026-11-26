"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { PresetSummary } from "../_lib/rule-authority";
import { NewRuleForm } from "./NewRuleForm";

// Opens the New rule dialog. The form mounts on each open, so it starts clean every time.
export function NewRuleButton({ presets, draftCodes }: { presets: PresetSummary[]; draftCodes: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>Add deadline rule</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add deadline rule">
        <h2>Add deadline rule</h2>
        <NewRuleForm presets={presets} draftCodes={draftCodes} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
