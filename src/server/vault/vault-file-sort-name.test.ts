import { describe, expect, it } from "vitest";
import { sortRows } from "@/lib/sort/sort-rows";
import { vaultFileSortName } from "./vault-file-sort-name";

const code = (n: number) => "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5" + n + ".pdf";
const at = new Date("2026-11-25T03:00:00Z");
const row = (id: string, originalFileName: string) => ({ id, fileName: code(Number(id)), originalFileName, category: null, createdAt: at });

describe("vaultFileSortName", () => {
  it("masks an ID number in the original name before building the name, as the list shows it", () => {
    expect(vaultFileSortName(row("1", "S1234567A scan.pdf"), null)).toBe("S••••567A scan.pdf");
  });
  it("gives equal names to originals that differ only in hidden digits, so ties keep their order", () => {
    const rows = [row("1", "S1234567A scan.pdf"), row("2", "S1999567A scan.pdf"), row("3", "Lease.pdf")];
    expect(vaultFileSortName(rows[0]!, null)).toBe(vaultFileSortName(rows[1]!, null));
    const asc = sortRows(rows, { key: "fileName", dir: "asc" } as never, (r) => vaultFileSortName(r, null));
    expect(asc.map((r) => r.id)).toEqual(["3", "1", "2"]);
    const desc = sortRows(rows, { key: "fileName", dir: "desc" } as never, (r) => vaultFileSortName(r, null));
    expect(desc.map((r) => r.id)).toEqual(["1", "2", "3"]);
  });
  it("uses the masked code check, so sort and display agree on when the original shows", () => {
    expect(vaultFileSortName({ ...row("1", "Lease.pdf"), fileName: "Plain name.pdf" }, null)).toBe("Plain name.pdf");
  });
});
