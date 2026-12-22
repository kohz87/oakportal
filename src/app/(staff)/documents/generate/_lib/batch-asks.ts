import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { questionsInUse } from "@/lib/templates/company-answers/questions-in-use";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { DocumentPlan } from "./section-plan";
import type { WizardCompany } from "./wizard-types";

// What one company answers for itself, and the fields its documents print.
export type CompanyAsks = { questions: CompanyQuestion[]; printed: ReadonlySet<string> };

export type BatchAsks = {
  // The shared values some document asks for, and those some document prints (one only a rule reads may stay empty).
  specs: FieldSpec[];
  printed: ReadonlySet<string>;
  // A line under a shared value that not every company needs, by key.
  hints: Record<string, string>;
  // The names of the values nobody is asked for, because their sections are off.
  notAsked: string[];
  ofCompany: (companyId: string) => CompanyAsks;
};

// Which of the batch's values are asked, given the sections of each document. Before a company is chosen everything is asked.
export function batchAsks(plan: readonly DocumentPlan[], specs: readonly FieldSpec[], questions: readonly CompanyQuestion[], companies: readonly WizardCompany[]): BatchAsks {
  if (plan.length === 0) {
    const printed = new Set([...specs, ...questions].map(({ key }) => key));
    return { specs: [...specs], printed, hints: {}, notAsked: [], ofCompany: () => ({ questions: [...questions], printed }) };
  }
  const keysOf = (kind: "asked" | "printed", companyId?: string) => new Set(plan.filter((one) => companyId === undefined || one.companyId === companyId).flatMap((one) => one[kind]));
  const asked = keysOf("asked");
  const printed = keysOf("printed");
  const hints = specs.flatMap(({ key }) => {
    if (!asked.has(key)) return [];
    if (!printed.has(key)) return [[key, "Decides a section"] as const];
    const names = companies.filter((company) => keysOf("asked", company.id).has(key)).map((company) => company.name);
    if (names.length === companies.length) return [];
    const shown = names.length > 3 ? names.slice(0, 2).join(", ") + " and " + (names.length - 2) + " more" : names.join(", ");
    return [[key, "Only for " + shown] as const];
  });
  const inUse = new Set(questionsInUse(questions, asked).map(({ key }) => key));
  return {
    specs: specs.filter(({ key }) => asked.has(key)),
    printed,
    hints: Object.fromEntries(hints),
    notAsked: [...specs.filter(({ key }) => !asked.has(key)), ...questions.filter(({ key }) => !inUse.has(key))].map(({ label }) => label),
    ofCompany: (companyId) => ({ questions: questionsInUse(questions, keysOf("asked", companyId)), printed: keysOf("printed", companyId) }),
  };
}
