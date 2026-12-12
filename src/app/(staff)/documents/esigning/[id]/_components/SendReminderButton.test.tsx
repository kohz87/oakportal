import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SendReminderButton } from "./SendReminderButton";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/preview-reminders-action", () => ({ previewRemindersAction: vi.fn() }));
vi.mock("../actions/remind-signers-action", () => ({ remindSignersAction: vi.fn() }));
vi.mock("../../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));

describe("SendReminderButton", () => {
  it("does not send on click: the button opens the preview, it submits no form", () => {
    const html = renderToStaticMarkup(<SendReminderButton envelopeId="e1" />);
    expect(html).toContain("Send reminder");
    expect(html).not.toContain("<form");
    expect(html).not.toContain('type="submit"');
  });
});
