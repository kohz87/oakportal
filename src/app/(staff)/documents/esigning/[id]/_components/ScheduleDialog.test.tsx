import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ScheduleDialog } from "./ScheduleDialog";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/set-envelope-schedule-action", () => ({ setEnvelopeScheduleAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: () => {} }),
}));

const base = {
  envelopeId: "e1",
  expiresAt: "2026-12-27T15:59:00.000Z",
  every: 2,
  before: null,
  reminders: true,
  open: true,
  onClose: () => {},
};

describe("ScheduleDialog", () => {
  it("lists the reminder choices", () => {
    const html = renderToStaticMarkup(<ScheduleDialog {...base} />);
    expect(html).toContain("Remind every");
    for (const label of ["Off", "1 day", "2 days", "3 days", "5 days", "7 days", "14 days"]) expect(html).toContain(">" + label + "<");
    expect(html).toContain("Remind before expiry");
  });

  it("shows a current value that is not a choice", () => {
    expect(renderToStaticMarkup(<ScheduleDialog {...base} every={4} />)).toContain(">4 days<");
  });

  it("shows no reminder settings when links are shared by hand", () => {
    const html = renderToStaticMarkup(<ScheduleDialog {...base} reminders={false} />);
    expect(html).not.toContain("Remind every");
    expect(html).not.toContain("Remind before expiry");
  });

  it("says nothing of 23:59 unless a date is being picked", () => {
    expect(renderToStaticMarkup(<ScheduleDialog {...base} />)).not.toContain("23:59");
  });

  it("leaves a stored reminder before expiry alone when there is no expiry, so an unchanged save records nothing", () => {
    const html = renderToStaticMarkup(<ScheduleDialog {...base} expiresAt={null} before={3} />);
    expect(html).toMatch(/name="before" value="keep"|value="keep" name="before"/);
  });

  it("says saving sends no email", () => {
    expect(renderToStaticMarkup(<ScheduleDialog {...base} />)).toContain("Saving sends no email.");
  });
});
