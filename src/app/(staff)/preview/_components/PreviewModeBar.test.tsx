import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PreviewModeBar } from "./PreviewModeBar";

const back = "/documents/forms/form_1/builder?tab=builder";

describe("PreviewModeBar", () => {
  it("shows a Computer and a Phone link", () => {
    const html = renderToStaticMarkup(<PreviewModeBar formId="form_1" view="computer" back={back} />);
    expect(html).toContain(">Computer</a>");
    expect(html).toContain(">Phone</a>");
    expect(html).toContain('href="/preview/form/form_1?view=phone&amp;back=');
  });

  it("marks only the current view as the current page", () => {
    const html = renderToStaticMarkup(<PreviewModeBar formId="form_1" view="phone" back={back} />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('class="on" aria-current="page"');
  });

  it("keeps the back address in both links", () => {
    const html = renderToStaticMarkup(<PreviewModeBar formId="form_1" view="computer" back={back} />);
    expect(html.match(/back=%2Fdocuments%2Fforms%2Fform_1%2Fbuilder%3Ftab%3Dbuilder/g)).toHaveLength(2);
  });

  it("leaves the back address out when there is none", () => {
    expect(renderToStaticMarkup(<PreviewModeBar formId="form_1" view="computer" back="" />)).not.toContain("back=");
  });
});
