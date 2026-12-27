import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { SamePersonQuestions } from "./SamePersonQuestions";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a> }));

const QUESTION = { keys: ["officer:1", "shareholder:1"] as [string, string], name: "ZZ Mei Tan", text: "ZZ Mei Tan is here twice: Director, and Shareholder recorded by name only.", isCompany: false, hasContact: false, mergeOnly: false, notSame: false };
const KNOWN: SamePerson = { questions: [QUESTION], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true };
const shown = (known: Partial<SamePerson>, more: object = {}) =>
  renderToStaticMarkup(<SamePersonQuestions same={{ known: { ...KNOWN, ...known }, done: [], parted: null, busy: false, error: null, join: vi.fn(), undo: vi.fn() }} {...more} />).replace(/<svg.*?<\/svg>/g, "");

describe("SamePersonQuestions", () => {
  it("asks, with the button", () => {
    expect(shown({})).toContain("recorded by name only. Same person?");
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

  it("numbers that are not the same are said, with what to do, and nothing is asked", () => {
    const text = shown({ questions: [{ ...QUESTION, text: "ZZ Mei Tan is here twice: Director, and Shareholder. Their ID numbers are not the same.", notSame: true }] });
    expect(text).toContain("are not the same.</b>");
    expect(text).toContain("correct the wrong number on the company&#x27;s page first.");
    expect(text).not.toMatch(/<button|Same person/);
  });

  it("after Undo it names the draft envelopes that ask again, or says how many to somebody who may not read them", () => {
    const parted = (draftCount: number, drafts: { id: string; title: string }[]) => renderToStaticMarkup(<SamePersonQuestions same={{ known: { ...KNOWN, questions: [] }, done: [], parted: { name: "ZZ Mei Tan", draftCount, drafts }, busy: false, error: null, join: vi.fn(), undo: vi.fn() }} />);
    expect(parted(1, [{ id: "e1", title: "ZZ Papers" }])).toContain('One draft envelope has one signer for both entries of ZZ Mei Tan. It asks who signs the second block before it is sent: <a href="/documents/esigning/new?envelope=e1">ZZ Papers</a>');
    expect(parted(2, [])).toContain("2 draft envelopes have one signer for both entries of ZZ Mei Tan. Each asks who signs the second block before it is sent.");
  });

  it("speaks only of the names on the page, and of earlier answers only where it is told to", () => {
    expect(shown({}, { names: ["ZZ Lim"] })).toBe("");
    expect(shown({}, { names: ["Tan, ZZ Mei"] })).toContain("Same person?");
    const joined = [{ joinId: "j1", name: "ZZ Mei Tan" }];
    expect(shown({ questions: [], joined })).toBe("");
    expect(shown({ questions: [], joined }, { isWithEarlier: true })).toContain("The two entries of ZZ Mei Tan are one now.");
  });
});
