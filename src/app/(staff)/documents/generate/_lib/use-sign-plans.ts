"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SetupSigners } from "@/server/generation/signing/read-setup-signers";
import { readSetupSignersAction } from "../actions/read-setup-signers-action";
import type { SetupDocuments } from "./use-setup-documents";
import { withWordTicks } from "./with-word-ticks";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection and try again.";

/** Who signs one company's documents, with the emails as they are in the boxes. word: its documents of a Word file, whose places to sign are not known here: withWordTicks adds what the person said of them. */
export type SignPlan = SetupSigners & { word: string[] };

export interface SignPlansOptions {
  /** True while the step is on the screen. */
  open: boolean;
  companyIds: readonly string[];
  documents: SetupDocuments;
  templateName: (id: string) => string;
}

// Who signs each company's documents, read once for each text of them. The emails typed here stay in the memory of this page: they are not saved with the draft or the tab.
export function useSignPlans({ open, companyIds, documents, templateName }: SignPlansOptions) {
  const [plans, setPlans] = useState<Record<string, SignPlan>>({});
  const [failed, setFailed] = useState<{ companyId: string; error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [typed, setTyped] = useState<Record<string, Record<string, string>>>({});
  // The templates of a Word file the person said nobody has to sign: for every company, as it is the same text.
  const [onlyToRead, setOnlyToRead] = useState<string[]>([]);
  const read = useRef<Record<string, string>>({});
  const nameOf = useRef(templateName);
  useEffect(() => {
    nameOf.current = templateName;
  });
  const { opened } = documents;
  const ids = companyIds.join("|");
  useEffect(() => {
    if (!open) return;
    let gone = false;
    void (async () => {
      setFailed(null);
      for (const companyId of ids.split("|")) {
        const known = opened()[companyId]?.documents ?? [];
        const input = known.map((one) => ({ id: one.templateId, name: nameOf.current(one.templateId), title: one.title, version: one.version, shown: one.word ? null : JSON.stringify(one.live), word: one.seal, ids: one.ids }));
        const stamp = JSON.stringify(input);
        if (read.current[companyId] === stamp) continue;
        delete read.current[companyId];
        setPlans((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== companyId)));
        const result = await readSetupSignersAction({ companyId, documents: input }).catch(() => null);
        if (gone) return;
        if (!result?.ok) return setFailed({ companyId, error: result?.error ?? LOST_CONTACT });
        read.current[companyId] = stamp;
        const { signers, documents: listed, problems, seal } = result;
        setPlans((all) => ({ ...all, [companyId]: { signers, documents: listed, problems, seal, word: known.flatMap((one) => (one.word ? [one.templateId] : [])) } }));
      }
    })();
    return () => {
      gone = true;
    };
  }, [open, ids, opened, attempt]);

  const planOf = (companyId: string): SignPlan | null => {
    const plan = plans[companyId];
    return plan ? { ...withWordTicks(plan, onlyToRead), signers: plan.signers.map((signer) => ({ ...signer, email: typed[companyId]?.[signer.key] ?? signer.email })) } : null;
  };
  const setEmail = useCallback((companyId: string, key: string, email: string) => setTyped((all) => ({ ...all, [companyId]: { ...all[companyId], [key]: email } })), []);
  const setToRead = useCallback((templateId: string, on: boolean) => setOnlyToRead((all) => [...all.filter((id) => id !== templateId), ...(on ? [templateId] : [])]), []);
  return { planOf, setEmail, onlyToRead, setToRead, failed, retry: () => setAttempt((now) => now + 1) };
}
