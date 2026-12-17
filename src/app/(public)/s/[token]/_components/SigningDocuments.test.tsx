import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { DocumentPicker } from "./DocumentPicker";
import type { SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { SigningDocuments } from "./SigningDocuments";

// Set while the component is called as a plain function, outside a render, where real state has nowhere to live.
const outside = vi.hoisted(() => ({ render: false }));
vi.mock("react", async (importOriginal) => {
  const real = await importOriginal<typeof import("react")>();
  return { ...real, useState: (initial: unknown) => (outside.render ? [initial, () => undefined] : real.useState(initial)) };
});

vi.mock("./use-pdf-pages", () => ({
  usePdfPages: () => ({ status: "idle", sizes: [], retry: () => undefined }),
}));
vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({ loadPdfDocument: vi.fn() }));

describe("SigningDocuments", () => {
  const field = (id: string, documentId: string): SignField => ({
    id,
    documentId,
    documentName: documentId,
    type: "SIGNATURE",
    page: 1,
    x: 0.1,
    y: 0.1,
    width: 0.2,
    height: 0.05,
    name: "Signature",
    required: true,
    value: "",
  });
  const documents: SignDocument[] = [
    { id: "d1", name: "Share transfer.pdf", pageCount: 1, fileUrl: "/s/t/documents/d1/file", fields: [field("f1", "d1")] },
    { id: "d2", name: "Kopi Lane terms.pdf", pageCount: 1, fileUrl: "/s/t/documents/d2/file", fields: [field("f2", "d2")] },
  ];
  const answers: SigningAnswers = { fields: {}, signature: "", initials: "" };
  const render = (frozen: boolean, list: SignDocument[] = documents) =>
    renderToStaticMarkup(
      <SigningDocuments
        documents={list}
        marks={[]}
        answers={answers}
        activeId="d1"
        onActive={vi.fn()}
        currentId={null}
        invalidIds={[]}
        jump={null}
        frozen={frozen}
        onActivate={vi.fn()}
        onReload={() => undefined}
      />,
    );

  function SigningDocumentsWith(list: SignDocument[], given: SigningAnswers): string[] {
    outside.render = true;
    const tree = SigningDocuments({ documents: list, marks: [], answers: given, activeId: "d1", onActive: vi.fn(), currentId: null, invalidIds: [], jump: null, frozen: false, onActivate: vi.fn(), onReload: () => undefined });
    outside.render = false;
    return findElement<{ documents: { progress: string }[] }>(tree, DocumentPicker)!.props.documents.map((entry) => entry.progress);
  }

  it("gives one viewer per document, with only the active one shown", () => {
    const html = render(false);
    expect(html.match(/class="sgn-doc"/g)?.length).toBe(2);
    expect(html.match(/hidden=""/g)?.length).toBe(1);
    const hiddenAt = html.indexOf('hidden=""');
    expect(hiddenAt).toBeGreaterThan(html.indexOf('aria-label="Share transfer.pdf"'));
    expect(hiddenAt).toBeLessThan(html.indexOf('aria-label="Kopi Lane terms.pdf"'));
  });

  it("names the open document in a picker instead of tabs", () => {
    const html = render(false);
    expect(html).toContain("Document 1 of 2:");
    expect(html).toContain('class="sgn-picker"');
    expect(html).not.toContain('role="tab');
    expect(html).not.toContain("More");
  });

  it("gives the picker each document's progress in the envelope's one word", () => {
    const list = [documents[0]!, { ...documents[1]!, fields: [] }];
    const signed = { ...answers, signature: "data:image/png;base64,AAAA", fields: { f1: "on" } };
    const tree = SigningDocumentsWith(list, signed);
    expect(tree).toEqual(["1 of 1 signed", "Nothing to fill"]);
  });

  it("shows every document stacked, with no picker, in preview", () => {
    const html = render(true);
    expect(html).not.toContain("sgn-picker");
    expect(html).not.toContain("hidden");
    expect(html.match(/class="sgn-doc"/g)?.length).toBe(2);
  });

  it("names a single document beside the zoom, and keeps the picker and zoom in the bar that stays on screen", () => {
    expect(render(false, [documents[0]!])).toContain(">Share transfer.pdf</b>");
    expect(render(false)).toContain('<div class="sgn-bar">');
    expect(render(false)).not.toContain("sgn-doc-name");
  });

  it("gives each stacked document in preview its own name and Open PDF", () => {
    const html = render(true);
    expect(html).toContain(">Share transfer.pdf</b>");
    expect(html).toContain(">Kopi Lane terms.pdf</b>");
    expect(html).toContain('href="/s/t/documents/d2/file"');
    expect(html.match(/Open PDF/g)?.length).toBe(2);
  });
});
