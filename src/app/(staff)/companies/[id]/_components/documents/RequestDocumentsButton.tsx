"use client";

import { useCallback, useState } from "react";
import { Button, Drawer } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import { RequestDocumentsForm } from "./RequestDocumentsForm";

export interface RequestDocumentsButtonProps {
  companyId: string;
  contacts: RequestContact[];
}

// Opens the request form in a drawer, as the mockup does.
export function RequestDocumentsButton({ companyId, contacts }: RequestDocumentsButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="primary" icon="link" onClick={() => setOpen(true)}>
        Request from client
      </Button>
      <Drawer open={open} onClose={close} label="Request documents">
        <RequestDocumentsForm companyId={companyId} contacts={contacts} onDone={close} />
      </Drawer>
    </>
  );
}
