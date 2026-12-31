import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ContactScreeningView } from "@/server/contacts/screening/list-contact-screenings";
import type { CheckState } from "@/server/screening/check-state";
import { ContactScreeningCard } from "./ContactScreeningCard";

vi.mock("@/app/(staff)/_shared/RefreshWhileRunning", () => ({ RefreshWhileRunning: () => null }));
vi.mock("@/app/(staff)/_shared/screening/RunCheckButton", () => ({ RunCheckButton: () => "[Run check]" }));
vi.mock("@/app/(staff)/_shared/screening/DecideScreeningButton", () => ({ DecideScreeningButton: () => "[Decide]" }));
vi.mock("./AddScreeningButton", () => ({ AddScreeningButton: () => "[Add result]" }));

const PLAIN: ContactScreeningView = { id: "", outcome: "CLEAR", checkedOn: "2026-12-31", createdAt: "", note: null, decision: null, decisionNote: null, createdBy: "ZZ Marcus", decidedBy: null, sentroweb: null };
const ADMIN = { candidates: [], address: "https://zz.example" };
const card = (results: ContactScreeningView[], controls: typeof ADMIN | null = ADMIN, state: CheckState = { progress: null, failure: null }) =>
  renderToStaticMarkup(<ContactScreeningCard contactId="k1" name="ZZ" results={results} state={state} controls={controls} today="2026-12-31" />);

describe("the Screening card of a contact", () => {
  it("has the latest result and the earlier ones, each with who checked and what was decided", () => {
    const html = card([{ ...PLAIN, id: "2" }, { ...PLAIN, id: "1", checkedOn: "2026-01-02", outcome: "POSSIBLE_MATCH", decision: "RULED_OUT", decidedBy: "ZZ Marcus", decisionNote: "Another birth date" }]);
    expect(html).toMatch(/Latest result.*Checked 31 Dec 2026 by ZZ Marcus.*>Clear<.*Earlier result.*Checked 2 Jan 2026 by ZZ Marcus. Possible match, looked at by ZZ Marcus and ruled out: Another birth date.*>Clear</);
    expect(html).not.toMatch(/Decide|with Sentroweb/);
  });
  it("shows what Sentroweb found with its report, and the way to decide", () => {
    const matches = [{ category: "PEP" as const, name: "ZZ Lim Boon Example", country: "Malaysia", dateOfBirth: null, yearOfBirth: "1961", source: null, matchType: null, uniqueId: null, aliases: [] }];
    const html = card([{ ...PLAIN, id: "1", outcome: "POSSIBLE_MATCH", sentroweb: { reportId: "d1", matchCount: 30, matches } }]);
    expect(html).toMatch(/by ZZ Marcus with Sentroweb\..*href="\/documents\/vault\/d1".*ZZ Lim Boon Example.*Politically exposed person · Malaysia · born 1961.*The first 1 of 30 are shown.*href="https:\/\/zz.example".*\[Decide\]/);
  });
  it("an open possible match under a later clear result is still said, and an Admin can decide on it", () => {
    const results: ContactScreeningView[] = [{ ...PLAIN, id: "2" }, { ...PLAIN, id: "1", checkedOn: "2026-01-02", outcome: "POSSIBLE_MATCH" }];
    expect(card(results)).toMatch(/>Possible match<.*\[Decide\].*An earlier possible match is still open/);
    expect(card(results, null)).not.toMatch(/\[Decide|\[Add result|\[Run check/);
  });
  it("says when there is none yet, and to whoever can’t add one, who does", () => {
    expect(card([])).toMatch(/\[Run check\]\[Add result\].*Not screened yet/);
    expect(card([], null)).toContain("An Admin runs the check or adds the results.");
  });
  it("says that a check is under way, and that one without a result is not clear", () => {
    const running = card([], ADMIN, { progress: "Checking now", failure: null });
    expect(running).toContain("Checking in Sentroweb now.");
    expect(running).not.toMatch(/Run check|Not screened yet/);
    expect(card([PLAIN], ADMIN, { progress: null, failure: { isSearched: false, reason: "Sentroweb did not accept the saved sign-in." } })).toMatch(/Last check.*did not accept the saved sign-in. This is not a clear result\..*>No result</);
  });
});
