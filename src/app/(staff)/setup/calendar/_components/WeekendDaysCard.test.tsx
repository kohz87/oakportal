import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ChipGroup, ConfirmDialog } from "@/components/ui";
import { previewWeekendDaysAction } from "../actions/preview-weekend-days-action";
import { updateWeekendDaysAction } from "../actions/update-weekend-days-action";
import { WeekendDaysCard } from "./WeekendDaysCard";

// The card's useState slots are kept here, so the card can be called as a plain function and re-rendered after each event.
const store = vi.hoisted(() => ({ slots: [] as unknown[], i: 0 }));

vi.mock("react", async (orig) => ({
  ...(await orig<typeof import("react")>()),
  useState: (init: unknown) => {
    const n = store.i++;
    if (!(n in store.slots)) store.slots[n] = typeof init === "function" ? (init as () => unknown)() : init;
    return [
      store.slots[n],
      (v: unknown) => {
        store.slots[n] = typeof v === "function" ? (v as (prev: unknown) => unknown)(store.slots[n]) : v;
      },
    ];
  },
  useTransition: () => [false, (fn: () => unknown) => void fn()],
}));

vi.mock("../actions/update-weekend-days-action", () => ({ updateWeekendDaysAction: vi.fn() }));
vi.mock("../actions/preview-weekend-days-action", () => ({ previewWeekendDaysAction: vi.fn() }));

// The helpers live inside describe so that the file declares no top-level functions (check:one-function).
describe("WeekendDaysCard", () => {
  type Node = { type: unknown; props: Record<string, unknown> & { children?: unknown } };

  // First element matching in the tree (arrays and children are walked; a dialog's children are walked too).
  function findOrUndefined(node: unknown, match: (el: Node) => boolean): Node | undefined {
    if (Array.isArray(node)) {
      for (const child of node) {
        const hit = findOrUndefined(child, match);
        if (hit) return hit;
      }
      return undefined;
    }
    if (!node || typeof node !== "object" || !("props" in node)) return undefined;
    const el = node as Node;
    if (match(el)) return el;
    return findOrUndefined(el.props.children, match);
  }

  function find(node: unknown, type: unknown): Node {
    const hit = findOrUndefined(node, (el) => el.type === type);
    if (!hit) throw new Error("element not found");
    return hit;
  }

  // The role="status" and role="alert" paragraphs.
  function findByRole(node: unknown, role: string): Node {
    const hit = findOrUndefined(node, (el) => el.props.role === role);
    if (!hit) throw new Error("element not found");
    return hit;
  }

  const flush = () => new Promise((r) => setTimeout(r, 0));

  function render(): Node {
    store.i = 0;
    return WeekendDaysCard({ calendarId: "cal-1", calendarName: "Kopi Lane Calendar", revision: 2, weekendDays: [0, 6] }) as unknown as Node;
  }

  function changeChips(days: string[]) {
    (find(render(), ChipGroup).props.onChange as (v: string[]) => void)(days);
  }

  beforeEach(() => {
    store.slots.length = 0;
    vi.clearAllMocks();
  });

  it("changing a chip only changes local state: nothing is saved or previewed", () => {
    changeChips(["0", "5", "6"]);
    expect(previewWeekendDaysAction).not.toHaveBeenCalled();
    expect(updateWeekendDaysAction).not.toHaveBeenCalled();
    const tree = render();
    expect(find(tree, Button).props.disabled).toBe(false);
    expect(find(tree, ConfirmDialog).props.open).toBe(false);
  });

  it("the save button stays disabled while nothing changed or nothing is selected", () => {
    expect(find(render(), Button).props.disabled).toBe(true);
    changeChips([]);
    expect(find(render(), Button).props.disabled).toBe(true);
  });

  it("asks how many deadlines would move, then confirms with the existing save", async () => {
    vi.mocked(previewWeekendDaysAction).mockResolvedValue({ ok: true, moving: 3 });
    vi.mocked(updateWeekendDaysAction).mockResolvedValue({ ok: true });
    changeChips(["0", "5", "6"]);
    (find(render(), Button).props.onClick as () => void)();
    await flush();
    expect(previewWeekendDaysAction).toHaveBeenCalledWith("cal-1", [0, 5, 6]);
    expect(updateWeekendDaysAction).not.toHaveBeenCalled();

    const dialog = find(render(), ConfirmDialog);
    expect(dialog.props.open).toBe(true);
    expect(renderToStaticMarkup(<>{dialog.props.children as ReactNode}</>)).toContain("3 open deadlines will move to a new date.");

    (dialog.props.onConfirm as () => void)();
    await flush();
    expect(updateWeekendDaysAction).toHaveBeenCalledTimes(1);
    expect(updateWeekendDaysAction).toHaveBeenCalledWith("cal-1", [0, 5, 6]);

    const after = render();
    expect(find(after, ConfirmDialog).props.open).toBe(false);
    expect(findByRole(after, "status").props.children).toBe("Saved");
    expect(find(after, Button).props.disabled).toBe(true);
  });

  it("cancelling the confirmation saves nothing and keeps the chosen days", async () => {
    vi.mocked(previewWeekendDaysAction).mockResolvedValue({ ok: true, moving: 3 });
    changeChips(["0", "5", "6"]);
    (find(render(), Button).props.onClick as () => void)();
    await flush();
    (find(render(), ConfirmDialog).props.onCancel as () => void)();
    expect(updateWeekendDaysAction).not.toHaveBeenCalled();
    expect(find(render(), ChipGroup).props.value).toEqual(["0", "5", "6"]);
  });

  it("a refused save keeps the dialog open with the error and does not say Saved", async () => {
    vi.mocked(previewWeekendDaysAction).mockResolvedValue({ ok: true, moving: 3 });
    vi.mocked(updateWeekendDaysAction).mockResolvedValue({ ok: false, error: "Not allowed.", fieldErrors: {} });
    changeChips(["0", "5", "6"]);
    (find(render(), Button).props.onClick as () => void)();
    await flush();
    (find(render(), ConfirmDialog).props.onConfirm as () => void)();
    await flush();
    const after = render();
    const dialog = find(after, ConfirmDialog);
    expect(dialog.props.open).toBe(true);
    expect(dialog.props.error).toBe("Not allowed.");
    expect(findByRole(after, "status").props.children).not.toBe("Saved");
  });

  it("saves exactly the days the count was worked out for, even if a chip changed while it loaded", async () => {
    let release: (value: { ok: true; moving: number }) => void = () => undefined;
    vi.mocked(previewWeekendDaysAction).mockReturnValue(new Promise((resolve) => (release = resolve)));
    vi.mocked(updateWeekendDaysAction).mockResolvedValue({ ok: true });
    changeChips(["0", "5", "6"]);
    (find(render(), Button).props.onClick as () => void)();
    changeChips(["0", "4", "5", "6"]);
    release({ ok: true, moving: 2 });
    await flush();
    expect(find(render(), ChipGroup).props.value).toEqual(["0", "5", "6"]);
    (find(render(), ConfirmDialog).props.onConfirm as () => void)();
    await flush();
    expect(updateWeekendDaysAction).toHaveBeenCalledWith("cal-1", [0, 5, 6]);
  });
});
