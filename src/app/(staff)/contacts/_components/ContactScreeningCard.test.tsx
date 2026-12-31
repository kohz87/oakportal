import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ContactScreeningView } from "@/server/contacts/screening/list-contact-screenings";
import { ContactScreeningCard } from "./ContactScreeningCard";

vi.mock("./AddScreeningButton", () => ({ AddScreeningButton: () => "Add result" }));
vi.mock("./DecideScreeningButton", () => ({ DecideScreeningButton: () => "Decide" }));

const PLAIN: ContactScreeningView = { id: "", outcome: "CLEAR", checkedOn: "2026-12-31", createdAt: "", note: null, decision: null, decisionNote: null, createdBy: "ZZ Marcus", decidedBy: null };
const card = (results: ContactScreeningView[], canRecord = true) => renderToStaticMarkup(<ContactScreeningCard contactId="k1" results={results} canRecord={canRecord} today="2026-12-31" />);

describe("the Screening card of a contact", () => {
  it("has the latest result and the earlier ones, each with who checked and what was decided", () => {
    const html = card([{ ...PLAIN, id: "2" }, { ...PLAIN, id: "1", checkedOn: "2026-01-02", outcome: "POSSIBLE_MATCH", decision: "RULED_OUT", decidedBy: "ZZ Marcus", decisionNote: "Another birth date" }]);
    expect(html).toMatch(/Latest result.*Checked 31 Dec 2026 by ZZ Marcus.*>Clear<.*Earlier result.*Checked 2 Jan 2026 by ZZ Marcus. Possible match, looked at by ZZ Marcus and ruled out: Another birth date.*>Clear</);
    expect(html).not.toContain("Decide");
  });
  it("an open possible match under a later clear result is still said, and an Admin can decide on it", () => {
    const results: ContactScreeningView[] = [{ ...PLAIN, id: "2" }, { ...PLAIN, id: "1", checkedOn: "2026-01-02", outcome: "POSSIBLE_MATCH" }];
    expect(card(results)).toMatch(/>Possible match<.*Decide.*An earlier possible match is still open/);
    expect(card(results, false)).not.toMatch(/Decide|Add result/);
  });
  it("says when there is none yet, and to whoever can’t add one, who does", () => {
    expect(card([])).toMatch(/Add result.*Not screened yet/);
    expect(card([], false)).toContain("An Admin adds the results.");
  });
});
