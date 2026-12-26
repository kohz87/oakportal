"use client";

import { useState } from "react";
import { wizardInstance } from "../_lib/wizard-instance";
import { GenerateWizard, type GenerateWizardProps } from "./GenerateWizard";

export interface GeneratePageProps extends Omit<GenerateWizardProps, "onDraft"> {
  /** Another one each time the server reads the page. */
  asked: string;
  /** The draft the address names. */
  draft: string | null;
}

// The wizard for the address of the page: one goes on while the address names its own draft, and "Generate documents" always starts an empty one.
export function GeneratePage({ asked, draft, ...props }: GeneratePageProps) {
  const [own, setOwn] = useState<string | null>(props.resume?.id ?? null);
  const [shown, setShown] = useState({ n: 0, asked, draft });
  const now = wizardInstance(shown, { asked, draft }, own);
  if (now !== shown) {
    setShown(now);
    if (now.n !== shown.n) setOwn(props.resume?.id ?? null);
  }
  return <GenerateWizard key={now.n} {...props} onDraft={(id) => id !== null && setOwn(id)} />;
}
