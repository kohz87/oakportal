import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog, MoreMenu } from "@/components/ui";
import { findElement } from "../../../../../../../tests/helpers/find-element";
import { EnvelopeMoreMenu } from "./EnvelopeMoreMenu";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));

const signer = { id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", canRemind: true, locked: false, remindAfter: null };
describe("sending a reminder from the envelope menu", () => {
  const render = () => {
    hooks.next = 0;
    return EnvelopeMoreMenu({ envelopeId: "e1", deliveryMethod: "EMAIL", items: [], signers: [signer] });
  };
  const dialog = () => findElement<{ open: boolean; children: ReactNode; onConfirm: () => void }>(render(), ConfirmDialog)!.props;

  it("asks first, naming the person and the address, and sends only on confirm", () => {
    expect(dialog().open).toBe(false);
    const menu = findElement<{ children: (close: () => void) => ReactNode }>(render(), MoreMenu)!;
    findElement<{ onClick: () => void }>(menu.props.children(() => {}), "button")!.props.onClick();
    expect(hooks.dispatched).toHaveLength(0);
    expect(dialog().open).toBe(true);
    expect(JSON.stringify(dialog().children)).toContain("Mei Ling Tan will be emailed at mei.ling@kopi.example");
    dialog().onConfirm();
    expect(hooks.dispatched).toHaveLength(1);
    expect((hooks.dispatched[0] as FormData).get("recipientId")).toBe("r1");
    expect(dialog().open).toBe(false);
  });
});
