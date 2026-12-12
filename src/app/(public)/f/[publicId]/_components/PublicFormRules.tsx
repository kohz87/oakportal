"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { applyFieldRules } from "@/server/forms/public/apply-field-rules";
import type { RuleField } from "@/server/forms/rules/prune-hidden-answers";

export interface PublicFormRulesProps {
  fields: RuleField[];
  keptKeys: string[];
  children: ReactNode;
}

// Wraps the public form so its show or hide rules run as the person answers. Everything is rendered when there is no script,
// and the server still drops hidden answers, so this only changes what the person sees and can fill in.
export function PublicFormRules({ fields, keptKeys, children }: PublicFormRulesProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const run = () => applyFieldRules(root, fields, keptKeys);
    run();
    root.addEventListener("input", run);
    root.addEventListener("change", run);
    return () => {
      root.removeEventListener("input", run);
      root.removeEventListener("change", run);
    };
  }, [fields, keptKeys]);
  return (
    <div ref={ref} className="pub-form">
      {children}
    </div>
  );
}
