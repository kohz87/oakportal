import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Link from "next/link";
import { findElement } from "../../../tests/helpers/find-element";
import { Button } from "./Button";
import { TextInput } from "./TextInput";
import { leavingHref } from "./leaving-href";
import { PagerJump, type PagerJumpProps } from "./PagerJump";

const shown = vi.hoisted(() => vi.fn());
vi.mock("./show-list-start", () => ({ showListStart: shown }));

// No DOM in the node test environment: the hooks are kept in slots (the shared helper), the component is called as a function,
// and the test presses keys and clicks on the elements it returns. Same pattern as the column-resize test.
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const { mockReactHooks } = await import("../../../tests/helpers/mock-react-hooks");
  const hooks = mockReactHooks(await original<typeof import("react")>(), slots);
  return { ...hooks, useId: () => "jump" };
});

type Tree = ReturnType<typeof PagerJump>;
type KeyEvent = { key: string; preventDefault: () => void };
type ClickEvent = { preventDefault: () => void };
type GoLink = { href: string; prefetch?: boolean; scroll?: boolean; onClick: (event: ClickEvent) => void };
type Input = {
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  onKeyDown: (event: KeyEvent) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "data-no-discard"?: string;
};

// The helpers, grouped in one object so the file keeps to one function per file.
const probe = {
  // Renders the component again with its remembered state, as React would after a change.
  render(props: PagerJumpProps): Tree {
    slots.next = 0;
    return PagerJump(props);
  },
  input(tree: Tree): Input {
    const found = findElement<Input>(tree, TextInput);
    if (!found) throw new Error("no input");
    return found.props;
  },
  type(props: PagerJumpProps, value: string): void {
    probe.input(probe.render(props)).onChange({ target: { value } });
  },
  enter(): KeyEvent {
    return { key: "Enter", preventDefault: vi.fn() };
  },
  errorText(tree: Tree): string {
    return renderToStaticMarkup(<>{tree}</>);
  },
};

const base = { current: 2, pageCount: 9409 };

beforeEach(() => {
  slots.values = [];
  slots.next = 0;
});

describe("PagerJump, how it looks", () => {
  it("shows the label, the box and the Go button, and the box starts empty", () => {
    const html = renderToStaticMarkup(<PagerJump {...base} baseHref="/x" onPage={() => undefined} />);
    expect(html).toContain("Go to page");
    expect(html).toContain(">Go<");
    expect(html).toContain('inputMode="numeric"');
    expect(html).toMatch(/<input[^>]*value=""/);
  });
  it("is never inside a form, so Enter cannot submit a surrounding form", () => {
    const html = renderToStaticMarkup(<PagerJump {...base} baseHref="/x" onPage={() => undefined} />);
    expect(html).not.toContain("<form");
  });
  it("marks the box so the unsaved-changes warning ignores it", () => {
    const tree = probe.render({ ...base, baseHref: "/x", onPage: () => undefined });
    expect(probe.input(tree)["data-no-discard"]).toBe("");
  });
});

describe("PagerJump, Go and Enter in button mode", () => {
  it("Enter goes to the typed page, once, and empties the box", () => {
    const onPage = vi.fn();
    const props = { ...base, onPage, baseHref: "/x" };
    probe.type(props, "6");
    const key = probe.enter();
    probe.input(probe.render(props)).onKeyDown(key);
    expect(key.preventDefault).toHaveBeenCalled();
    expect(onPage).toHaveBeenCalledOnce();
    expect(onPage).toHaveBeenCalledWith(6);
    expect(probe.input(probe.render(props)).value).toBe("");
  });
  it("the Go button goes to the typed page", () => {
    const onPage = vi.fn();
    const props = { ...base, onPage, baseHref: "/x" };
    probe.type(props, "1,234");
    const go = findElement<{ onClick: () => void }>(probe.render(props), Button);
    go?.props.onClick();
    expect(onPage).toHaveBeenCalledWith(1234);
  });
  it("a page past the last one does not jump and says the range, tied to the box", () => {
    const onPage = vi.fn();
    const props = { ...base, onPage, baseHref: "/x" };
    probe.type(props, "9410");
    probe.input(probe.render(props)).onKeyDown(probe.enter());
    expect(onPage).not.toHaveBeenCalled();
    const tree = probe.render(props);
    expect(probe.input(tree)["aria-invalid"]).toBe(true);
    expect(probe.input(tree)["aria-describedby"]).toBe("jump-error");
    expect(probe.errorText(tree)).toContain("Enter a page from 1 to 9,409");
    expect(probe.errorText(tree)).toContain('id="jump-error"');
  });
  it("the typed text stays when the number is refused", () => {
    const props = { ...base, onPage: () => undefined, baseHref: "/x" };
    probe.type(props, "abc");
    probe.input(probe.render(props)).onKeyDown(probe.enter());
    expect(probe.input(probe.render(props)).value).toBe("abc");
  });
});

