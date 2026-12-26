"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clearWizardSessions } from "../_lib/clear-wizard-sessions";
import { MADE_NOTHING_HREF } from "../_lib/made-nothing-href";
import { readDraftCopy } from "../_lib/read-draft-copy";
import { wasReloaded } from "../_lib/was-reloaded";
import { wizardInstance } from "../_lib/wizard-instance";
import { GenerateWizard, type GenerateWizardProps } from "./GenerateWizard";

export interface OpenedGeneratePageProps extends Omit<GenerateWizardProps, "onDraft" | "kept"> {
  /** Another one each time the server reads the page. */
  asked: string;
  /** The draft the address names. */
  draft: string | null;
  /** The address names a draft that is not there any more: where its documents are. */
  goneHref?: string;
}

// The wizard for the address of the page: one goes on while the address names its own draft, and "Generate documents" always starts an empty one. What this tab kept because it could not be saved
// (keep-draft-copy.ts) comes back once: over the draft it was written in, or, when that moved on or went meanwhile, beside a line that asks what goes on. A batch that has no draft yet comes back after a reload only.
export function OpenedGeneratePage({ asked, draft, goneHref, ...props }: OpenedGeneratePageProps) {
  const router = useRouter();
  const [own, setOwn] = useState<string | null>(props.resume?.id ?? null);
  const [shown, setShown] = useState({ n: 0, asked, draft });
  const now = wizardInstance(shown, { asked, draft }, own);
  if (now !== shown) {
    setShown(now);
    if (now.n !== shown.n) setOwn(props.resume?.id ?? null);
  }
  const [kept, setKept] = useState<({ n: number } & NonNullable<GenerateWizardProps["kept"]>) | null>(null);
  const read = useRef(-1);
  useEffect(() => {
    if (read.current === now.n) return;
    const isFirst = read.current === -1;
    read.current = now.n;
    const copy = draft !== null || (isFirst && wasReloaded()) ? readDraftCopy(props.userId ?? null, draft) : null;
    clearWizardSessions();
    if (!copy) return goneHref ? router.replace(goneHref) : undefined;
    const clash = draft === null || props.resume?.savedAt === copy.seenAt ? null : props.resume ? { kind: "changed" as const, madeHref: null } : { kind: "gone" as const, madeHref: goneHref === MADE_NOTHING_HREF ? null : (goneHref ?? null) };
    setKept({ n: now.n, state: copy.state, clash });
    // Once for each wizard, when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now.n]);
  const back = kept?.n === now.n ? kept : undefined;
  return <GenerateWizard key={now.n + (back ? " kept" : "")} {...props} kept={back} onDraft={(id) => id !== null && setOwn(id)} />;
}
