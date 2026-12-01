import { describe, expect, it } from "vitest";
import { pinFieldHeight } from "./pin-field-height";
import { showHiddenFieldErrors } from "./show-hidden-field-errors";

// A tiny stand-in for the page: elements with a style, attributes, a height, a parent and the few methods the helpers use.
class El {
  style: Record<string, string> = { minHeight: "" };
  attrs = new Set<string>();
  children: El[] = [];
  parent: El | null = null;
  constructor(readonly tag: string, readonly classes: string[] = [], private height = 0) {}
  ownerDocument = { createElement: (tag: string) => new El(tag) };
  add(child: El) {
    child.parent = this;
    this.children.push(child);
    return child;
  }
  hasAttribute(name: string) { return this.attrs.has(name); }
  setAttribute(name: string) { this.attrs.add(name); }
  removeAttribute(name: string) { this.attrs.delete(name); }
  getBoundingClientRect() { return { height: this.height }; }
  closest(selector: string): El | null {
    const matches = selector === ".field" ? this.classes.includes("field") : this.tag === selector;
    return matches ? this : (this.parent?.closest(selector) ?? null);
  }
  after(spacer: El) {
    const siblings = this.parent?.children ?? [];
    spacer.parent = this.parent;
    siblings.splice(siblings.indexOf(this) + 1, 0, spacer);
  }
  remove() {
    const siblings = this.parent?.children ?? [];
    siblings.splice(siblings.indexOf(this), 1);
  }
  all(): El[] { return this.children.flatMap((child) => [child, ...child.all()]); }
  querySelectorAll(selector: string) {
    const name = selector.slice(1, -1);
    return this.all().filter((el) => el.attrs.has(name));
  }
}
const asElement = (el: El) => el as unknown as Element;

describe("pinFieldHeight", () => {
  it("keeps the field as tall as it is while its message goes", () => {
    const field = new El("label", ["field"], 92);
    const message = field.add(new El("p", [], 20));
    pinFieldHeight(asElement(message));
    expect(field.style.minHeight).toBe("92px");
    expect(field.hasAttribute("data-pinned-height")).toBe(true);
  });
  it("pins a field once, so a second message does not pin the shorter field", () => {
    const field = new El("label", ["field"], 92);
    const message = field.add(new El("p", [], 20));
    pinFieldHeight(asElement(message));
    (field as unknown as { height: number }).height = 70;
    pinFieldHeight(asElement(message));
    expect(field.style.minHeight).toBe("92px");
  });
  it("never pins the form: a message directly in the form gets a spacer of its own height instead", () => {
    const form = new El("form", [], 900);
    const message = form.add(new El("p", [], 21));
    const next = form.add(new El("div", [], 60));
    pinFieldHeight(asElement(message));
    expect(form.style.minHeight).toBe("");
    expect(form.hasAttribute("data-pinned-height")).toBe(false);
    expect(form.children).toHaveLength(3);
    expect(form.children[1]?.attrs.has("data-pin-spacer")).toBe(true);
    expect(form.children[1]?.style.height).toBe("21px");
    expect(form.children[1]?.style.flex).toBe("none");
    expect(form.children[2]).toBe(next);
  });
  it("lets everything go when the next result comes back, the form included", () => {
    const form = new El("form", [], 900);
    const field = form.add(new El("label", ["field"], 92));
    pinFieldHeight(asElement(field.add(new El("p", [], 20))));
    pinFieldHeight(asElement(form.add(new El("p", [], 21))));
    form.style.minHeight = "900px";
    form.setAttribute("data-pinned-height");
    showHiddenFieldErrors(form as unknown as HTMLFormElement);
    expect(field.style.minHeight).toBe("");
    expect(form.style.minHeight).toBe("");
    expect(form.hasAttribute("data-pinned-height")).toBe(false);
    expect(form.children.some((child) => child.attrs.has("data-pin-spacer"))).toBe(false);
  });
});
