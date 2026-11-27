"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewAgentTokenForm, type ToolOption } from "./NewAgentTokenForm";

// Opens the Connect an agent dialog. Only switched-on tools are offered as scopes.
export function NewAgentTokenButton({ tools }: { tools: readonly ToolOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Connect an agent
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Connect an agent">
        <h2>Connect an agent</h2>
        <NewAgentTokenForm tools={tools} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
