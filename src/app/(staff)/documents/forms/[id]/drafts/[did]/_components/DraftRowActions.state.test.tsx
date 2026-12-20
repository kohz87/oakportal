import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../../tests/helpers/find-elements";
import { DraftRowActions } from "./DraftRowActions";
import { DeleteDraftDialog } from "./DeleteDraftDialog";
import { ExtendDraftDialog } from "./ExtendDraftDialog";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  const { mockReactHooks } = await import("../../../../../../../../../tests/helpers/mock-react-hooks");
  return mockReactHooks(react, slots);
});
vi.mock("./DeleteDraftDialog", () => ({ DeleteDraftDialog: () => null }));
vi.mock("./ExtendDraftDialog", () => ({ ExtendDraftDialog: () => null }));
vi.mock("@/components/ui", () => ({ MoreMenu: () => null }));

const row = { id: "d1", expiresOn: "2027-01-15", who: "Kopi Lane" };

// Pressing a menu item closes the menu and opens that row's dialog, which is drawn beside the menu and not inside it.
describe("DraftRowActions menu and dialogs", () => {
  beforeEach(() => {
    slots.values.length = 0;
  });
  const render = () => {
    slots.next = 0;
    return DraftRowActions({ formId: "f1", row, canExtend: true, canDelete: true });
  };
  const press = (name: string, closeMenu: () => void) => {
    const menu = findElements(render(), (element) => element.props.label === "Actions for Kopi Lane")[0]!;
    const items = (menu.props.children as (close: () => void) => React.ReactNode)(closeMenu);
    findElements(items, (element) => element.type === "button" && element.props.children === name)[0]!.props.onClick();
  };
  const open = (type: unknown) => findElements(render(), (element) => element.type === type)[0]!.props.open;

  it("opens the extend dialog from its item, closing the menu first", () => {
    const closeMenu = vi.fn();
    expect([open(ExtendDraftDialog), open(DeleteDraftDialog)]).toEqual([false, false]);
    press("Extend...", closeMenu);
    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect([open(ExtendDraftDialog), open(DeleteDraftDialog)]).toEqual([true, false]);
  });

  it("opens the delete dialog from its item, and the dialogs are not inside the menu", () => {
    press("Delete...", vi.fn());
    expect([open(ExtendDraftDialog), open(DeleteDraftDialog)]).toEqual([false, true]);
    const menu = findElements(render(), (element) => element.props.label === "Actions for Kopi Lane")[0]!;
    expect(typeof menu.props.children).toBe("function");
    expect(findElements(menu, (element) => element.type === DeleteDraftDialog || element.type === ExtendDraftDialog)).toEqual([]);
  });

  it("closes the dialog through onClose", () => {
    press("Delete...", vi.fn());
    findElements(render(), (element) => element.type === DeleteDraftDialog)[0]!.props.onClose();
    expect(open(DeleteDraftDialog)).toBe(false);
  });
});
