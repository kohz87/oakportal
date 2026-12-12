import { describe, expect, it } from "vitest";
import { filedByNote } from "./filed-by-note";

describe("filedByNote", () => {
  it("says the client filed it, then keeps the note", () => {
    expect(filedByNote("CLIENT", null, "Receipt 123")).toBe("Filed by the client. Receipt 123");
  });

  it("says the client filed it when there is no note", () => {
    expect(filedByNote("CLIENT", null, undefined)).toBe("Filed by the client.");
  });

  it("names the outside firm, then keeps the note", () => {
    expect(filedByNote("EXTERNAL_PROVIDER", "Meranti Filing Services", "Receipt 123")).toBe(
      "Filed by an outside firm (Meranti Filing Services). Receipt 123",
    );
  });

  it("says an outside firm filed it when no firm name is set", () => {
    expect(filedByNote("EXTERNAL_PROVIDER", null, undefined)).toBe("Filed by an outside firm.");
  });

  it.each(["OAKCLOUD", "UNCONFIRMED", null])("leaves the note alone when the filer is %s, ignoring any provider name", (value) => {
    expect(filedByNote(value, "Meranti Filing Services", "Receipt 123")).toBe("Receipt 123");
    expect(filedByNote(value, null, undefined)).toBe(null);
  });
});
