import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { SamePersonQuestions } from "./SamePersonQuestions";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a> }));

const QUESTION = { keys: ["officer:1", "shareholder:1"] as [string, string], name: "ZZ Mei Tan", text: "The name ZZ Mei Tan is here twice: Director, ID ending 567D; Shareholder, no ID number.", isCompany: false, hasContact: false, mergeOnly: false };
const KNOWN: SamePerson = { questions: [QUESTION], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true };
const shown = (known: Partial<SamePerson>, more: object = {}) =>
  renderToStaticMarkup(<SamePersonQuestions same={{ known: { ...KNOWN, ...known }, done: [], asking: null, cancelUndo: vi.fn(), busy: false, error: null, join: vi.fn(), undo: vi.fn() }} {...more} />).replace(/<svg.*?<\/svg>/g, "");

describe("SamePersonQuestions", () => {
  it("asks, with the button", () => {
    expect(shown({})).toContain("Shareholder, no ID number. Same person?");
    expect(shown({})).toContain(">Yes, one person</button>");
  });

  it("without the right it says who can, and has no button", () => {
    expect(shown({ mayJoin: false })).toContain("Somebody who may edit companies can say so. Ask an administrator who that is.");
    expect(shown({ mayJoin: false })).not.toContain("<button");
    expect(shown({ mayMakeContact: false })).toContain("Somebody who may edit companies and add contacts can say so.");
    expect(shown({ mayMakeContact: false, questions: [{ ...QUESTION, hasContact: true }] })).toContain("<button");
  });

  it("two contacts are merged in Contacts", () => {
    const text = shown({ questions: [{ ...QUESTION, mergeOnly: true }] });
    expect(text).toContain('href="/contacts/duplicates"');
    expect(text).not.toContain("Yes, one person");
  });

  it("speaks only of the names on the page, and of earlier answers only where it is told to", () => {
    expect(shown({}, { names: ["ZZ Lim"] })).toBe("");
    expect(shown({}, { names: ["Tan, ZZ Mei"] })).toContain("Same person?");
    const joined = [{ joinId: "j1", name: "ZZ Mei Tan", drafts: [] }];
    expect(shown({ questions: [], joined })).toBe("");
    expect(shown({ questions: [], joined }, { isWithEarlier: true })).toContain("The two entries of ZZ Mei Tan are one now.");
  });
});