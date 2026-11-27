"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { AgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { NewAgreementForm } from "./NewAgreementForm";

export function NewAgreementButton({ companyId, options }: { companyId: string; options: AgreementFormOptions }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        New agreement
      </Button>
      <Dialog open={open} onClose={close} label="New service agreement">
        <h2>New service agreement</h2>
        <NewAgreementForm companyId={companyId} options={options} onCancel={close} />
      </Dialog>
    </>
  );
}
