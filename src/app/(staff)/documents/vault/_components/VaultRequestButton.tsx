"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Drawer, Field, SelectInput, type SelectOption } from "@/components/ui";

export interface VaultRequestButtonProps {
  companies: SelectOption[];
  /** The button label; the intake inbox calls it "Send a data request". */
  label?: string;
}

// "Request from client": picks the company, then opens its Documents tab where the request form lives.
export function VaultRequestButton({ companies, label = "Request from client" }: VaultRequestButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const options: SelectOption[] = [{ value: "", label: "Choose a client" }, ...companies];
  const go = () => {
    if (companyId) router.push("/companies/" + companyId + "?tab=documents");
  };
  return (
    <>
      <Button icon="link" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Drawer open={open} onClose={() => setOpen(false)} label="Request documents from a client">
        <div className="co-form">
          <h2>Request from client</h2>
          <p className="foot-note">Pick the client. You will set what you need and who gets the link on their Documents tab.</p>
          <Field label="Client">
            <SelectInput value={companyId} onChange={(event) => setCompanyId(event.target.value)} options={options} />
          </Field>
          <div className="co-actions">
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" icon="send" disabled={!companyId} onClick={go}>
              Continue
            </Button>
          </div>
        </div>
      </Drawer>
    </>
  );
}
