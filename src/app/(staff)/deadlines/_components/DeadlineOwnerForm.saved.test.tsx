import { describe, expect, it, vi } from "vitest";
import { DeadlineOwnerForm } from "./DeadlineOwnerForm";

// The form is called as a plain function (hooks stubbed). Made-up ids only.
const saved = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: () => ({ current: null }),
  useActionState: () => [{ ok: true }, () => {}, false],
}));
vi.mock("../../_shared/use-saved-toast", () => ({ useSavedToast: saved }));
vi.mock("../actions/assign-deadline-owner-action", () => ({ assignDeadlineOwnerAction: vi.fn() }));

describe("DeadlineOwnerForm after a save", () => {
  // The drawer remembers what was typed form by form (filing note, waiver reason). This form must neither set nor clear any of it.
  it("toasts without telling the drawer to forget what was typed in its other forms", () => {
    const tree = DeadlineOwnerForm({ deadlineId: "d-1", ownerUserId: null, options: [] }) as unknown as { type: string; props: Record<string, unknown> };
    expect(tree.type).toBe("form");
    expect(tree.props["data-no-discard"]).toBe("");
    expect(tree.props.ref).toBeUndefined();
    expect(saved.mock.calls[0]).toEqual([{ ok: true }, "Owner saved"]);
  });
});
