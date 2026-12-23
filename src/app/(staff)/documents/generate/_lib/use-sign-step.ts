"use client";

import { useState } from "react";
import { SIGNING_DEFAULTS } from "./signing-choices";
import { sendSummary } from "./send-summary";
import type { CreateBatch } from "./use-create-batch";
import { useSendBatch, type SendRow } from "./use-send-batch";
import type { SetupDocuments } from "./use-setup-documents";
import { useSignPlans } from "./use-sign-plans";
import type { WizardState } from "./wizard-types";

export interface SignStepOptions {
  state: WizardState;
  latest: () => WizardState;
  documents: SetupDocuments;
  batch: CreateBatch;
  templateName: (id: string) => string;
  /** Email is not set up here. */
  mailOff: boolean;
}

// Everything step 3 knows and does: who signs, what was chosen, what Send would do, and sending it.
export function useSignStep({ state, latest, documents, batch, templateName, mailOff }: SignStepOptions) {
  const plans = useSignPlans({ open: state.step === 3 && !batch.rows, companyIds: state.companyIds, documents, templateName });
  const sending = useSendBatch(batch);
  // The companies whose envelope the person wants to finish in e-signing.
  const [held, setHeld] = useState<string[]>([]);
  const summary = sendSummary(state.companyIds, plans.planOf, { mailOff, held });
  const choices = state.signing ?? SIGNING_DEFAULTS;

  const hold = (companyId: string, on: boolean) => setHeld((all) => [...all.filter((id) => id !== companyId), ...(on ? [companyId] : [])]);

  // go: false leaves every envelope in e-signing, unsent. Those this page could not settle, and those held back, always stay there.
  const start = (go: boolean): Promise<SendRow[] | null> => {
    const { sendKey } = latest();
    if (!sendKey || summary.loading) return Promise.resolve(null);
    return sending.run(
      state.companyIds.map((companyId) => ({
        companyId,
        signers: plans.planOf(companyId)!.signers.map(({ key, email }) => ({ key, email: email.trim() })),
        ...choices,
        onlyToRead: plans.onlyToRead,
        send: go && summary.sends.includes(companyId),
      })),
      sendKey,
    );
  };
  return { plans, summary, choices, held, hold, start, rows: sending.rows, busy: sending.busy, again: sending.again };
}
