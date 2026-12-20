import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { storedValueText } from "./stored-value-text";

const member = (type: string) => ({ key: "k", type, options: {}, validation: {} }) as unknown as FormField;

describe("storedValueText", () => {
  it("shows a stored file as a count, a drawn signature as Signed, and nothing for an empty slot", () => {
    expect(storedValueText(["id"], member("FILE_UPLOAD"), [])).toBe("1 file");
    expect(storedValueText("file-id", member("FILE_UPLOAD"), [])).toBe("1 file");
    expect(storedValueText("data:image/png;base64,AAAA", member("SIGNATURE"), [])).toBe("Signed");
    expect(storedValueText("", member("SIGNATURE"), [])).toBe("");
  });
  it("shows other values as plain text", () => {
    expect(storedValueText("Acme Test Pte Ltd", member("COMPANY_NAME_CHECK"), [])).toBe("Acme Test Pte Ltd");
  });
});
