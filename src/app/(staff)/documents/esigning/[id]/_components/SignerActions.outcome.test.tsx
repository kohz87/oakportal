import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignerActions } from "./SignerActions";

// Every action on the row has just answered with a long message.
const LONG = vi.hoisted(() => "The link email may have been sent: check the Sent Items of the shared mailbox before sending again.");
const toasted = vi.hoisted(() => [] as ((result: unknown) => string | null)[]);
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useActionState: () => [{ ok: true, message: LONG }, () => {}, false] }));
vi.mock("../../../../_shared/use-toasted-action", () => ({
  useToastedAction: (action: unknown, text: (result: unknown) => string | null) => {
    toasted.push(text);
    return action;
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: () => {} }),
}));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));
vi.mock("../actions/get-recipient-link-action", () => ({ getRecipientLinkAction: vi.fn() }));

const signer = { id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", locked: false, remindAfter: null };

describe("a row action's result", () => {
  it("is a toast, never text inside the actions cell, which cannot wrap", () => {
    const html = renderToStaticMarkup(
      <SignerActions envelopeId="e1" signer={signer} row={{ kind: "copy" }} emails waiting turnHeld={false} mailProblem={false} deliveryMethod="EMAIL" />,
    );
    expect(html).not.toContain(LONG);
    expect(toasted).toHaveLength(3);
    expect(toasted.map((text) => text({ ok: true, message: LONG }))).toEqual([LONG, LONG, LONG]);
    expect(toasted[0]!({ ok: false, error: "No" })).toBe("No");
  });
});
