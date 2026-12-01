import { describe, expect, it } from "vitest";
import { readableFileName } from "./readable-file-name";

const made = new Date("2026-12-01T03:00:00Z");

describe("readableFileName", () => {
  it("keeps a normal file name", () => {
    expect(readableFileName({ fileName: "Lease.pdf", category: "CONTRACTS", companyName: "Kopi Lane Holdings Pte. Ltd.", createdAt: made })).toBe("Lease.pdf");
  });
  it("builds a name from category, company and date for a code name", () => {
    const name = readableFileName({ fileName: "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf", category: "ACCOUNTS_PAYABLE", companyName: "Kopi Lane Holdings Pte. Ltd.", createdAt: made });
    expect(name).toBe("Accounts payable · Kopi Lane Holdings · 1 Dec 2026");
  });
  it("leaves out what is not known", () => {
    expect(readableFileName({ fileName: "39fa0ed35b1c4e0a9d7e0c2b1a3f4e5d.pdf", category: null, companyName: null, createdAt: made })).toBe("Document · 1 Dec 2026");
  });
});
