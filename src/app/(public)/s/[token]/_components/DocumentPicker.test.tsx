import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MenuPop } from "@/components/ui";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { DocumentPicker } from "./DocumentPicker";

const hooks = vi.hoisted(() => ({ open: false, setOpen: vi.fn(), effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useId: () => "pop-1",
  useRef: (initial: unknown) => ({ current: initial }),
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
  useState: (initial: unknown) => [hooks.open || initial, hooks.setOpen],
}));
vi.mock("@/components/shell/useDismiss", () => ({ useDismiss: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("DocumentPicker", () => {
  const documents = [
    { id: "d1", name: "ZZ UX TEST one.pdf", progress: "0 of 1 signed" },
    { id: "d2", name: "ZZ UX TEST two.pdf", progress: "0 of 1 signed" },
    { id: "d3", name: "ZZ UX TEST three.pdf", progress: "Nothing to fill" },
  ];

  it("shows the active document's place in the list and its name, closed", () => {
    hooks.open = false;
    const html = renderToStaticMarkup(<DocumentPicker documents={documents} activeId="d2" onPick={vi.fn()} />);
    expect(html).toContain("Document 2 of 3:");
    expect(html).toContain("ZZ UX TEST two.pdf");
    expect(html).toContain('title="ZZ UX TEST two.pdf"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("ZZ UX TEST one.pdf");
    expect(html).not.toContain("ZZ UX TEST three.pdf");
  });

  it("lists every document with its progress when open, and marks the active one", () => {
    hooks.open = true;
    const html = renderToStaticMarkup(<DocumentPicker documents={documents} activeId="d2" onPick={vi.fn()} />);
    expect(html).toContain("ZZ UX TEST one.pdf");
    expect(html).toContain("ZZ UX TEST three.pdf");
    expect(html).toContain("0 of 1 signed");
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-expanded="true"');
    hooks.open = false;
  });

  it("calls onPick with the chosen document's id and closes the list", () => {
    hooks.open = true;
    hooks.setOpen.mockClear();
    const onPick = vi.fn();
    const tree = DocumentPicker({ documents, activeId: "d1", onPick });
    const pop = findElement<{ children: { props: { title: string; onClick(): void } }[] }>(tree, MenuPop);
    const item = pop!.props.children.find((child) => child.props.title === "ZZ UX TEST three.pdf");
    item!.props.onClick();
    expect(onPick).toHaveBeenCalledWith("d3");
    expect(hooks.setOpen).toHaveBeenCalledWith(false);
    hooks.open = false;
  });

  it("shows Document 1 of 3 when the active id is unknown", () => {
    hooks.open = false;
    const html = renderToStaticMarkup(<DocumentPicker documents={documents} activeId="nope" onPick={vi.fn()} />);
    expect(html).toContain("Document 1 of 3:");
    expect(html).toContain("ZZ UX TEST one.pdf");
  });

  it("keeps a space between the words, so they are not read run together", () => {
    hooks.open = true;
    const text = renderToStaticMarkup(<DocumentPicker documents={documents} activeId="d2" onPick={vi.fn()} />).replace(/<[^>]+>/g, "");
    expect(text).toContain("Document 2 of 3: ZZ UX TEST two.pdf");
    expect(text).toContain("ZZ UX TEST one.pdf 0 of 1 signed");
    hooks.open = false;
  });

  it("puts focus on the open document when the list opens", () => {
    hooks.open = true;
    hooks.effects.length = 0;
    const focus = vi.fn();
    const querySelector = vi.fn(() => ({ focus }));
    const tree = DocumentPicker({ documents, activeId: "d2", onPick: vi.fn() }) as unknown as { props: { ref: { current: unknown } } };
    tree.props.ref.current = { querySelector };
    vi.stubGlobal("document", { activeElement: null });
    hooks.effects.splice(0).forEach((effect) => effect());
    vi.unstubAllGlobals();
    expect(querySelector).toHaveBeenCalledWith('[aria-current="true"]');
    expect(focus).toHaveBeenCalled();
    hooks.open = false;
  });
});
