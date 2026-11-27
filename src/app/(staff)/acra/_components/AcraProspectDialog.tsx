"use client";

import { useRouter } from "next/navigation";
import { Button, Dialog } from "@/components/ui";
import { AddAsProspectButton, type AddAsProspectButtonProps } from "./AddAsProspectButton";

export interface AcraProspectDialogProps extends AddAsProspectButtonProps {
  /** The ACRA list as it was before the row was opened. */
  closeHref: string;
  /** Short facts about the entity (type, status, incorporated), shown under its name. */
  facts: string;
}

// A row of an ACRA entity that is not a client yet opens this dialog (/acra?add=<UEN>): it names the entity and offers
// "Add as prospect", which creates the company and opens it.
export function AcraProspectDialog({ closeHref, facts, ...entity }: AcraProspectDialogProps) {
  const router = useRouter();
  const close = () => router.replace(closeHref, { scroll: false });
  return (
    <Dialog open onClose={close} label={"Add " + entity.name + " as a prospect"}>
      <h2>{entity.name}</h2>
      <p className="foot-note">
        UEN {entity.uen} · {facts}
      </p>
      <p>This entity is not a client yet. Add it as a prospect to start its company record.</p>
      <div className="acts">
        <Button onClick={close}>Cancel</Button>
        <AddAsProspectButton {...entity} />
      </div>
    </Dialog>
  );
}
