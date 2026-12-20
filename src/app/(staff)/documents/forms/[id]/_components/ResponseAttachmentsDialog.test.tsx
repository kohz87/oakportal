import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResponseAttachmentsDialog } from "./ResponseAttachmentsDialog";
import { TagPills } from "./TagPills";

describe("ResponseAttachmentsDialog", () => {
  it("lists the files as rows of a list (no bullets) with plain download links", () => {
    const html = renderToStaticMarkup(
      <ResponseAttachmentsDialog formId="f" submissionId="s" title="Mei" files={[{ uploadId: "u1", name: "passport.pdf", sizeText: "1 KB" }]} open onClose={() => undefined} />,
    );
    expect(html).toContain('<div class="list">');
    expect(html).toContain("attachment-row");
    expect(html).not.toContain("<ul");
    expect(html).toContain('href="/documents/forms/f/responses/s/files/u1"');
    expect(html).not.toContain('class="muted"');
  });
});

describe("TagPills", () => {
  it("says how many more tags there are with the app's muted class", () => {
    const html = renderToStaticMarkup(<TagPills tags={["a", "b", "c", "d"]} />);
    expect(html).toContain('class="mut"');
    expect(html).toContain("+1");
    expect(renderToStaticMarkup(<TagPills tags={[]} />)).toBe("");
  });
});
