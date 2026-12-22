import { describe, expect, it } from "vitest";
import { pruneHiddenAnswers } from "@/server/forms/rules/prune-hidden-answers";
import type { PublicFormField } from "../public-form-view";
import { findActiveStops } from "./find-active-stops";
import { firstStopPage } from "./first-stop-page";
import { hiddenForStops } from "./hidden-for-stops";
import { planFormPages } from "./plan-form-pages";

function field(key: string, type: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
    isIdNumber: false, condition: null, options: [], ...extra,
  };
}

// One page: a repeating section with "This is" and a notice that stops progress for a company.
const FIELDS = [
  field("START", "PAGE_BREAK", { inputType: "repeat_start" }),
  field("KIND", "SINGLE_CHOICE"),
  field("STOP", "PARAGRAPH", { validation: { infoStopsProgress: true } as never, condition: { fieldKey: "KIND", operator: "equals", value: "company" } }),
  field("END", "PAGE_BREAK", { inputType: "repeat_end" }),
];

function stopsFor(kinds: string[]) {
  const answers = { KIND: kinds };
  const { hidden } = pruneHiddenAnswers(FIELDS, answers);
  const stopHidden = hiddenForStops(FIELDS, answers, hidden);
  return { hidden, stopHidden, pages: planFormPages(FIELDS, hidden) };
}

describe("hiddenForStops", () => {
  it("the plain hidden set never lists a notice inside a section", () => {
    expect(stopsFor(["individual"]).hidden.has("STOP")).toBe(false);
  });

  it("an individual is not stopped", () => {
    const { stopHidden, pages } = stopsFor(["individual"]);
    expect(findActiveStops(FIELDS, stopHidden)).toEqual([]);
    expect(firstStopPage(pages, stopHidden)).toBe(-1);
  });

  it("a company is stopped", () => {
    const { stopHidden, pages } = stopsFor(["company"]);
    expect(findActiveStops(FIELDS, stopHidden).map((item) => item.key)).toEqual(["STOP"]);
    expect(firstStopPage(pages, stopHidden)).toBe(0);
  });

  it("one company among two people stops the form", () => {
    expect(findActiveStops(FIELDS, stopsFor(["individual", "company"]).stopHidden)).toHaveLength(1);
  });

  it("a section with no entries stops nothing", () => {
    const { hidden } = pruneHiddenAnswers(FIELDS, {});
    expect(findActiveStops(FIELDS, hiddenForStops(FIELDS, {}, hidden))).toEqual([]);
  });
});
