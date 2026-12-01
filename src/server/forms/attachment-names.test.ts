import { describe, expect, it } from "vitest";
import { attachmentNames } from "./attachment-names";

const label = (key: string | null) => (key === "passport" ? "Passport copy" : null);

describe("attachmentNames", () => {
  it("puts the question in front of the file name", () => {
    const names = attachmentNames([{ uploadId: "u1", fieldKey: "passport", fileName: "scan.pdf" }], label);
    expect(names.get("u1")).toBe("Passport copy · scan.pdf");
  });
  it("numbers files that would otherwise read the same", () => {
    const names = attachmentNames(
      [
        { uploadId: "u1", fieldKey: "passport", fileName: "Image.jpg" },
        { uploadId: "u2", fieldKey: "passport", fileName: "Image.jpg" },
        { uploadId: "u3", fieldKey: null, fileName: "Image.jpg" },
      ],
      label,
    );
    expect(names.get("u1")).toBe("Passport copy · Image.jpg (1)");
    expect(names.get("u2")).toBe("Passport copy · Image.jpg (2)");
    expect(names.get("u3")).toBe("Image.jpg");
  });
});
