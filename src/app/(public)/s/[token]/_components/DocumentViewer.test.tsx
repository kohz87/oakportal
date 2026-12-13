import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { DocumentViewer } from "./DocumentViewer";

// The pages' state is set per test: idle until the document is wanted, then loading, ready or error.
const pages = vi.hoisted(() => ({ status: "idle" as "idle" | "loading" | "ready" | "error", sizes: [] as { width: number; height: number }[] }));
// Off, React's own hooks run (the markup tests). On, the component is called as a plain function to reach its handlers.
const slots = vi.hoisted(() => ({ asFunction: false }));
vi.mock("react", async (importOriginal) => {
  const real = await importOriginal<typeof import("react")>();
  return {
    ...real,
    useState: (initial: unknown) => (slots.asFunction ? [initial, () => undefined] : real.useState(initial)),
    useRef: (initial: unknown) => (slots.asFunction ? { current: initial } : real.useRef(initial)),
    useEffect: (effect: () => void, deps?: unknown[]) => (slots.asFunction ? undefined : real.useEffect(effect, deps)),
  };
});
vi.mock("./use-online", () => ({ useOnline: () => true }));
vi.mock("./use-pdf-pages", () => ({
  usePdfPages: () => ({ status: pages.status, sizes: pages.sizes, retry: () => undefined }),
}));
vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({ loadPdfDocument: vi.fn() }));

describe("DocumentViewer", () => {
  const field = (id: string, page: number): SignField => ({
    id,
    documentId: "d1",
    documentName: "Share transfer.pdf",
    type: "TEXT",
    page,
    x: 0.1,
    y: 0.1,
    width: 0.2,
    height: 0.05,
    name: "Company",
    required: true,
    value: "",
  });
  const doc: SignDocument = {
    id: "d1",
    name: "Share transfer.pdf",
    pageCount: 2,
    fileUrl: "/s/tok/documents/d1/file",
    fields: [field("f1", 1), field("f2", 2)],
  };
  // Every element of a tree, in order.
  function all(node: ReactNode): ReactElement<Record<string, unknown>>[] {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object" || !("props" in node)) return [];
    const element = node as ReactElement<Record<string, unknown>>;
    return [element, ...all(element.props.children as ReactNode)];
  }
  const answers: SigningAnswers = { fields: {}, signature: "", initials: "" };
  const render = (over: { visible?: boolean } = {}) =>
    renderToStaticMarkup(
      <DocumentViewer
        doc={doc}
        marks={[]}
        answers={answers}
        currentId={null}
        invalidIds={[]}
        jump={null}
        zoom={1}
        visible={over.visible ?? true}
        onActivate={vi.fn()}
        onReload={() => undefined}
      />,
    );

  it("names the document as a labelled section", () => {
    expect(render()).toContain('aria-label="Share transfer.pdf"');
  });

  it("says the document is loading until its pages are ready", () => {
    pages.status = "loading";
    expect(render()).toContain("Loading the document…");
  });

  it("offers Try again and Reload page when the document will not load", () => {
    pages.status = "error";
    const html = render();
    expect(html).toContain("The document could not be loaded");
    expect(html).toContain("Try again");
    expect(html).toContain("Reload page");
  });

  it("reloads through the surface, which lifts the leave warning first", () => {
    pages.status = "error";
    const onReload = vi.fn();
    slots.asFunction = true;
    const tree = DocumentViewer({ doc, marks: [], answers, currentId: null, invalidIds: [], jump: null, zoom: 1, visible: true, onActivate: vi.fn(), onReload });
    slots.asFunction = false;
    const button = all(tree).find((element) => element.props.children === "Reload page");
    (button?.props.onClick as () => void)();
    expect(onReload).toHaveBeenCalled();
  });

  it("gives each page its own sheet, with only that page's boxes", () => {
    pages.status = "ready";
    pages.sizes = [
      { width: 595, height: 842 },
      { width: 595, height: 842 },
    ];
    const html = render();
    expect(html.match(/class="sgn-page"/g)?.length).toBe(2);
    const second = html.split('data-page="2"')[1] ?? "";
    expect(second).toContain("box-f2");
    expect(second).not.toContain("box-f1");
  });

  it("tells the page list which pages are filled", () => {
    pages.status = "ready";
    const filled = { ...answers, fields: { f1: "Kopi Lane" } };
    const html = renderToStaticMarkup(
      <DocumentViewer doc={doc} marks={[]} answers={filled} currentId={null} invalidIds={[]} jump={null} zoom={1} visible onActivate={vi.fn()} onReload={() => undefined} />,
    );
    expect(html).toContain('aria-label="Page 1, your fields are done"');
    expect(html).toContain('aria-label="Page 2, has your fields"');
  });
});
