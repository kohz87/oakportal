import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { ConfirmDialog } from "@/components/ui";
import { RemovePictureDialog } from "./RemovePictureDialog";

describe("RemovePictureDialog", () => {
  const props = (kind: "signature" | "initials", onConfirm = vi.fn(), onCancel = vi.fn()) =>
    findElement<{ title: string; confirmLabel: string; danger: boolean; onConfirm(): void; onCancel(): void }>(RemovePictureDialog({ kind, onConfirm, onCancel }), ConfirmDialog)!.props;

  it("asks before removing, in the words of the picture's kind", () => {
    expect(props("signature")).toMatchObject({ title: "Remove your signature?", confirmLabel: "Remove signature", danger: true });
    expect(props("initials")).toMatchObject({ title: "Remove your initials?", confirmLabel: "Remove initials" });
  });

  it("removes only on the confirm button", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const shown = props("signature", onConfirm, onCancel);
    shown.onCancel();
    expect(onConfirm).not.toHaveBeenCalled();
    shown.onConfirm();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
