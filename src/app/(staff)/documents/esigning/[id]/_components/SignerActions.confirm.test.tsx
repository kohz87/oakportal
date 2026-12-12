import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, ConfirmDialog } from "@/components/ui";
import { findElement } from "../../../../../../../tests/helpers/find-element";
import { SignerActions } from "./SignerActions";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));
vi.mock("../_lib/use-signer-link-copy", () => ({ useSignerLinkCopy: () => ({ copy: () => {}, pending: false, manual: null, dismiss: () => {} }) }));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));

const signer = { id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", locked: false, remindAfter: null };

describe("Send again on a signer's row", () => {
  const render = () => {
    hooks.next = 0;
    return SignerActions({ envelopeId: "e1", signer, row: { kind: "copy" }, emails: true, waiting: true, turnHeld: false, mailProblem: false, deliveryMethod: "EMAIL" });
  };
  const dialog = () => findElement<{ open: boolean; title: string; children: ReactNode; onConfirm: () => void }>(render(), ConfirmDialog)!.props;

  it("asks first, naming the person and the address, and sends only on confirm", () => {
    expect(dialog().open).toBe(false);
    findElement<{ onClick: () => void }>(render(), Button)!.props.onClick();
    expect(hooks.dispatched).toHaveLength(0);
    expect(dialog().open).toBe(true);
    expect(dialog().title).toBe("Send the link again");
    expect(JSON.stringify(dialog().children)).toContain("Mei Ling Tan will be emailed at mei.ling@kopi.example");
    dialog().onConfirm();
    expect(hooks.dispatched).toHaveLength(1);
    expect((hooks.dispatched[0] as FormData).get("recipientId")).toBe("r1");
    expect(dialog().open).toBe(false);
  });
});
