import { describe, expect, it, vi } from "vitest";
import { FORM_SAVED_EVENT } from "@/components/ui/form-saved-event";
import { markTaskFailedAction } from "../../actions/mark-task-failed-action";
import { MarkFailedForm } from "./MarkFailedForm";

// The form is called as a plain function (hooks stubbed) to get the action it saves with. Made-up ids only.
const page = vi.hoisted(() => ({ toast: vi.fn(), dispatch: vi.fn(), action: null as null | ((previous: null, data: FormData) => Promise<unknown>) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => ({ toast: page.toast }),
  useRef: () => ({ current: { dispatchEvent: page.dispatch } }),
  useState: () => [true, () => {}],
  useEffect: () => {},
  useActionState: (action: (previous: null, data: FormData) => Promise<unknown>) => {
    page.action = action;
    return [null, () => {}, false];
  },
}));
vi.mock("../../actions/mark-task-failed-action", () => ({ markTaskFailedAction: vi.fn() }));

describe("MarkFailedForm after a save", () => {
  it("says it worked as soon as the answer comes, while the form is still on the page", async () => {
    vi.mocked(markTaskFailedAction).mockResolvedValue({ ok: true } as never);
    MarkFailedForm({ taskId: "task-1" });
    await page.action!(null, new FormData());
    expect((page.dispatch.mock.calls[0]?.[0] as Event | undefined)?.type).toBe(FORM_SAVED_EVENT);
    expect(page.toast).toHaveBeenCalledWith("Task marked as failed");
  });

  it("stays quiet after a failed save", async () => {
    page.dispatch.mockClear();
    page.toast.mockClear();
    vi.mocked(markTaskFailedAction).mockResolvedValue({ ok: false } as never);
    MarkFailedForm({ taskId: "task-1" });
    await page.action!(null, new FormData());
    expect(page.dispatch).not.toHaveBeenCalled();
    expect(page.toast).not.toHaveBeenCalled();
  });
});
