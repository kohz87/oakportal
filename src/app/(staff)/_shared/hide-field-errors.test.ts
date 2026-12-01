import { beforeAll, describe, expect, it } from "vitest";
import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import { adjustClearedState } from "./adjust-cleared-state";
import { hideFieldErrors } from "./hide-field-errors";
import { showHiddenFieldErrors } from "./show-hidden-field-errors";

// A tiny stand-in for the page: a tree of nodes with just the parts of Element the helpers use (classes, attributes, hidden, closest,
// querySelectorAll for [data-field-error] and [data-cleared]).
class Node {
  hidden = false;
  parent: Node | null = null;
  children: Node[] = [];
  constructor(
    readonly tag: string,
    readonly classes: string[] = [],
    readonly attrs: Map<string, string> = new Map(),
  ) {}
  add(child: Node): Node {
    child.parent = this;
    this.children.push(child);
    return child;
  }
  getBoundingClientRect() {
    return { height: 20 };
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }
  removeAttribute(name: string) {
    this.attrs.delete(name);
  }
  closest(selector: string): Node | null {
    const matches = selector === ".field" ? this.classes.includes("field") : this.tag === selector;
    return matches ? this : (this.parent?.closest(selector) ?? null);
  }
  querySelectorAll(selector: string): Node[] {
    const attribute = selector.slice(1, -1);
    const found: Node[] = [];
    const walk = (node: Node) => {
      for (const child of node.children) {
        if (child.attrs.has(attribute)) found.push(child);
        walk(child);
      }
    };
    walk(this);
    return found;
  }
}

beforeAll(() => {
  (globalThis as unknown as { Element: unknown }).Element = Node;
});

// The company form as the server answered it: three wrong boxes (UEN, incorporation date, due date), plus the date box's own
// "not a date" note (from the page, no key) and a message that sits outside any .field.
function page() {
  const form = new Node("form");
  const field = (...inside: Node[]) => {
    const box = form.add(new Node("label", ["field"]));
    inside.forEach((node) => box.add(node));
    return box;
  };
  const input = (name?: string) => new Node("input", [], name ? new Map([["name", name]]) : new Map());
  const server = (key: string) => new Node("p", [], new Map([["role", "alert"], ["data-field-error", key]]));
  const uen = input("uen");
  const uenMessage = server("uen");
  field(uen, uenMessage);
  const dateTyped = new Node("input", [], new Map([["data-date-field", "incorporationDate"]]));
  const dateNote = new Node("span", [], new Map([["role", "alert"]]));
  const dateMessage = server("incorporationDate");
  field(dateTyped, input("incorporationDate"), dateNote, dateMessage);
  // The request form's due date: a typed box with no name (data-date-field), a hidden named one, and the message below the row.
  const due = new Node("input", [], new Map([["data-date-field", "dueDate"]]));
  field(due, input("dueDate"));
  const dueMessage = server("dueDate");
  form.add(dueMessage);
  // A group of ticks whose boxes post as "item" but whose message is for "items".
  const group = form.add(new Node("fieldset"));
  const tick = group.add(input("item"));
  const itemsMessage = group.add(server("items"));
  const state = { ok: false as const, error: "3 fields need attention", fieldErrors: { uen: ["Enter a valid UEN."], incorporationDate: ["Enter a date."], dueDate: ["Choose a date."] } };
  return { form, uen, uenMessage, dateTyped, dateNote, dateMessage, due, dueMessage, tick, itemsMessage, state };
}

describe("hideFieldErrors", () => {
  it("hides the server message of the field typed in and says which key went", () => {
    const p = page();
    expect(hideFieldErrors(p.uen as unknown as EventTarget)).toEqual(["uen"]);
    expect(p.uenMessage.hidden).toBe(true);
    expect(p.uenMessage.attrs.has("data-cleared")).toBe(true);
    expect(p.dateMessage.hidden).toBe(false);
  });
  it("hides the server message of a date box but never the box's own client message", () => {
    const p = page();
    expect(hideFieldErrors(p.dateTyped as unknown as EventTarget)).toEqual(["incorporationDate"]);
    expect(p.dateMessage.hidden).toBe(true);
    expect(p.dateNote.hidden).toBe(false);
  });
  it("hides the message of a group of ticks, whatever the boxes are called", () => {
    const p = page();
    expect(hideFieldErrors(p.tick as unknown as EventTarget)).toEqual(["items"]);
    expect(p.itemsMessage.hidden).toBe(true);
  });
  it("finds a message outside the field by the control's name, or by the date field a typed date box belongs to", () => {
    const p = page();
    expect(hideFieldErrors(p.due as unknown as EventTarget)).toEqual(["dueDate"]);
    expect(p.dueMessage.hidden).toBe(true);
  });
  it("reports nothing the second time, for a field with no server message, or for no target", () => {
    const p = page();
    hideFieldErrors(p.uen as unknown as EventTarget);
    expect(hideFieldErrors(p.uen as unknown as EventTarget)).toEqual([]);
    const lone = new Node("form");
    expect(hideFieldErrors(lone.add(new Node("input")) as unknown as EventTarget)).toEqual([]);
    expect(hideFieldErrors(null)).toEqual([]);
  });
  it("shows the hidden messages again when a new result arrives", () => {
    const p = page();
    hideFieldErrors(p.uen as unknown as EventTarget);
    showHiddenFieldErrors(p.form as unknown as HTMLFormElement);
    expect(p.uenMessage.hidden).toBe(false);
    expect(p.uenMessage.attrs.has("data-cleared")).toBe(false);
  });
});

describe("correcting fields one by one", () => {
  it("drops exactly the keys that were cleared, and the count follows", () => {
    const p = page();
    const cleared = [...hideFieldErrors(p.uen as unknown as EventTarget)];
    const one = adjustClearedState(p.state, cleared);
    expect(one.error).toBe("2 fields need attention");
    expect(Object.keys(one.fieldErrors)).toEqual(["incorporationDate", "dueDate"]);
    cleared.push(...hideFieldErrors(p.dateTyped as unknown as EventTarget));
    const two = adjustClearedState(p.state, cleared);
    expect(two.error).toBe("1 field needs attention");
    expect(Object.keys(two.fieldErrors)).toEqual(["dueDate"]);
    cleared.push(...hideFieldErrors(p.due as unknown as EventTarget));
    expect(adjustClearedState(p.state, cleared)).toEqual({ ok: false, error: ALL_FIXED_MESSAGE, fieldErrors: {} });
  });
  it("does not count a field whose message did not go (the date box's own note, a message with no key)", () => {
    const p = page();
    const state = { ...p.state, error: "4 fields need attention", fieldErrors: { ...p.state.fieldErrors, notes: ["Too long."] } };
    const cleared = hideFieldErrors(p.dateTyped as unknown as EventTarget);
    expect(adjustClearedState(state, cleared).error).toBe("3 fields need attention");
  });
});
