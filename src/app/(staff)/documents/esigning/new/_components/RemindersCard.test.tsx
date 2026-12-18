import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { RemindersCard } from "./RemindersCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const delivery = { ...initialWizardState(null, null).delivery, method: "email" as const, expiryDays: 14 };
const html = (patch: Partial<ReturnType<typeof initialWizardState>["delivery"]>) => renderToStaticMarkup(<RemindersCard delivery={{ ...delivery, ...patch }} onChange={() => {}} />);
describe("RemindersCard", () => {
  const values = (markup: string) => [...markup.matchAll(/<option value="([^"]+)"/g)].map((match) => match[1]);
  it("offers the reminder before expiry with the regular reminders off", () => {
    const markup = html({ remindersOn: false, remindBeforeDays: 5 });
    expect(markup).toContain("Remind before the link expires");
    expect(markup).not.toContain("Remind every");
    expect(values(markup)).toEqual(["1", "2", "3", "5", "7"]);
  });

  it("offers 2, 3, 5, 7 and 14 days for the regular ones, and keeps a saved value outside them", () => {
    expect(values(html({ remindersOn: true, everyDays: 3 })).slice(0, 5)).toEqual(["2", "3", "5", "7", "14"]);
    expect(values(html({ remindersOn: true, everyDays: 1 })).slice(0, 2)).toEqual(["1", "2"]);
  });

  it("is off and disabled, with the reason, when the links never expire", () => {
    const markup = html({ expiryDays: 0, remindBeforeDays: 3 });
    expect(markup).toContain("These links never expire, so there is nothing to remind before.");
    expect(markup).toMatch(/disabled=""[^>]*\/><span class="tpill-track".*?<b>Remind before the link expires/);
    expect(markup).not.toContain("How long before");
  });

  it("renders nothing on a manual link, and the choices show again on email", () => {
    const chosen = { remindersOn: true, remindBeforeDays: 3 };
    expect(html({ method: "link", ...chosen })).toBe("");
    const back = html({ method: "email", ...chosen });
    expect(back.match(/type="checkbox"[^>]*checked=""/g)).toHaveLength(2);
    expect(back).toContain("Remind every");
    expect(back).toContain("How long before");
  });
});
