import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { DiscardBatchDraftButton, type DiscardBatchDraftButtonProps } from "./DiscardBatchDraftButton";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
const remove = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("../actions/delete-wizard-draft-action", () => ({ deleteWizardDraftAction: remove }));

describe("DiscardBatchDraftButton", () => {
  let onDiscarded: () => void;

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    remove.mockReset();
    onDiscarded = vi.fn();
  });

  function props(overrides: Partial<DiscardBatchDraftButtonProps> = {}): DiscardBatchDraftButtonProps {
    return { draftId: "ZZ-DRAFT-1", onDiscarded, ...overrides };
  }

  // Calls the component afresh, as a re-render would, so the tree shows its state now.
  function tree(p: DiscardBatchDraftButtonProps) {
    hooks.next = 0;
    return DiscardBatchDraftButton(p);
  }

  const button = (node: ReturnType<typeof tree>) => findElements(node, (el) => el.props["aria-label"] === "Discard draft")[0];
  const dialog = (node: ReturnType<typeof tree>) => findElements(node, (el) => el.type === ConfirmDialog)[0];

  it("shows a red button named Discard draft, with the dialog closed and nothing deleted", () => {
    const node = tree(props());
    expect(button(node).props.variant).toBe("danger");
    expect(button(node).props.disabled).toBe(false);
    expect(dialog(node).props.open).toBe(false);
    expect(remove).not.toHaveBeenCalled();
  });

  it("opens a dialog that says what is removed and what is not", () => {
    const first = tree(props());
    first.props.children[0].props.onClick();
    const node = tree(props());
    expect(dialog(node).props.open).toBe(true);
    expect(dialog(node).props.title).toBe("Discard this draft?");
    expect(dialog(node).props.confirmLabel).toBe("Discard draft");
    expect(dialog(node).props.danger).toBe(true);
  });

  it("deletes the draft by its id on confirm and then reports it discarded", async () => {
    remove.mockResolvedValue({ ok: true });
    await tree(props()).props.children[1].props.onConfirm();
    expect(remove).toHaveBeenCalledWith("ZZ-DRAFT-1");
    expect(onDiscarded).toHaveBeenCalledTimes(1);
  });

  it("shows the refusal in the dialog and does not report it discarded", async () => {
    remove.mockResolvedValue({ ok: false, error: "The draft could not be removed.", fieldErrors: {} });
    tree(props());
    await tree(props()).props.children[1].props.onConfirm();
    expect(onDiscarded).not.toHaveBeenCalled();
    expect(dialog(tree(props())).props.error).toBe("The draft could not be removed.");
  });

  it("counts a draft the server no longer has as discarded", async () => {
    remove.mockResolvedValue({ ok: false, error: "Draft not found.", fieldErrors: {} });
    await tree(props()).props.children[1].props.onConfirm();
    expect(onDiscarded).toHaveBeenCalledTimes(1);
    expect(dialog(tree(props())).props.error).toBeNull();
  });

  it("clears the error when Cancel is pressed", async () => {
    remove.mockResolvedValue({ ok: false, error: "The draft could not be removed.", fieldErrors: {} });
    await tree(props()).props.children[1].props.onConfirm();
    tree(props()).props.children[1].props.onCancel();
    expect(dialog(tree(props())).props.open).toBe(false);
    expect(dialog(tree(props())).props.error).toBeNull();
  });

  it("in a list, stands in the row's menu, and asks after the menu closed", () => {
    const menu = tree(props({ title: "ZZ Batch" })).props.children[0];
    expect(menu.props.label).toBe("More for ZZ Batch");
    const close = vi.fn();
    const item = menu.props.children(close);
    expect(item.props.children).toBe("Discard draft");
    item.props.onClick();
    expect(close).toHaveBeenCalledOnce();
    expect(dialog(tree(props({ title: "ZZ Batch" }))).props.open).toBe(true);
    expect(remove).not.toHaveBeenCalled();
  });

  it("disables the button when the batch is running", () => {
    expect(button(tree(props({ disabled: true }))).props.disabled).toBe(true);
  });
});
