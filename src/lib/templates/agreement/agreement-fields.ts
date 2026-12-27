import type { PlaceholderEntry } from "@/lib/templates/placeholder-catalogue";
import { EFFECTIVE_DATE_KEY } from "./is-signing-words";

// What Insert field offers of the service agreement a document is made for (agreement-field-values.ts gives their values). Not in the catalogue: without an agreement they are asked like any other question.
export const AGREEMENT_FIELDS: readonly (Pick<PlaceholderEntry, "key" | "label"> & { isDate?: true })[] = [
  { key: EFFECTIVE_DATE_KEY, label: "Agreement effective date", isDate: true },
  { key: "agreement.agreementDate", label: "Agreement date", isDate: true },
  { key: "agreement.term", label: "Agreement term" },
  { key: "agreement.termMonths", label: "Agreement term in months" },
];
