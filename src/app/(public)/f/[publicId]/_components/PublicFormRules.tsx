"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { RuleSection } from "@/server/forms/public/apply-entry-rules";
import { runPageRules } from "@/server/forms/public/run-page-rules";
import type { RuleField } from "@/server/forms/rules/prune-hidden-answers";

export interface PublicFormRulesProps {
  fields: RuleField[];
  keptKeys: string[];
  /** Answers a rule reads that have no box on this page: saved answers of other pages, and a hidden question's default (plain values only). */
  known?: Record<string, unknown>;
  /** The info blocks on this page that stop progress: while one of them shows, Continue and Submit are taken away. */
  stopKeys?: string[];
  /** The repeating sections: their questions are judged entry by entry. */
  sections?: RuleSection[];
  /** The dropdowns whose choices come from a section's entries. */
  dropdowns?: { key: string; validation: unknown }[];
  children: ReactNode;
}

// Wraps the public form so its show or hide rules run as the person answers. Everything is rendered when there is no script,
// and the server still drops hidden answers, so this only changes what the person sees and can fill in.
export function PublicFormRules({ fields, keptKeys, known, stopKeys, sections = [], dropdowns = [], children }: PublicFormRulesProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const form = root.closest("form");
    const run = () => {
      const hidden = runPageRules(
        { querySelectorAll: (selector) => root.querySelectorAll(selector), querySelector: (selector) => root.querySelector(selector), createOption: (value, label) => new Option(label, value) },
        { fields, keptKeys, known, sections, dropdowns },
      );
      form?.toggleAttribute("data-stopped", (stopKeys ?? []).some((key) => !hidden.has(key)));
    };
    run();
    root.addEventListener("input", run);
    root.addEventListener("change", run);
    return () => {
      root.removeEventListener("input", run);
      root.removeEventListener("change", run);
    };
  }, [fields, keptKeys, known, stopKeys, sections, dropdowns]);
  return (
    <div ref={ref} className="pub-cells">
      {children}
    </div>
  );
}
