"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { deleteManualRateAction } from "../actions/delete-manual-rate-action";
import { updateManualRateAction } from "../actions/update-manual-rate-action";
import { ManualRateForm } from "./ManualRateForm";

// The currency cell of a rate row. For a manual rate the name opens the edit dialog (Delete sits inside it); MAS rows
// show plain text, so the table keeps the mockup's columns without an action column.
export function RateRowActions({ rate }: { rate: ExchangeRateDto }) {
  const [editing, setEditing] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteManualRateAction, null);
  return (
    <>
      <button type="button" className="cell-link" aria-haspopup="dialog" aria-label={rate.sourceCurrency + " to SGD, edit rate"} onClick={() => setEditing(true)}>
        <b>{rate.sourceCurrency}</b> to SGD
      </button>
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
