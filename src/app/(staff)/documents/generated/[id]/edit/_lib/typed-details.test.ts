import { describe, expect, it } from "vitest";
import type { LiveField, LiveState } from "@/lib/live-doc/live-state-schema";
import type { PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { typedDetails } from "./typed-details";

const detail = (key: string) => ({ key, label: key, type: "text" as const, choices: [], source: "inferred" as const });
const question: PersonQuestionSpec = { key: "nominee.name", label: "Nominee", type: "person", groups: [], peopleOnly: false, details: [detail("nominee.idNumber"), detail("nominee.address")] };
const field = (value: string, idKey: string | null): LiveField => ({ value, type: "text", label: "", options: [], source: "company", sourceNote: null, idKey, at: "2026-12-23T00:00:00.000Z", byId: null });
const state = (idKey: string) => ({ fields: { "nominee.name": field("ZZ Tan", null), "nominee.idNumber": field("S••••567D", idKey), "nominee.address": field("1 ZZ Road", null) } }) as unknown as LiveState;
const shown = { "nominee.idNumber": "S••••567D", "nominee.address": "2 ZZ Road" };

describe("the details of a typed person", () => {
  // Regression: changing the address turned the masked number into typed dots, which the document then printed.
  it("a masked number nobody touched keeps whose it is", () => {
    for (const idKey of ["officer:zz1", "typed:zz1"]) {
      const { values } = typedDetails(question, state(idKey), { text: "ZZ Tan", details: shown });
      expect(values["nominee.idNumber"]).toMatchObject({ value: "S••••567D", idKey });
      expect(values["nominee.address"]).toMatchObject({ value: "2 ZZ Road", source: "person", idKey: null });
    }
  });
  it("under another name a record's number goes, and is not put back as dots; a typed one stays", () => {
    const { values, details } = typedDetails(question, state("officer:zz1"), { text: "ZZ Lim", details: shown });
    expect(values["nominee.idNumber"]).toMatchObject({ value: "", idKey: null });
    expect(details["nominee.idNumber"]).toBe("");
    expect(typedDetails(question, state("typed:zz1"), { text: "ZZ Tann", details: shown }).values["nominee.idNumber"]).toMatchObject({ idKey: "typed:zz1" });
  });
});
