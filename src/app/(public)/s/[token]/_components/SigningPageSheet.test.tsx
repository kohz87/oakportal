import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { OtherMark, SignField, SigningAnswers } from "../_lib/signing-model";
import { SigningPageSheet } from "./SigningPageSheet";

vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({ loadPdfDocument: vi.fn() }));

describe("SigningPageSheet", () => {
  const field: SignField = {
    id: "f1",
    documentId: "d1",
    documentName: "Share transfer.pdf",
    type: "SIGNATURE",
    page: 1,
    x: 0.1,
    y: 0.1,
    width: 0.3,
    height: 0.05,
    name: "Signature",
    required: true,
    value: "",
  };
  const mark: OtherMark = {
    key: "f9",
    documentId: "d1",
    page: 1,
    x: 0.5,
    y: 0.5,
    width: 0.2,
    height: 0.05,
    kind: "signature",
    signerName: "Ravi Kumar",
    imageUrl: "/s/tok/signatures/f9",
  };
  const answers: SigningAnswers = { fields: {}, signature: "", initials: "" };

  it("draws the boxes and the other people's marks before any canvas is ready", () => {
    const html = renderToStaticMarkup(
      <SigningPageSheet
        src="/a.pdf"
        pageNumber={1}
        size={null}
        ready={false}
        fields={[field]}
        marks={[mark]}
        answers={answers}
        currentId={null}
        invalidIds={[]}
        onActivate={vi.fn()}
        onVisible={vi.fn()}
      />,
    );
    expect(html).toContain('id="box-f1"');
    expect(html).toContain('alt="Signature of Ravi Kumar"');
    expect(html).not.toContain("<canvas");
  });

  it("gives the sheet the page's shape, or A4 until the size is known", () => {
    const render = (size: { width: number; height: number } | null) =>
      renderToStaticMarkup(
        <SigningPageSheet
          src="/a.pdf"
          pageNumber={1}
          size={size}
          ready={false}
          fields={[]}
          marks={[]}
          answers={answers}
          currentId={null}
          invalidIds={[]}
          onActivate={vi.fn()}
          onVisible={vi.fn()}
        />,
      );
    expect(render({ width: 612, height: 792 })).toContain("aspect-ratio:612 / 792");
    expect(render(null)).toContain("aspect-ratio:595 / 842");
  });

  // Text nodes only: the button's aria-label carries the name too, and that is not on screen.
  const sheet = (fields: SignField[], currentId: string | null, currentProblem?: string) =>
    renderToStaticMarkup(
      <SigningPageSheet
        src="/a.pdf"
        pageNumber={1}
        size={null}
        ready={false}
        fields={fields}
        marks={[]}
        answers={answers}
        currentId={currentId}
        invalidIds={[]}
        currentProblem={currentProblem}
        onActivate={vi.fn()}
        onVisible={vi.fn()}
      />,
    );
  const fees: SignField = { ...field, id: "fees", type: "CHECKBOX", name: "I agree to the fee terms" };

  it("shows a ticked box's label on the page while it is the current one", () => {
    expect(sheet([fees], "fees")).toContain(">I agree to the fee terms</span> · required");
  });

  it("shows a name only for the current box, with what is wrong", () => {
    expect(sheet([field, fees], null)).not.toContain("sgn-caption");
    const html = sheet([field], "f1", "Draw your signature again.");
    expect(html).toContain(">Signature</span> · required");
    expect(html).toContain(">Draw your signature again.</span>");
  });

  it("captions the current field only while it is empty, or while something is wrong with it", () => {
    const render = (signature: string, invalidIds: string[] = []) =>
      renderToStaticMarkup(
        <SigningPageSheet
          src="/a.pdf"
          pageNumber={1}
          size={null}
          ready={false}
          fields={[field]}
          marks={[]}
          answers={{ ...answers, signature, fields: signature ? { f1: "on" } : {} }}
          currentId="f1"
          invalidIds={invalidIds}
          currentProblem={invalidIds.length ? "Draw your signature again." : undefined}
          onActivate={vi.fn()}
          onVisible={vi.fn()}
        />,
      );
    expect(render("")).toContain("sgn-caption");
    expect(render("data:image/png;base64,AAAA")).not.toContain("sgn-caption");
    expect(render("data:image/png;base64,AAAA", ["f1"])).toContain("Draw your signature again.");
  });

  it("keeps the guide beside the current box after it is filled, right after its button, and lifts that sheet", () => {
    const onActivate = vi.fn();
    const guide = { done: 1, total: 3, noun: "signed" as const, onNext: vi.fn() };
    const second = { ...field, id: "f2", y: 0.5 };
    const signed = { fields: { f1: "on" }, signature: "data:image/png;base64,AAAA", initials: "" };
    const html = renderToStaticMarkup(
      <SigningPageSheet src="/a.pdf" pageNumber={1} size={null} ready={false} fields={[field, second]} marks={[]} answers={signed} currentId="f1" invalidIds={[]} guide={guide} onActivate={onActivate} onVisible={vi.fn()} />,
    );
    expect(html).toContain("1 out of 3 signed");
    expect(html).not.toContain(" · required");
    expect(html).not.toContain(">Change<");
    expect(html).toContain('data-current="true"');
    expect(html.indexOf('id="box-f1"')).toBeLessThan(html.indexOf("sgn-caption"));
    expect(html.indexOf("sgn-caption")).toBeLessThan(html.indexOf('id="box-f2"'));
  });

  it("draws no empty guide on a filled optional field when there is nothing to count", () => {
    const note: SignField = { ...field, type: "TEXT", name: "ZZ UX TEST note", required: false };
    const html = renderToStaticMarkup(
      <SigningPageSheet src="/a.pdf" pageNumber={1} size={null} ready={false} fields={[note]} marks={[]} answers={{ fields: { f1: "typed" }, signature: "", initials: "" }} currentId="f1" invalidIds={[]} guide={{ done: 0, total: 0, noun: "done", onNext: vi.fn() }} onActivate={vi.fn()} onVisible={vi.fn()} />,
    );
    expect(html).not.toContain("sgn-caption");
  });

  it("does not lift a sheet that does not hold the current field", () => {
    expect(sheet([field], null)).not.toContain("data-current");
  });
});
