import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VaultNoAiNotice } from "./VaultNoAiNotice";

describe("VaultNoAiNotice", () => {
  it("says plainly that nothing is read and links to the connector settings", () => {
    const html = renderToStaticMarkup(<VaultNoAiNotice place="list" />);
    expect(html).toContain("No AI connector is set up.");
    expect(html).toContain("not read automatically");
    expect(html).toContain('href="/setup/connectors"');
  });
  it("says a default is needed when several AI connectors are on and none is the default", () => {
    const html = renderToStaticMarkup(<VaultNoAiNotice place="list" needsDefault />);
    expect(html).toContain("none is the default");
    expect(html).toContain("Make default");
    expect(html).not.toContain("No AI connector is set up.");
  });
  it("words the document and upload pages for what is there", () => {
    expect(renderToStaticMarkup(<VaultNoAiNotice place="document" />)).toContain("Nothing was read from this file");
    expect(renderToStaticMarkup(<VaultNoAiNotice place="upload" />)).toContain("stored as they are");
  });
});
