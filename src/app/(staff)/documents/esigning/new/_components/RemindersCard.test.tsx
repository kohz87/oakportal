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
    expect(markup).toMatch(/disabled=""[^>]*\/><span><b>Remind before the link expires/);
    expect(markup).not.toContain("How long before");
  });

  it("says a manual link gets no reminder emails", () => {
    expect(html({ method: "link" })).toContain("Manual link: no reminder emails are sent.");
    expect(html({})).not.toContain("Manual link");
    const chosen = html({ method: "link", remindersOn: true, remindBeforeDays: 3 });
    expect(chosen.match(/type="checkbox"[^>]*disabled=""/g)).toHaveLength(2);
    expect(chosen).not.toContain('checked=""');
    expect(chosen).not.toContain("<select");
  });
});
