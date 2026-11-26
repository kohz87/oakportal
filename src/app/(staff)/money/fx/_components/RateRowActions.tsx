"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { deleteManualRateAction } from "../actions/delete-manual-rate-action";
import { updateManualRateAction } from "../actions/update-manual-rate-action";
import { ManualRateForm } from "./ManualRateForm";

// Edit and delete for one manual rate. MAS rows never get these buttons.
export function RateRowActions({ rate }: { rate: ExchangeRateDto }) {
  const [editing, setEditing] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteManualRateAction, null);
  return (
    <div className="tools">
      <Button size="sm" icon="pen" onClick={() => setEditing(true)}>
        Edit
      </Button>
      <form action={deleteAction}>
        <input type="hidden" name="rateId" value={rate.id} />
        <Button size="sm" type="submit" disabled={deleting}>
          Delete
        </Button>
      </form>
      <FormError state={deleteState} />
      <Dialog open={editing} onClose={() => setEditing(false)} label="Edit manual rate">
        <h2>Edit {rate.sourceCurrency} manual rate</h2>
        <ManualRateForm action={updateManualRateAction} rate={rate} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </Dialog>
    </div>
  );
}
