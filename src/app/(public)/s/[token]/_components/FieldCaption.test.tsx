import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import type { SignField } from "../_lib/signing-model";
import { FieldCaption } from "./FieldCaption";

describe("FieldCaption", () => {
  const field: SignField = { id: "f1", documentId: "d1", documentName: "Share transfer.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.2, width: 0.3, height: 0.05, name: "Note", required: false, value: "" };
  const render = (over: Partial<SignField>) => renderToStaticMarkup(<FieldCaption field={{ ...field, ...over }} />);

  it("says optional, required, or that the date is filled in", () => {
    expect(render({})).toContain(" · optional");
    expect(render({ required: true })).toContain(" · required");
    expect(render({ type: "DATE_SIGNED" })).toContain(" · filled in for you");
  });

  it("stays on the page: under the box, from the right on the right half, above it at the foot", () => {
    expect(render({})).toContain("left:10%");
    expect(render({})).toContain("top:25%");
    const percent = (html: string, side: string) => Number(new RegExp(";?" + side + ":([0-9.]+)%").exec(html)?.[1]);
    expect(percent(render({ x: 0.6 }), "right")).toBeCloseTo(10);
    expect(percent(render({ y: 0.9 }), "bottom")).toBeCloseTo(10);
  });

  it("moves off a box stacked under it: above, or beside when both are taken", () => {
    const under = { ...field, id: "under", y: 0.26 };
    const over = { ...field, id: "over", y: 0.14 };
    const moved = renderToStaticMarkup(<FieldCaption field={field} others={[field, under]} />);
    expect(moved).toContain("bottom:80%");
    expect(moved).not.toContain("top:");
    const squeezed = renderToStaticMarkup(<FieldCaption field={field} others={[over, field, under]} />);
    expect(squeezed).toContain("left:40%");
    expect(squeezed).toContain("top:20%");
  });

  const guide = { done: 1, total: 3, noun: "signed" as const, onNext: vi.fn(), onFinish: vi.fn() };
  const buttons = (tree: unknown): { children: unknown; onClick(): void }[] => {
    if (Array.isArray(tree)) return tree.flatMap(buttons);
    if (typeof tree !== "object" || tree === null || !("props" in tree)) return [];
    const element = tree as { type: unknown; props: { children?: unknown; onClick(): void } };
    return element.type === Button ? [element.props as { children: unknown; onClick(): void }] : buttons(element.props.children);
  };

  it("counts what is signed and leads to the next field", () => {
    const [next] = buttons(FieldCaption({ field, guide }));
    expect(next!.children).toBe("1 of 3 signed · Next field");
    next!.onClick();
    expect(guide.onNext).toHaveBeenCalled();
    expect(guide.onFinish).not.toHaveBeenCalled();
  });

  it("says when all are done and points to Finish", () => {
    const [finish] = buttons(FieldCaption({ field, guide: { ...guide, done: 3 } }));
    expect(finish!.children).toBe("All 3 signed · Go to Finish signing");
    finish!.onClick();
    expect(guide.onFinish).toHaveBeenCalled();
  });

  it("offers Change on a filled signature box only", () => {
    const signature: SignField = { ...field, type: "SIGNATURE" };
    const onChange = vi.fn();
    const filled = { fields: { f1: "on" }, signature: "data:image/png;base64,AAAA", initials: "" };
    const change = buttons(FieldCaption({ field: signature, guide, answers: filled, onChange }))[1]!;
    change.onClick();
    expect(onChange).toHaveBeenCalled();
    expect(buttons(FieldCaption({ field: signature, guide, answers: { ...filled, fields: {} }, onChange }))).toHaveLength(1);
    expect(buttons(FieldCaption({ field, guide, answers: { ...filled, fields: { f1: "typed" } }, onChange }))).toHaveLength(1);
  });

  it("goes above a box near the foot of the page, so the buttons stay on it", () => {
    const html = renderToStaticMarkup(<FieldCaption field={{ ...field, y: 0.85 }} guide={guide} />);
    expect(Number(/;?bottom:([0-9.]+)%/.exec(html)?.[1])).toBeCloseTo(15);
    expect(html).not.toContain("top:");
  });

  const phone = { width: 358, height: 507 };
  const styleOf = (html: string) => /class="sgn-caption" style="([^"]*)"/.exec(html)?.[1] ?? "";

  it("keeps clear of the next signature line on a phone's page, going above instead", () => {
    const next = { ...field, id: "next", y: 0.35 };
    const html = renderToStaticMarkup(<FieldCaption field={field} others={[field, next]} shown={phone} />);
    expect(styleOf(html)).toContain("bottom:80%");
    expect(styleOf(html)).not.toContain("top:");
  });

  it("does not go beside a box with less than 180px of room, and covers no other box", () => {
    const box = { ...field, x: 0.3 };
    const over = { ...box, id: "over", y: 0.1 };
    const under = { ...box, id: "under", y: 0.3 };
    const style = styleOf(renderToStaticMarkup(<FieldCaption field={box} others={[over, box, under]} shown={phone} />));
    expect(style).toContain("left:30%");
    expect(Number(/top:([0-9.]+)%/.exec(style)?.[1])).toBeCloseTo(35);
  });

  it("says the last field is the last one instead of offering a Next field that goes nowhere", () => {
    const one = { ...guide, done: 2 };
    const empty = { fields: { f1: "" }, signature: "", initials: "" };
    const html = renderToStaticMarkup(<FieldCaption field={{ ...field, required: true }} guide={one} answers={empty} />);
    expect(html).toContain("2 of 3 signed · This is the last one");
    expect(html).not.toContain("Next field");
    // On a field already filled, the button still leads to the one left.
    const done = { fields: { f1: "typed" }, signature: "", initials: "" };
    expect(renderToStaticMarkup(<FieldCaption field={{ ...field, required: true }} guide={one} answers={done} />)).toContain("Next field");
  });

  it("places a filled box's guide by its measured size, so it clears a box right next to it", () => {
    const box: SignField = { ...field, type: "SIGNATURE" };
    const next = { ...box, id: "next", x: 0.75, y: 0.26, width: 0.2 };
    const filled = { fields: { f1: "on" }, signature: "data:image/png;base64,AAAA", initials: "" };
    const place = (own?: { width: number; height: number }) =>
      styleOf(
        renderToStaticMarkup(
          <FieldCaption field={box} others={[box, next]} shown={phone} own={own} problem="ZZ UX TEST problem with this box." guide={guide} answers={filled} onChange={vi.fn()} />,
        ),
      );
    // The estimate is too narrow to see the neighbour, which the drawn guide would cover.
    expect(place()).toContain("top:25%");
    const style = place({ width: 300, height: 80 });
    expect(style).toContain("bottom:80%");
    expect(style).not.toContain("top:");
  });
});
