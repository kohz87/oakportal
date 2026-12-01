import { describe, expect, it } from "vitest";
import { hasNewerModal } from "./has-newer-modal";

const el = (after: Element[] = [], inside: Element[] = []) =>
  ({ contains: (other: Element) => inside.includes(other), compareDocumentPosition: (other: Element) => (after.includes(other) ? 4 : 2) }) as unknown as Element;

describe("hasNewerModal", () => {
  it("is true for a panel with a dialog opened after it, false for the top one", () => {
    const later = el();
    const first = el([later]);
    const doc = { querySelectorAll: () => [first, later] } as unknown as Document;
    expect(hasNewerModal(first, doc)).toBe(true);
    expect(hasNewerModal(later, doc)).toBe(false);
  });
  it("ignores a dialog inside the container", () => {
    const inner = el();
    const outer = el([inner], [inner]);
    expect(hasNewerModal(outer, { querySelectorAll: () => [outer, inner] } as unknown as Document)).toBe(false);
  });
  it("asks only for modals other than the Ask Score window", () => {
    let asked = "";
    hasNewerModal(el(), { querySelectorAll: (selector: string) => ((asked = selector), []) } as unknown as Document);
    expect(asked).toContain(":not(.spanel)");
  });
});
