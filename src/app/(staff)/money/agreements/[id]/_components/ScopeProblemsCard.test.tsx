import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { ScopeProblemsCard } from "./ScopeProblemsCard";

vi.mock("../actions/return-to-agreed-scope-action", () => ({ returnToAgreedScopeAction: vi.fn() }));
vi.mock("./TakeCurrentScopeButton", async () => {
  const { createElement } = await import("react");
  return { TakeCurrentScopeButton: ({ isEffective }: { isEffective: boolean }) => createElement("button", { "data-effective": isEffective }, "See the current wording") };
});

const offer = { version: 5, age: "The agreement has version 2. Setup has version 5: 124 days later.", html: "<p>ZZ UX TEST</p>" };
const row = { itemId: "i1", service: "ZZ UX TEST service", problem: "Its Word file has not been brought over from Oakcloud.", tryAgain: false, sectionId: "p1", inBin: false, mayTake: true, offer };
const back = { itemId: "i2", service: "ZZ UX TEST other", takenVersion: 5, takenAt: new Date("2026-12-03T04:00:00Z") };
const show = (over: Partial<Parameters<typeof ScopeProblemsCard>[0]> = {}) => renderToStaticMarkup(<ToastProvider><ScopeProblemsCard agreementId="a1" problems={[row]} returned={[]} canChange status="DRAFT" canOpen {...over} /></ToastProvider>);

describe("ScopeProblemsCard", () => {
  it("names the service, the reason, how much later the current wording is, and offers it", () => {
    const html = show();
    for (const text of [row.service, row.problem, offer.age, "See the current wording", 'href="/setup/sections/p1"']) expect(html).toContain(text);
  });
  it("is not there when every scope prints", () => {
    expect(show({ problems: [] })).not.toContain("Scope of work");
  });
  it("says that the wording of an agreement in effect stays while it is kept here, instead of what Setup has", () => {
    const html = show({ problems: [{ ...row, mayTake: false }], status: "EFFECTIVE" });
    expect(html).toContain("in effect and its wording is still kept here, so it stays as it was agreed");
    expect(html).not.toMatch(/<button|124 days/);
    expect(show({ problems: [{ ...row, mayTake: false }], status: "CANCELLED" })).toContain("The agreement is cancelled");
  });
  it("offers the current wording on an agreement in effect whose own is lost, and tells the dialog so", () => {
    const html = show({ status: "EFFECTIVE" });
    expect(html).toContain('data-effective="true"');
    expect(html).toContain("124 days later");
    expect(show()).toContain('data-effective="false"');
  });
  it("only asks to try again while the disk doesn't give the file: no reason to keep or replace anything, and no way to do so", () => {
    for (const status of ["DRAFT", "EFFECTIVE"] as const) {
      const html = show({ problems: [{ ...row, problem: WORD_FILE_UNREAD, tryAgain: true, mayTake: false, offer: null }], status });
      expect(html).toContain("couldn&#x27;t be read just now. Try again in a moment.</span>");
      expect(html).not.toMatch(/<a |<button|Setup has|stays as it was/);
    }
  });
  it("says when the agreed wording is here again, and lets a person who may go back to it", () => {
    const html = show({ problems: [], returned: [back], status: "EFFECTIVE" });
    for (const text of [back.service, "The agreed wording is here again.", "version 5 from Setup, used since 3 Dec 2026", "Go back to the agreed wording"]) expect(html).toContain(text);
    expect(html).not.toMatch(/can&#x27;t be made|becomes a draft/);
    expect(show({ problems: [], returned: [back] })).toContain("becomes a draft again");
    expect(show({ problems: [], returned: [back], canChange: false })).not.toContain("<button");
  });
  it("leads to the recycle bin, not to a page that is not there, while the section is in it", () => {
    const html = show({ problems: [{ ...row, offer: null, inBin: true }] });
    expect(html).toContain("Its section in Setup is in the recycle bin. Restore it there to use its wording.");
    expect(html).toContain('href="/setup/bin"');
    expect(html).not.toMatch(/setup\/sections|Write it there/);
    // One that stays as it was agreed needs nothing from Setup.
    expect(show({ problems: [{ ...row, offer: null, inBin: true, mayTake: false }], status: "EFFECTIVE" })).not.toMatch(/<a |recycle bin/);
  });
  it("offers nothing to a person who may only look, or when Setup has no wording", () => {
    expect(show({ canChange: false, canOpen: false })).not.toMatch(/<button|<a /);
    const html = show({ problems: [{ ...row, offer: null }] });
    expect(html).toContain("Setup has no wording to use instead.");
    expect(html).not.toContain("<button");
  });
});
