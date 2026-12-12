import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UploadFailures } from "./UploadFailures";

describe("UploadFailures", () => {
  it("renders nothing when no file failed", () => {
    expect(renderToStaticMarkup(<UploadFailures lines={[]} />)).toBe("");
  });

  it("renders each line in its own paragraph", () => {
    const html = renderToStaticMarkup(<UploadFailures lines={["a.docx: not a PDF.", "b.pdf: over 25 MB."]} />);
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/<p class="form-error">a\.docx: not a PDF\.<\/p>/);
    expect(html).toMatch(/<p class="form-error">b\.pdf: over 25 MB\.<\/p>/);
  });
});
