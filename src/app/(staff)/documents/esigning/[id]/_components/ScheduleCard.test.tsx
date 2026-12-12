import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ScheduleCard, type ScheduleCardProps } from "./ScheduleCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/set-envelope-schedule-action", () => ({ setEnvelopeScheduleAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: () => {} }),
}));

const EXPIRY = new Date("2026-12-27T15:59:00Z");
const base: ScheduleCardProps = {
  envelopeId: "e1",
  expiresAt: EXPIRY,
  remaining: "14 days",
  lastReminderAt: null,
  nextReminderAt: new Date("2026-12-13T02:00:00Z"),
  every: 2,
  before: 3,
  maxCount: 5,
  shared: false,
  mailOff: false,
  canUpdate: true,
};

describe("ScheduleCard", () => {
  it("shows the expiry, time left, last and next reminder, and the reminder settings", () => {
    const html = renderToStaticMarkup(<ScheduleCard {...base} />);
    expect(html).toContain("Expires");
    expect(html).toContain("14 days");
    expect(html).toContain("None yet");
    expect(html).toContain("Next reminder");
    expect(html).toContain("Every 2 days, up to 5, and once 3 days before expiry");
    // Said in the change form only, not as a second stray line on the card.
    expect(html).not.toContain("sends no email");
  });

  it("says links shared by hand get no reminder emails, with no reminder rows", () => {
    const html = renderToStaticMarkup(<ScheduleCard {...base} shared every={null} before={null} />);
    expect(html).toContain("Manual link: no reminder emails are sent.");
    expect(html).not.toContain("Next reminder");
    expect(html).not.toContain("Last reminder");
  });

  it("says email is not set up when it is not", () => {
    const html = renderToStaticMarkup(<ScheduleCard {...base} mailOff />);
    expect(html).toContain("Email is not set up here, so no reminder emails are sent.");
    expect(html).not.toContain("Next reminder");
  });

  it("offers Change only to someone who may update", () => {
    expect(renderToStaticMarkup(<ScheduleCard {...base} />)).toContain(">Change<");
    expect(renderToStaticMarkup(<ScheduleCard {...base} canUpdate={false} />)).not.toContain(">Change<");
  });

  it("shows Never and Off when there is no expiry and no reminder", () => {
    const html = renderToStaticMarkup(<ScheduleCard {...base} expiresAt={null} every={null} before={null} maxCount={null} />);
    expect(html).toContain("Never");
    expect(html).toContain("Off");
  });
});
