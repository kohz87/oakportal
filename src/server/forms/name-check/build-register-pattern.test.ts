import { describe, expect, it } from "vitest";
import { buildRegisterPattern } from "./build-register-pattern";
import { getRegisterStartPattern } from "./get-register-start-pattern";
import { REGISTER_WORD_FORMS } from "./register-pattern-words";
import { classifyCompanyNameMatch } from "./classify-company-name-match";
import { ENTITY_SUFFIX_EXPRESSIONS, PLURAL_CANONICAL, SIMILARITY_FAMILIES, TERMINAL_ALIASES, TERMINAL_IGNORED_EXPRESSIONS } from "./name-check-rules";
import { normalizeForRules } from "./normalize-for-rules";

// The register name the way the SQL key makes it: capitals and digits only, SINGAPORE removed.
const registerKey = (name: string) => normalizeForRules(name).replace(/ /g, "").replaceAll("SINGAPORE", "");
// The cheap first test (run in SQL on the row's name in capitals) must pass whatever the key pattern passes.
const passesStart = (typed: string, registered: string) => {
  const start = getRegisterStartPattern(typed);
  return start !== null && new RegExp(start).test(registered.toUpperCase());
};
const matches = (typed: string, registered: string) => {
  const pattern = buildRegisterPattern(typed);
  return pattern !== null && new RegExp(pattern).test(registerKey(registered));
};

describe("buildRegisterPattern", () => {
  it("has no pattern for a name made only of ignored words", () => {
    expect(buildRegisterPattern("Holdings Group Pte Ltd")).toBeNull();
    expect(buildRegisterPattern("Singapore")).toBeNull();
  });

  it("keeps a register name only when ignored endings follow the key (a longer name is not a candidate)", () => {
    expect(matches("QX", "QX PTE. LTD.")).toBe(true);
    expect(matches("QX", "QX HOLDINGS GROUP PTE. LTD.")).toBe(true);
    expect(matches("QX", "QX TRADERS PTE. LTD.")).toBe(false);
    expect(matches("QX", "XQX PTE. LTD.")).toBe(false);
  });

  // The pattern may let through a name the matcher refuses, but never refuse one it accepts. Every rule table is walked.
  const cases: [string, string][] = [];
  for (const [plural, singular] of Object.entries(PLURAL_CANONICAL)) {
    cases.push([`ZZUX ${singular} ALPHA`, `ZZUX ${plural} ALPHA PTE. LTD.`], [`ZZUX ${plural} ALPHA`, `ZZUX ${singular} ALPHA PTE. LTD.`], [`ZZUX ALPHA ${singular}`, `ZZUX ALPHA ${plural}`]);
  }
  for (const family of SIMILARITY_FAMILIES) {
    for (const left of family) for (const right of family) if (left !== right) cases.push([`ZZUX ${left}`, `ZZUX ${right} PTE. LTD.`], [`KK ${left} ALPHA`, `KK ${right} ALPHA`]);
  }
  for (const expression of [...ENTITY_SUFFIX_EXPRESSIONS, ...TERMINAL_IGNORED_EXPRESSIONS]) cases.push(["ZZUX", `ZZUX ${expression} PTE. LTD.`], [`ZZUX ${expression}`, "ZZUX"]);
  for (const alias of Object.keys(TERMINAL_ALIASES)) cases.push([`ZZUX ${alias}`, "ZZUX PTE. LTD."], ["ZZUX", `ZZUX ${alias} PTE. LTD.`]);
  cases.push(
    ["KK Singapore Services", "KK SERVICES PTE. LTD."], ["KK Services", "KK SINGAPORE SERVICES PTE. LTD."], ["KK Services", "SINGAPORE KK SERVICES PTE. LTD."],
    ["KK Services", "THE KK SERVICES PTE. LTD."], ["KK Solutions Services", "KK SOLUTIONS SERVICES PTE. LTD."], ["3M Partners Consulting", "3M PARTNERS CONSULTING PTE. LTD."],
    ["KKSolution", "KK SOLUTIONS PTE. LTD."], ["KK Solution", "KKSOLUTIONS PTE. LTD."], ["ABA CON", "ABACON PTE. LTD."], ["ABACON", "ABA CON PTE. LTD."],
    ["Oneill", "O'NEILL PTE. LTD."], ["O'Neill", "ONEILL PTE. LTD."], ["J & J", "J AND J PTE. LTD."], ["Spore Foods", "SPORE FOODS PTE. LTD."],
    ["Zenith Asia Pacific", "ZENITH PTE. LTD."], ["Zenith", "ZENITH ASIA PACIFIC PTE. LTD."], ["ZZUX INDUSTRIES", "ZZUX INDUSTRY PTE. LTD."], ["Alpha S'pore", "ALPHA PTE. LTD."],
    ["Alpha", "ALPHA S'PORE PTE. LTD."], ["Alpha Corp", "ALPHA CORPORATION"], ["Alpha.com", "ALPHA PTE. LTD."], ["Alpha", "ALPHA.COM PTE. LTD."],
    // A joined key read left to right, longest word first, would cut these in the wrong place.
    ["ZZUX Partners Shipping", "ZZUX PARTNERS SHIPPING PTE. LTD."], ["ZZUX Designs Era", "ZZUX DESIGNS ERA PTE. LTD."], ["Asia Pacific Holdings Pte Ltd", "ASIA PACIFIC HOLDINGS PTE. LTD."],
    ["ZZUX Advise Resources", "ZZUX ADVISE RESOURCES PTE. LTD."], ["ZZUX Advisor Yard", "ZZUX ADVISER YARD PTE. LTD."], ["ZZUX Advisor Yard", "ZZUX ADVISORY YARD PTE. LTD."],
  );
  // Each known word followed by a known word, in every plural or similar form: an overlap such as PARTNERS + SHIPPING must not be refused.
  for (const [first, firstForms] of REGISTER_WORD_FORMS) {
    for (const [second, secondForms] of REGISTER_WORD_FORMS) {
      for (const left of firstForms) for (const right of secondForms) cases.push([`ZZUX ${first} ${second}`, `ZZUX ${left} ${right} PTE. LTD.`], [`ZZUX ${left} ${right}`, `ZZUX ${first} ${second}`]);
    }
  }

  it.each(cases)("accepts for %s the register name %s whenever the matcher does", (typed, registered) => {
    if (classifyCompanyNameMatch(typed, registered) === null) return;
    expect(matches(typed, registered), `${typed} / ${registered}`).toBe(true);
    expect(passesStart(typed, registered), `${typed} / ${registered} (first test)`).toBe(true);
  });

  it("reads a joined key in every way (the cut between two words may fall inside a longer known word)", () => {
    expect(matches("ZZUX Partner Shipping", "ZZUX PARTNERS SHIPPING PTE. LTD.")).toBe(true);
    expect(matches("ZZUX Partners Shipping", "ZZUX PARTNERS SHIPPINGS")).toBe(false);
  });

  it("walks cases the matcher really accepts (the loop above is not empty)", () => {
    expect(cases.filter(([typed, registered]) => classifyCompanyNameMatch(typed, registered) !== null).length).toBeGreaterThan(cases.length * 0.7);
  });
});
