import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlankStepper } from "./BlankStepper";

const show = (blanks: number, leftBlank: string) => renderToStaticMarkup(<BlankStepper blanks={blanks} leftBlank={leftBlank} deadRefs={0} onNext={() => {}} />);

describe("the line above the text of a made document", () => {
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

  it("says in one line what the colours and the violet line mean", () => {
    expect(show(1, "")).toMatch(/Orange: to fill in\. Green: filled in\.<span class="live-own-note"> Violet line: your wording\./);
  });
});
