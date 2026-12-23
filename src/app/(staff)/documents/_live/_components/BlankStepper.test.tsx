import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlankStepper } from "./BlankStepper";

const show = (blanks: number, leftBlank: string) => renderToStaticMarkup(<BlankStepper blanks={blanks} leftBlank={leftBlank} deadRefs={0} onNext={() => {}} />);

describe("the line above the text of a made document", () => {
  it("tells what is left blank beside the blanks that have to be filled, and counts it as none", () => {
    expect(show(0, "Director address")).toMatch(/No blanks.*Left blank: Director address/);
    expect(show(2, "Director address")).toMatch(/2 blanks.*Next blank.*Left blank: Director address/);
    expect(show(0, "")).not.toContain("Left blank");
  });

  it("says in one line what the colours and the violet line mean", () => {
    expect(show(1, "")).toContain("Orange: to fill in. Green: filled in. Violet line: your wording.");
  });
});
