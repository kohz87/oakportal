import { describe, expect, it } from "vitest";
import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";
import { idBoxNote } from "./id-box-note";

describe("idBoxNote", () => {
  it("gives the check-letter reason for a wrong letter", () => {
    expect(idBoxNote("S1234567A", true)).toBe(ID_NUMBER_MESSAGE["check-letter"]);
    expect(idBoxNote(" s1234567a ", true)).toBe(ID_NUMBER_MESSAGE["check-letter"]);
  });
  it("says nothing for a right number, a partly typed one, an empty box or a question that takes any passport", () => {
    expect(idBoxNote("S1234567D", true)).toBeNull();
    expect(idBoxNote("S12345", true)).toBeNull();
    expect(idBoxNote("", true)).toBeNull();
    expect(idBoxNote("S1234567A", false)).toBeNull();
  });
});
