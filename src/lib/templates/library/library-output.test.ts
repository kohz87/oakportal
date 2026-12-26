import { describe, expect, it } from "vitest";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { LIBRARY_PRINT_DATA, LIBRARY_PRINT_SECTIONS, LIBRARY_PRINT_TEMPLATES } from "../../../../tests/helpers/library-print-sample";
import { partialMap } from "../partial-map";
import { renderTemplateHtml } from "../render-template-html";

// The stored snapshot was written by the code from before a library section had settings (26 Dec 2026). It must never be updated for a change to the library.
describe("templates that use library sections print and are stored as they were before a section had settings", () => {
  it.each(Object.entries(LIBRARY_PRINT_TEMPLATES))("%s", (_name, doc) => {
    expect(renderTemplateHtml({ contentJson: doc, data: LIBRARY_PRINT_DATA, partials: LIBRARY_PRINT_SECTIONS })).toMatchSnapshot("printed");
    expect(prepareTemplateWrite(doc, partialMap(LIBRARY_PRINT_SECTIONS))).toMatchSnapshot("stored");
  });

  it.each(LIBRARY_PRINT_SECTIONS.map((one) => [one.name, one.contentJson] as const))("the section %s on its own", (_name, doc) => {
    expect(prepareTemplateWrite(doc)).toMatchSnapshot("stored");
  });
});
