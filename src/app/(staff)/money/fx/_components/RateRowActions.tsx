"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { deleteManualRateAction } from "../actions/delete-manual-rate-action";
import { updateManualRateAction } from "../actions/update-manual-rate-action";
import { ManualRateForm } from "./ManualRateForm";

// One Edit (pen) button for a manual rate; Delete sits inside the edit dialog. MAS rows never get these.
export function RateRowActions({ rate }: { rate: ExchangeRateDto }) {
  const [editing, setEditing] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteManualRateAction, null);
  return (
    <>
      <Button size="sm" icon="pen" aria-label={"Edit " + rate.sourceCurrency + " rate"} onClick={() => setEditing(true)}>
        <span className="lbl">Edit</span>
      </Button>
      <Dialog open={editing} onClose={() => setEditing(false)} label="Edit manual rate">
        <h2>Edit {rate.sourceCurrency} manual rate</h2>
        <ManualRateForm action={updateManualRateAction} rate={rate} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
        <form action={deleteAction} className="acts">
          <input type="hidden" name="rateId" value={rate.id} />
          <Button size="sm" type="submit" variant="danger" disabled={deleting}>Delete this rate</Button>
          <FormError state={deleteState} />
        </form>
      </Dialog>
    </>
  );
}
