import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ConfirmDialog } from "@/components/ui";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { previewRowReminderAction } from "../[id]/actions/preview-row-reminder-action";
import { RemindButton } from "./RemindButton";
import { RemindChoices } from "./RemindChoices";

const hooks = vi.hoisted(() => ({
  slots: [] as unknown[],
  next: 0,
  dispatched: [] as unknown[],
}));
vi.mock("react", async (original) => {
  const { stubReactHooks } =
    await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../[id]/actions/preview-row-reminder-action", () => ({
  previewRowReminderAction: vi.fn(),
}));
vi.mock("../[id]/actions/remind-signers-action", () => ({
  remindSignersAction: vi.fn(),
}));
vi.mock("../../../_shared/use-toasted-action", () => ({
  useToastedAction: (action: unknown) => action,
}));

type DialogProps = {
  open: boolean;
  error: string | null;
  confirmHidden: boolean;
  cancelLabel: string;
  children: ReactNode;
  onConfirm: () => void;
};

describe("RemindButton", () => {
  const render = () => {
    hooks.next = 0;
    return RemindButton({ envelopeId: "e1", title: "Lantern pack" });
  };
  const dialog = () =>
    findElement<DialogProps>(
      render(),
      ConfirmDialog,
    ) as ReactElement<DialogProps>;
  const trigger = () => findElement<{ onClick: () => void }>(render(), Button)!;
  async function open() {
    trigger().props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.dispatched.length = 0;
    vi.mocked(previewRowReminderAction).mockReset();
  });

  it("is the same width as the other row buttons", () => {
    expect((trigger().props as { className?: string }).className).toBe("esg-act");
  });

  it("only previews on the first click, and sends nothing", async () => {
    vi.mocked(previewRowReminderAction).mockResolvedValue({
      ok: true,
      send: ["Mei Ling Tan"],
      others: [],
      notice: null,
    });
    await open();
    expect(previewRowReminderAction).toHaveBeenCalledWith("e1");
    expect(hooks.dispatched).toEqual([]);
  });

  it("sends one reminder for the envelope only when the dialog is confirmed", async () => {
    vi.mocked(previewRowReminderAction).mockResolvedValue({
      ok: true,
      send: ["Mei Ling Tan"],
      others: [],
      notice: null,
    });
    await open();
    dialog().props.onConfirm();
    expect(hooks.dispatched).toHaveLength(1);
    expect((hooks.dispatched[0] as FormData).get("envelopeId")).toBe("e1");
  });

  it("has no confirm button when nobody would be emailed, and offers the links instead", async () => {
    vi.mocked(previewRowReminderAction).mockResolvedValue({
      ok: true,
      send: [],
      others: [{ id: "r1", name: "Ken Lim", text: "Ken Lim", canCopy: true }],
      notice: "Email is not set up here, so no email goes out.",
    });
    await open();
    expect(dialog().props.confirmHidden).toBe(true);
    expect(dialog().props.cancelLabel).toBe("Close");
    expect(findElement(render(), RemindChoices)).toBeTruthy();
  });

  it("has the confirm button when at least one email would be sent", async () => {
    vi.mocked(previewRowReminderAction).mockResolvedValue({ ok: true, send: ["Mei Ling Tan"], others: [], notice: null });
    expect(dialog().props.confirmHidden).toBe(true);
    await open();
    expect(dialog().props.confirmHidden).toBe(false);
    expect(dialog().props.cancelLabel).toBe("Cancel");
  });

  it("shows the error and has no confirm button when the preview fails", async () => {
    vi.mocked(previewRowReminderAction).mockRejectedValue(new Error("offline"));
    await open();
    expect(dialog().props.error).toContain("The list could not be loaded.");
    expect(dialog().props.confirmHidden).toBe(true);
  });
});
