import { describe, expect, it } from "vitest";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { CompanyFee, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { liveAnswerNow } from "./live-answer-now";

const fee = (id: string, amount: string | null): CompanyFee => ({ id, label: "ZZ " + id, service: "ZZ", family: "ZZ", fixed: amount !== null, amount });
const question = { key: "fee", label: "Fee", type: "fee" as const, service: null };
const now = (value: string, fees: CompanyFee[] | null, source = "batch") =>
  liveAnswerNow(question, { fields: { fee: { value, source } } } as unknown as LiveState, { companyId: "c", companyName: "ZZ", people: [], contactsHidden: true, fees } as CompanySource);

// Regression: a fee picked in Generate came back in the editor as "Type another amount", with S$ twice.
describe("the answer a fee question shows for the document's amount", () => {
  it("is the listed fee of that amount", () => {
    expect(now("S$2,400.00", [fee("a", "S$2,400.00"), fee("b", "S$90.00"), fee("c", null)])).toEqual({ fee: "a" });
    expect(now("", [fee("a", "S$2,400.00")])).toBeUndefined();
  });

  it("is the amount as typed when somebody typed it, two fees have it, no fee has it, or the fees may not be seen", () => {
    const typed = { text: "2,400.00" };
    expect(now("S$2,400.00", [fee("a", "S$2,400.00")], "person")).toEqual(typed);
    expect(now("S$2,400.00", [fee("a", "S$2,400.00"), fee("b", "S$2,400.00")])).toEqual(typed);
    expect(now("S$2,400.00", [fee("a", "S$1.00")])).toEqual(typed);
    expect(now("S$2,400.00", null)).toEqual(typed);
  });
});
