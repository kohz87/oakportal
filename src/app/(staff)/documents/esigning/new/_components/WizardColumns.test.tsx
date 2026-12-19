import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WizardColumns } from "./WizardColumns";

describe("WizardColumns", () => {
  it("puts the main stack first, then the side stack", () => {
    const html = renderToStaticMarkup(
      <WizardColumns main={<><i>Main A</i><i>Main B</i></>} side={<i>Side A</i>} />,
    );
    expect(html.indexOf("Main B")).toBeLessThan(html.indexOf("Side A"));
    expect(html).toContain('<div class="grow esg-col">');
    expect(html).toContain('<div class="side-col wiz-side esg-col-still">');
  });

  it("renders exactly one row, however many cards each side has", () => {
    const html = renderToStaticMarkup(
      <WizardColumns main={<><i>1</i><i>2</i><i>3</i></>} side={<><i>4</i><i>5</i></>} />,
    );
    expect(html.split('class="row"').length - 1).toBe(1);
  });

  it("stacks side cards with nothing between them", () => {
    const html = renderToStaticMarkup(
      <WizardColumns main={<i>Main</i>} side={<><i>Pinned</i><i>Someone else</i></>} />,
    );
    expect(html).toContain("<i>Pinned</i><i>Someone else</i>");
  });

  it("has no placeholder column", () => {
    const html = renderToStaticMarkup(<WizardColumns main={<i>Main</i>} side={null} />);
    expect(html).not.toContain("wiz-gap");
    expect(html).not.toContain("aria-hidden");
  });
});
