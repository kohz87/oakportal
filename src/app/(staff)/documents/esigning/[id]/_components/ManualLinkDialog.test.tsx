import { describe, expect, it, vi } from "vitest";
import { Button, Dialog } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { findElement } from "../../../../../../../tests/helpers/find-element";
import { ManualLinkDialog } from "./ManualLinkDialog";
import { SignerActions } from "./SignerActions";

// A made-up address: a real signing link is never written into a test.
const URL = "https://sign.example.test/fake-link";
const state = vi.hoisted(() => ({ manual: null as string | null, dismiss: vi.fn() }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [value, () => {}],
  useActionState: () => [{}, () => {}, false],
}));
vi.mock("../_lib/use-signer-link-copy", () => ({
  useSignerLinkCopy: () => ({ copy: () => {}, pending: false, manual: state.manual, dismiss: state.dismiss }),
}));
vi.mock("../../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));

const signer = { id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", locked: false, remindAfter: null };
const row = () =>
  SignerActions({ envelopeId: "e1", signer, row: { kind: "copy" }, emails: false, waiting: true, turnHeld: false, mailProblem: false, deliveryMethod: "SHARE_LINK" });

describe("when the browser refuses to copy a signer's link", () => {
  it("opens a dialog from the row only then, and closing it forgets the link", () => {
    state.manual = null;
    expect(findElement(row(), ManualLinkDialog)).toBeNull();
    state.manual = URL;
    const dialog = findElement<{ name: string; url: string; onClose: () => void }>(row(), ManualLinkDialog)!.props;
    expect(dialog.url).toBe(URL);
    expect(dialog.name).toBe("Mei Ling Tan");
    dialog.onClose();
    expect(state.dismiss).toHaveBeenCalled();
  });

  it("shows the link to copy, naming the signer, with a way to close", () => {
    const onClose = vi.fn();
    const tree = ManualLinkDialog({ name: "Mei Ling Tan", url: URL, onClose });
    expect(findElement<{ open: boolean }>(tree, Dialog)!.props.open).toBe(true);
    expect(findElement<{ text: string; label: string }>(tree, ManualCopyField)!.props).toMatchObject({ text: URL, label: "Signing link for Mei Ling Tan" });
    findElement<{ onClick: () => void }>(tree, Button)!.props.onClick();
    expect(onClose).toHaveBeenCalled();
  });
});
