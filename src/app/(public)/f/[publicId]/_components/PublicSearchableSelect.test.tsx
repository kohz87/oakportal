import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";

const state = vi.hoisted(() => ({ slots: { values: [] as unknown[], next: 0 } }));
// State, refs and effects are kept in slots (see tests/helpers/mock-react-hooks).
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots),
  useId: () => "list-id",
}));

import { PublicSearchableSelect } from "./PublicSearchableSelect";

describe("PublicSearchableSelect", () => {
  function options(count: number) {
    return Array.from({ length: count }, (_, i) => ({ value: "v" + i, label: "Made up " + i }));
  }

  function html(count: number) {
    return renderToStaticMarkup(
      <PublicSearchableSelect id="pick" name="answer:PICK" options={options(count)} value="" required aria={{}} />,
    );
  }

  beforeEach(() => {
    state.slots.values.length = 0;
  });

  // Each call reads the hooks from the first slot again, as a render does. The first call stays plain; the mount effect then
  // turns the search box on for the second.
  const render = (count: number) => {
    state.slots.next = 0;
    return PublicSearchableSelect({ id: "pick", name: "answer:PICK", options: options(count), value: "", required: true, aria: {} });
  };
  const mounted = (count = 9) => {
    render(count);
    return render(count);
  };
  const box = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.props.role === "combobox")[0]!;
  const native = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.type === "select")[0]!;
  const listed = (tree: ReturnType<typeof render>) =>
    findElements(tree, (el) => el.props.role === "option").map((el) => el.props.children as string);
  const key = (name: string) => ({ key: name, preventDefault: () => {} });
  const type = (text: string) => {
    box(render(9)).props.onChange({ target: { value: text } });
    return render(9);
  };

  it("renders the native select first", () => {
    const markup = html(9);
    expect(markup).toContain("<select");
    expect(markup).toContain('name="answer:PICK"');
    expect(markup).not.toContain('role="combobox"');
  });

  it("more than seven options become a combobox after mount", () => {
    const before = render(9);
    expect(findElements(before, (el) => el.props.role === "combobox")).toHaveLength(0);
    expect(findElements(before, (el) => el.type === "select")[0]!.props.className).toBe("input");
    state.slots.next = 0;
    const tree = render(9);
    expect(box(tree).props.id).toBe("pick");
    expect(native(tree).props["aria-hidden"]).toBe("true");
    expect(native(tree).props.name).toBe("answer:PICK");
    expect(findElements(tree, (el) => el.props.role === "listbox")).toHaveLength(0);
  });

  it("typing filters", () => {
    mounted();
    const tree = type("up 3");
    expect(findElements(tree, (el) => el.props.role === "listbox")).toHaveLength(1);
    expect(listed(tree)).toEqual(["Made up 3"]);
    expect(box(tree).props["aria-expanded"]).toBe(true);
  });

  it("arrow keys and Enter pick", () => {
    mounted();
    box(render(9)).props.onKeyDown(key("ArrowDown"));
    box(render(9)).props.onKeyDown(key("ArrowDown"));
    box(render(9)).props.onKeyDown(key("ArrowUp"));
    box(render(9)).props.onKeyDown(key("ArrowDown"));
    const open = render(9);
    expect(listed(open)).toHaveLength(9);
    expect(box(open).props["aria-activedescendant"]).toBe("pick-opt-1");
    box(open).props.onKeyDown(key("Enter"));
    const after = render(9);
    expect(native(after).props.value).toBe("v1");
    // The pick shows as the box's own value, not as grey hint text.
    expect(box(after).props.value).toBe("Made up 1");
    expect(findElements(after, (el) => el.props.role === "listbox")).toHaveLength(0);
  });

  it("a second Enter keeps the first pick, and Enter on a freshly opened list picks nothing", () => {
    mounted();
    // Tabbing in opens the list; Enter with nothing arrowed to picks nothing.
    box(render(9)).props.onFocus({ target: {} });
    box(render(9)).props.onKeyDown(key("Enter"));
    expect(native(render(9)).props.value).toBe("");
    // Type "up 3", Enter picks it; a second Enter changes nothing (the list is closed and nothing is active).
    const tree = type("up 3");
    box(tree).props.onKeyDown(key("Enter"));
    expect(native(render(9)).props.value).toBe("v3");
    box(render(9)).props.onKeyDown(key("Enter"));
    const after = render(9);
    expect(native(after).props.value).toBe("v3");
    expect(box(after).props.value).toBe("Made up 3");
  });

  it("a pick can be cleared, which posts an empty value", () => {
    mounted();
    type("up 3");
    box(render(9)).props.onKeyDown(key("Enter"));
    const picked = render(9);
    const clear = findElements(picked, (el) => el.props["aria-label"] === "Clear answer")[0]!;
    clear.props.onClick();
    const after = render(9);
    expect(native(after).props.value).toBe("");
    expect(box(after).props.value).toBe("");
    expect(findElements(after, (el) => el.props["aria-label"] === "Clear answer")).toHaveLength(0);
  });

  it("clicking the box after a pick opens the list again and selects the picked wording", () => {
    mounted();
    type("up 3");
    box(render(9)).props.onKeyDown(key("Enter"));
    expect(findElements(render(9), (el) => el.props.role === "listbox")).toHaveLength(0);
    const select = vi.fn();
    box(render(9)).props.onClick({ currentTarget: { select } });
    expect(findElements(render(9), (el) => el.props.role === "listbox")).toHaveLength(1);
    expect(select).toHaveBeenCalled();
  });

  it("Escape closes", () => {
    mounted();
    box(render(9)).props.onKeyDown(key("ArrowDown"));
    expect(findElements(render(9), (el) => el.props.role === "listbox")).toHaveLength(1);
    box(render(9)).props.onKeyDown(key("Escape"));
    const tree = render(9);
    expect(findElements(tree, (el) => el.props.role === "listbox")).toHaveLength(0);
    expect(box(tree).props.value).toBe("");
  });

  it("the native select value follows the pick", () => {
    mounted();
    expect(native(render(9)).props.value).toBe("");
    const tree = type("up 5");
    findElements(tree, (el) => el.props.role === "option")[0]!.props.onMouseDown({ preventDefault: () => {} });
    const after = render(9);
    expect(native(after).props.value).toBe("v5");
    // A change made on the native select moves the pick too.
    native(after).props.onChange({ target: { value: "v7" } });
    expect(box(render(9)).props.value).toBe("Made up 7");
  });

  it("seven or fewer stay native", () => {
    expect(html(7)).toContain("<select");
    expect(html(7)).not.toContain('role="combobox"');
  });

  it('no match shows "Nothing matches"', () => {
    mounted();
    const tree = type("ZZ UX TEST nothing");
    expect(listed(tree)).toEqual([]);
    expect(findElements(tree, (el) => el.props.children === "Nothing matches")).toHaveLength(1);
  });

  describe("a long list (1,500 choices)", () => {
    const many = Array.from({ length: 1500 }, (_, i) => ({ value: String(10000 + i), label: String(10000 + i) + " - ZZ UX TEST activity " + (i % 7 === 0 ? "bakery" : "other") }));
    const draw = () => {
      state.slots.next = 0;
      return PublicSearchableSelect({ id: "pick", name: "answer:PICK", options: many, value: "", required: true, placeholder: "Search by activity or 5-digit code", aria: {} });
    };

    const hiddenOptions = (tree: ReturnType<typeof draw>) => findElements(native(tree), (el) => el.type === "option" && el.props.value !== "");

    it("lists at most 50 and says to type more", () => {
      draw();
      box(draw()).props.onFocus({ target: {} });
      const tree = draw();
      expect(listed(tree)).toHaveLength(50);
      expect(findElements(tree, (el) => el.props.children === "1450 more. Type to narrow the list.")).toHaveLength(1);
      // The hidden select keeps every choice, so the page's rules and its required check still find them.
      expect(hiddenOptions(tree)).toHaveLength(1500);
    });

    it("the hidden select keeps the same options before and after picks and a clear", () => {
      const keys = (tree: ReturnType<typeof draw>) => hiddenOptions(tree).map((el) => el.props.value).join(",");
      draw();
      const before = keys(draw());
      box(draw()).props.onChange({ target: { value: "10014" } });
      findElements(draw(), (el) => el.props.role === "option")[0]!.props.onMouseDown({ preventDefault: () => {} });
      expect(keys(draw())).toBe(before);
      box(draw()).props.onChange({ target: { value: "10021" } });
      findElements(draw(), (el) => el.props.role === "option")[0]!.props.onMouseDown({ preventDefault: () => {} });
      expect(keys(draw())).toBe(before);
      findElements(draw(), (el) => el.props["aria-label"] === "Clear answer")[0]!.props.onClick();
      expect(keys(draw())).toBe(before);
    });

    it("Enter on a typed code posts it, and ArrowDown stops at the 50th match", () => {
      draw();
      box(draw()).props.onChange({ target: { value: "10014" } });
      box(draw()).props.onKeyDown(key("ArrowDown"));
      box(draw()).props.onKeyDown(key("Enter"));
      expect(native(draw()).props.value).toBe("10014");
      box(draw()).props.onFocus({ target: {} });
      for (let i = 0; i < 60; i++) box(draw()).props.onKeyDown(key("ArrowDown"));
      expect(box(draw()).props["aria-activedescendant"]).toBe("pick-opt-49");
    });

    it("a mouse press on the list, such as on the N more line, does not take focus from the box", () => {
      draw();
      box(draw()).props.onFocus({ target: {} });
      const list = findElements(draw(), (el) => el.props.role === "listbox")[0]!;
      const preventDefault = vi.fn();
      list.props.onMouseDown({ preventDefault });
      expect(preventDefault).toHaveBeenCalled();
    });

    it("finds by code or by words in any order, and uses the question's hint", () => {
      draw();
      box(draw()).props.onChange({ target: { value: "bakery 10007" } });
      const tree = draw();
      expect(listed(tree)).toEqual(["10007 - ZZ UX TEST activity bakery"]);
      expect(box(tree).props.placeholder).toBe("Search by activity or 5-digit code");
    });

    it("a pick from a long list reaches the posted value, and a picked later one is still posted", () => {
      draw();
      box(draw()).props.onChange({ target: { value: "10014" } });
      findElements(draw(), (el) => el.props.role === "option")[0]!.props.onMouseDown({ preventDefault: () => {} });
      expect(native(draw()).props.value).toBe("10014");
      expect(findElements(draw(), (el) => el.type === "option" && el.props.value === "10014")).toHaveLength(1);
    });
  });
});
