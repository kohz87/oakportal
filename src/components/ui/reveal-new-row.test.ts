import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealNewRow } from "./reveal-new-row";

function fakeRow(id: string) {
  const classes = new Set<string>();
  return { dataset: { rowId: id }, scrollIntoView: vi.fn(), classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) }, classes };
}

describe("revealNewRow", () => {
  let rows: ReturnType<typeof fakeRow>[];
  let root: { dataset: Record<string, string> };
  beforeEach(() => {
    vi.useFakeTimers();
    rows = [];
    root = { dataset: {} };
    vi.stubGlobal("document", { documentElement: root, querySelectorAll: () => rows, dispatchEvent: vi.fn() });
    vi.stubGlobal("window", { setInterval, clearInterval, setTimeout, clearTimeout });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("waits for the page to refresh, then scrolls to the new row and marks it for a moment", () => {
    revealNewRow("acc-2");
    expect(root.dataset.revealRow).toBe("acc-2");
    vi.advanceTimersByTime(500);
    const other = fakeRow("acc-1");
    const wanted = fakeRow("acc-2");
    rows.push(other, wanted);
    vi.advanceTimersByTime(300);
    expect(wanted.scrollIntoView).toHaveBeenCalledWith({ block: "center", behavior: "smooth" });
    expect(other.scrollIntoView).not.toHaveBeenCalled();
    expect(wanted.classes.has("row-new")).toBe(true);
    expect(root.dataset.revealRow).toBeUndefined();
    vi.advanceTimersByTime(3000);
    expect(wanted.classes.has("row-new")).toBe(false);
  });
  it("gives up quietly when the row never shows", () => {
    revealNewRow("missing");
    vi.advanceTimersByTime(6000);
    expect(root.dataset.revealRow).toBeUndefined();
  });
  it("stops looking when told to", () => {
    const stop = revealNewRow("acc-3");
    stop();
    rows.push(fakeRow("acc-3"));
    vi.advanceTimersByTime(1000);
    expect(rows[0].scrollIntoView).not.toHaveBeenCalled();
    expect(root.dataset.revealRow).toBeUndefined();
  });
});
