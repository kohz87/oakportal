import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormUploadedFile } from "./PublicFormUploadedFile";

const upload = { uploadId: "up-1", fieldKey: "bizfile", fileId: "file-1", name: "Annual return.pdf", sizeBytes: 2202009 };

function html(): string {
  return renderToStaticMarkup(
    <PublicFormUploadedFile upload={upload} removeUrl="/f/abc/remove-file" formKey="pf-bizfile" />,
  );
}

describe("PublicFormUploadedFile", () => {
  it("shows the name and the size", () => {
    const out = html();
    expect(out).toContain("Annual return.pdf");
    expect(out).toContain("2.1 MB");
  });

  it("posts the remove button to the remove route, without script", () => {
    const out = html();
    expect(out).toContain('name="removeUpload"');
    expect(out).toContain('value="up-1"');
    expect(out).toContain('formAction="/f/abc/remove-file"');
    expect(out).toContain("formNoValidate");
  });

  it("names the file on the button", () => {
    expect(html()).toContain('aria-label="Remove Annual return.pdf"');
  });
});
