import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlankStepper } from "./BlankStepper";
import { ColourLegend } from "./ColourLegend";

const show = (blanks: number, leftBlank: string) => renderToStaticMarkup(<BlankStepper blanks={blanks} leftBlank={leftBlank} deadRefs={0} onNext={() => {}} />);

describe("how a document stands, in the head of its page", () => {
  it("tells what is left blank beside the blanks that have to be filled, and counts it as none", () => {
    expect(show(0, "Director address")).toMatch(/Nothing missing.*Left blank: Director address/);
    expect(show(2, "Director address")).toMatch(/2 to fill in.*Next blank.*Left blank: Director address/);
    expect(show(0, "")).not.toContain("Left blank");
  });

  it("never says that nothing is missing while somebody has to be chosen or a resolution has no words", () => {
    const html = renderToStaticMarkup(<BlankStepper blanks={0} needs={["Choose who to list under Secretary.", "Another."]} leftBlank="" deadRefs={0} onNext={() => {}} />);
    expect(html).not.toContain("Nothing missing");
    expect(html).toContain("Still needed: Choose who to list under Secretary. And 1 more.");
  });

  // Regression: "Nothing missing" stood beside the orange boxes of a representative nobody can reach.
  it("says what is worth a look, in place of Nothing missing, though it stops nothing", () => {
    const html = renderToStaticMarkup(<BlankStepper blanks={0} toCheck={["ZZ Lim has no email or phone number. The letter can go without."]} leftBlank="" deadRefs={0} onNext={() => {}} />);
    expect(html).toMatch(/1 to check.*ZZ Lim has no email or phone number/);
    expect(html).not.toMatch(/Nothing missing|Not complete|Still needed/);
  });

  it("is not complete while something said above the document stops it, which is not said a second time", () => {
    const html = renderToStaticMarkup(<BlankStepper blanks={0} stopped leftBlank="" deadRefs={0} onNext={() => {}} />);
    expect(html).toContain("Not complete");
    expect(html).not.toMatch(/Nothing missing|Still needed/);
  });

  // Regression, 28 Dec 2026: "Next blank" stood beside "Nothing missing", and opened another document without a word.
  it("Next blank is there while this document has one; to another leads a button that names it", () => {
    const page = (blanks: number, nextDocument: { name: string; onGo: () => void } | null) => renderToStaticMarkup(<BlankStepper blanks={blanks} leftBlank="" deadRefs={0} nextDocument={nextDocument} onNext={() => {}} />);
    const other = { name: "ZZ Letter for ZZ Kopi", onGo: () => {} };
    expect(page(0, null)).not.toContain("<button");
    expect(page(0, other)).toMatch(/Nothing missing.*<button[^>]*>Go to ZZ Letter for ZZ Kopi<\/button>/);
    expect(page(0, other)).not.toContain("Next blank");
    expect(page(1, other)).toContain("Next blank");
    expect(page(1, other)).not.toContain("Go to");
  });

  it("the colours are said once, at the end of the toolbar, not beside the blanks", () => {
    expect(show(1, "")).not.toContain("Orange");
    expect(renderToStaticMarkup(<ColourLegend />)).toMatch(/Orange: to fill in\. Green: filled in\.<span class="live-own-note"> Violet line: your wording\./);
  });
});
