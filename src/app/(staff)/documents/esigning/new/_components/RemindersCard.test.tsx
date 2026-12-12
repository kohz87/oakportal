import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { RemindersCard } from "./RemindersCard";

const delivery = { ...initialWizardState(null, null).delivery, method: "email" as const, remindersOn: true };
const html = (patch: Partial<ReturnType<typeof initialWizardState>["delivery"]>) => renderToStaticMarkup(<RemindersCard delivery={{ ...delivery, ...patch }} onChange={() => {}} />);

describe("RemindersCard", () => {
  it("says beside the switch when the reminder before expiry applies", () => {
    expect(html({})).toContain("Only with automatic reminders on and an expiry set.");
  });
  it("says it sends nothing with no expiry", () => {
    expect(html({ expiryDays: 0 })).toContain("No expiry is set, so this sends nothing.");
  });
  it("says it sends nothing for links you share yourself", () => {
    expect(html({ method: "link" })).toContain("Links you share yourself get no reminder emails, so this sends nothing.");
  });
});
