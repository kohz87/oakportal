"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";
import { BILLING_FREQUENCY_LABELS, TIMING_LABELS } from "@/server/billing/billing-constants";
import { parseAmountCents } from "@/server/billing/parse-amount-cents";
import { FeeTemplateForm } from "./FeeTemplateForm";

export interface FeeTemplateDialogProps {
  variantId: string;
  variantName: string;
  templates: FeeTemplateRow[];
}

// The variant's default fees: a list to change, and a form to add or change one. Opens from the variant row.
export function FeeTemplateDialog({ variantId, variantName, templates }: FeeTemplateDialogProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FeeTemplateRow | "new" | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    setEditing(null);
  }, []);
  const done = useCallback(() => setEditing(null), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Default fees</Button>
      <Dialog open={open} onClose={close} label={"Default fees for " + variantName}>
        <h2>Default fees for {variantName}</h2>
        <p className="foot-note">Copied onto each new service of this variant. Changing a default later does not change fees already on a client.</p>
        <div className="list">
          {templates.length === 0 ? <p className="mut">No default fees yet.</p> : null}
          {templates.map((template) => (
            <div className="li" key={template.id}>
              <span className="a">
                <b>{template.description}</b>
                <span>
                  {template.defaultAmount ? formatMoneyCents(Number(parseAmountCents(template.defaultAmount)), template.currency) : "Set per engagement"}
                  {" · "}{BILLING_FREQUENCY_LABELS[template.billingFrequency as keyof typeof BILLING_FREQUENCY_LABELS] ?? template.billingFrequency}
                  {" · "}{TIMING_LABELS[template.billingTiming as keyof typeof TIMING_LABELS] ?? template.billingTiming}
                </span>
              </span>
              <Button size="sm" onClick={() => setEditing(template)}>Change</Button>
            </div>
          ))}
        </div>
        {editing ? (
          <FeeTemplateForm key={editing === "new" ? "new" : editing.id} variantId={variantId} template={editing === "new" ? undefined : editing} onDone={done} />
        ) : (
          <div className="acts">
            <Button variant="primary" onClick={() => setEditing("new")}>Add default fee</Button>
          </div>
        )}
      </Dialog>
    </>
  );
}