describe("PagerJump, links (the default)", () => {
  it("the Go link keeps the filters and sets the page", () => {
    const props = { ...base, baseHref: "/companies?q=kopi&status=LIVE", pageParam: "page" };
    probe.type(props, "6");
    const link = findElement<{ href: string }>(probe.render(props), Link);
    expect(link?.props.href).toBe("/companies?q=kopi&status=LIVE&page=6");
  });
  it("a second list on the page moves only its own page", () => {
    const props = { ...base, baseHref: "/communication?logPage=2", pageParam: "emailPage" };
    probe.type(props, "4");
    const link = findElement<{ href: string }>(probe.render(props), Link);
    expect(link?.props.href).toBe("/communication?logPage=2&emailPage=4");
  });
  it("Enter clicks the Go link, so the unsaved-changes guard sees a real link", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "6");
    const click = vi.fn();
    const ref = slots.values.find((value) => value !== null && typeof value === "object" && "current" in (value as object)) as { current: unknown };
    ref.current = { click };
    const key = probe.enter();
    probe.input(probe.render(props)).onKeyDown(key);
    expect(key.preventDefault).toHaveBeenCalled();
    expect(click).toHaveBeenCalledOnce();
  });
  it("a bad number does not follow the link", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "0");
    const event: ClickEvent = { preventDefault: vi.fn() };
    findElement<{ onClick: (event: ClickEvent) => void }>(probe.render(props), Link)?.props.onClick(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(probe.errorText(probe.render(props))).toContain("Enter a page from 1 to 9,409");
  });
});

describe("PagerJump, after typing and after a jump", () => {
  it("drops the range message as soon as the person types again", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "0");
    probe.input(probe.render(props)).onKeyDown(probe.enter());
    probe.type(props, "5");
    expect(probe.errorText(probe.render(props))).not.toContain("Enter a page from 1 to");
  });
  it("empties the box and the message once the list shows another page", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "99999");
    probe.input(probe.render(props)).onKeyDown(probe.enter());
    probe.render({ ...props, current: 3 });
    const tree = probe.render({ ...props, current: 3 });
    expect(probe.input(tree).value).toBe("");
    expect(probe.errorText(tree)).not.toContain("Enter a page from 1 to");
  });
  it.each([
    ["a search or filter leaves fewer pages", { pageCount: 5, baseHref: "/x?q=kopi" }],
    ["only the number of pages changes", { pageCount: 5 }],
    ["only the filters or the order change", { baseHref: "/x?sort=name" }],
  ])("empties the box and the message when %s, still on the same page", (_, change) => {
    const props = { current: 1, pageCount: 9409, baseHref: "/x" };
    probe.type(props, "99999");
    probe.input(probe.render(props)).onKeyDown(probe.enter());
    probe.render({ ...props, ...change });
    const tree = probe.render({ ...props, ...change });
    expect(probe.input(tree).value).toBe("");
    expect(probe.errorText(tree)).not.toContain("Enter a page from 1 to");
  });
  it("keeps the typed page in the link on a Ctrl or Cmd click, so the new tab opens that page", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "6");
    findElement<GoLink>(probe.render(props), Link)?.props.onClick({ preventDefault: vi.fn() });
    expect(findElement<GoLink>(probe.render(props), Link)?.props.href).toBe("/x?page=6");
  });
  it("points a number that is not a page nowhere, so the unsaved-changes warning does not ask about leaving", () => {
    const props = { ...base, baseHref: "/x" };
    probe.type(props, "99999");
    const href = findElement<GoLink>(probe.render(props), Link)!.props.href;
    // The address on screen need not be written the way the list writes it (here the order of its parameters differs).
    const here = "https://portal.test/x?page=2&from=menu";
    expect(leavingHref({ href: new URL(href, here).href, target: "", download: false, button: 0, modified: false }, here)).toBeNull();
  });
  it("does not fetch pages ahead while a number is being typed, and passes the scroll setting on", () => {
    const link = findElement<GoLink>(probe.render({ ...base, baseHref: "/x", scroll: false }), Link);
    expect(link?.props.prefetch).toBe(false);
    expect(link?.props.scroll).toBe(false);
  });
});

