"use client";

import { useRef, useState } from "react";
import type { DocumentAt } from "./document-at";
import type { DocumentView } from "./document-view";
import type { OpenedDocument } from "./setup-types";
import { SIGNING_DEFAULTS } from "./signing-choices";
import { sendSummary } from "./send-summary";
import type { CreateBatch } from "./use-create-batch";
import { useSendBatch, type SendRow } from "./use-send-batch";
import type { SetupDocuments } from "./use-setup-documents";
import { useSignPlans } from "./use-sign-plans";
import type { WizardState } from "./wizard-types";

/** A document that goes though it was not on the screen as it is now. */
export type UnopenedDocument = DocumentAt & { one: OpenedDocument; view: DocumentView["view"] };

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

  // The documents to ask about before they go, while that is asked; and those that were allowed.
  const [ask, setAsk] = useState<UnopenedDocument[] | null>(null);
  const allowed = useRef<OpenedDocument[]>([]);
  const unopenedOf = (companyId: string): UnopenedDocument[] =>
    (documents.opened()[companyId]?.documents ?? []).flatMap((one) => {
      const at = { companyId, templateId: one.templateId };
      const { view } = documents.viewOf(at);
      return view === "seen" ? [] : [{ ...at, one, view }];
    });

  const hold = (companyId: string, on: boolean) => setHeld((all) => [...all.filter((id) => id !== companyId), ...(on ? [companyId] : [])]);

  // go: false leaves every envelope in e-signing, unsent. Those this page could not settle, and those held back, always stay there.
  // sure: the person said that documents they did not open may go. Without it they are asked, once for each of them as it is.
  const start = (go: boolean, sure = false): Promise<SendRow[] | null> => {
    const { sendKey } = latest();
    if (!sendKey || summary.loading) return Promise.resolve(null);
    const unopened = go ? summary.sends.flatMap(unopenedOf).filter(({ one }) => !allowed.current.includes(one)) : [];
    if (sure) allowed.current = [...allowed.current, ...unopened.map(({ one }) => one)];
    else if (unopened.length > 0) {
      setAsk(unopened);
      return Promise.resolve(null);
    }
    setAsk(null);
    return sending.run(
      state.companyIds.map((companyId) => {
        const { signers, documents: listed, seal } = plans.planOf(companyId)!;
        return { companyId, signers, documents: listed, seal, ...choices, onlyToRead: plans.onlyToRead, send: go && summary.sends.includes(companyId) };
      }),
      sendKey,
    );
  };
  return { plans, summary, choices, held, hold, start, ask, stopAsking: () => setAsk(null), ...sending };
}
