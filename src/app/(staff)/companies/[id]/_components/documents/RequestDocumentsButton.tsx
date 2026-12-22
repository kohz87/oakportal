"use client";

import { useCallback, useState } from "react";
import { Button, Drawer, DrawerHead } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import { RequestDocumentsForm } from "./RequestDocumentsForm";

export interface RequestDocumentsButtonProps {
  companyId: string;
  contacts: RequestContact[];
  label?: string;
  icon?: "link" | "plus";
}

// Opens the request form in a drawer, as the mockup does.
export function RequestDocumentsButton({ companyId, contacts, label = "Request documents", icon = "link" }: RequestDocumentsButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon={icon} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Drawer open={open} onClose={close} label="Request documents">
        <DrawerHead title="Request documents" />
        <RequestDocumentsForm companyId={companyId} contacts={contacts} onDone={close} />
      </Drawer>
    </>
  );
}