describe("PagerJump, a jump to the page already on screen", () => {
  const props = { ...base, baseHref: "/x" };
  const click = (more: object = {}) => {
    const event = { preventDefault: vi.fn(), button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...more };
    findElement<GoLink>(probe.render(props), Link)?.props.onClick(event);
    return event;
  };
  it("empties the box on a plain click, and still follows the link", () => {
    probe.type(props, "2");
    const event = click();
    expect(probe.input(probe.render(props)).value).toBe("");
    // The address may still name a later page that no longer exists, so the link is left to work.
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
  it("keeps the number on a Ctrl or Cmd click, so the new tab opens that page", () => {
    probe.type(props, "2");
    click({ ctrlKey: true });
    click({ metaKey: true });
    expect(probe.input(probe.render(props)).value).toBe("2");
  });
});

describe("PagerJump, size", () => {
  it("sizes the box by a class, not an inline style, to match the small buttons beside it", () => {
    const html = renderToStaticMarkup(<PagerJump {...base} baseHref="/x" />);
    expect(html).toMatch(/<input[^>]*class="input pager-jump-input"/);
    expect(html).not.toContain("style=");
    const css = readFileSync(join(__dirname, "../../styles/controls.css"), "utf8");
    expect(css).toContain(".input.pager-jump-input{width:8rem;height:32px}");
  });
});

describe("PagerJump, after a jump", () => {
  beforeEach(() => shown.mockClear());

  it("shows the start of the list once the page jumped to is on screen, in both modes", () => {
    const paged = { ...base, onPage: () => undefined };
    probe.type(paged, "7");
    probe.input(probe.render(paged)).onKeyDown(probe.enter());
    expect(shown).not.toHaveBeenCalled();
    probe.render({ ...paged, current: 7 });
    expect(shown).toHaveBeenCalledTimes(1);

    slots.values = [];
    shown.mockClear();
    const linked = { ...base, baseHref: "/x", scroll: false };
    probe.type(linked, "8");
    findElement<GoLink>(probe.render(linked), Link)!.props.onClick({ preventDefault: vi.fn(), button: 0 } as never);
    // The new page may draw the pager afresh.
    slots.values = [];
    probe.render({ ...linked, current: 8 });
    expect(shown).toHaveBeenCalledTimes(1);
  });

  it("leaves the screen where it is when the page changes by Previous, Next or Back, or the click opened another tab", () => {
    probe.render({ ...base, baseHref: "/x" });
    probe.render({ ...base, baseHref: "/x", current: 3 });
    probe.type({ ...base, baseHref: "/x" }, "9");
    findElement<GoLink>(probe.render({ ...base, baseHref: "/x" }), Link)!.props.onClick({ preventDefault: vi.fn(), button: 0, ctrlKey: true } as never);
    slots.values = [];
    probe.render({ ...base, baseHref: "/x", current: 9 });
    expect(shown).not.toHaveBeenCalled();
  });
});
