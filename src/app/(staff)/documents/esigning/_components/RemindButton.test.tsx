import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ConfirmDialog } from "@/components/ui";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { previewRemindersAction } from "../[id]/actions/preview-reminders-action";
import { RemindButton } from "./RemindButton";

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
vi.mock("../[id]/actions/preview-reminders-action", () => ({
  previewRemindersAction: vi.fn(),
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
  confirmDisabled: boolean;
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
    vi.mocked(previewRemindersAction).mockReset();
  });

  it("only previews on the first click, and sends nothing", async () => {
    vi.mocked(previewRemindersAction).mockResolvedValue({
      ok: true,
      send: ["Mei Ling Tan"],
      skipped: [],
    });
    await open();
    expect(previewRemindersAction).toHaveBeenCalledWith("e1");
    expect(hooks.dispatched).toEqual([]);
  });

  it("sends one reminder for the envelope only when the dialog is confirmed", async () => {
    vi.mocked(previewRemindersAction).mockResolvedValue({
      ok: true,
      send: ["Mei Ling Tan"],
      skipped: [],
    });
    await open();
    dialog().props.onConfirm();
    expect(hooks.dispatched).toHaveLength(1);
    expect((hooks.dispatched[0] as FormData).get("envelopeId")).toBe("e1");
  });

  it("cannot be confirmed when nobody would be emailed", async () => {
    vi.mocked(previewRemindersAction).mockResolvedValue({
      ok: true,
      send: [],
      skipped: ["Ken Lim: reminded less than an hour ago"],
    });
    await open();
    expect(dialog().props.confirmDisabled).toBe(true);
  });

  it("shows the error and cannot be confirmed when the preview fails", async () => {
    vi.mocked(previewRemindersAction).mockRejectedValue(new Error("offline"));
    await open();
    expect(dialog().props.error).toContain("The list could not be loaded.");
    expect(dialog().props.confirmDisabled).toBe(true);
  });
});
