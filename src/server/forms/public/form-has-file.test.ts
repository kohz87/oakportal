import { describe, expect, it } from "vitest";
import { formHasFile } from "./form-has-file";

describe("formHasFile", () => {
  it("is true only for a file with content", () => {
    const data = new FormData();
    data.set("answer:a", "x");
    data.set("file:b", new File([], "empty.pdf"));
    expect(formHasFile(data)).toBe(false);
    data.set("file:c", new File(["%PDF"], "doc.pdf"));
    expect(formHasFile(data)).toBe(true);
  });
});
