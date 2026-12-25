import { describe, expect, it } from "vitest";
import { companyFolderSearchTerm } from "./company-folder-search-term";
import { filingBackoffMs } from "../../server/sharepoint/filing/filing-backoff";
import { httpsUrlOrNull } from "./https-url-or-null";
import { fileNameLimit } from "./file-name-limit";
import { libraryPathLength } from "./library-path-length";
import { safeItemName } from "./safe-item-name";
import { signedFileName } from "../../server/sharepoint/filing/signed-file-name";
import { suffixedFileName } from "./suffixed-file-name";

describe("safeItemName", () => {
  it("keeps the whole company name and drops only what SharePoint refuses", () => {
    expect(safeItemName("ZZ Test Pte. Ltd.", "Company")).toBe("ZZ Test Pte. Ltd");
    expect(safeItemName("Smith & Sons #1 (O'Brien) Pte. Ltd.", "Company")).toBe("Smith & Sons #1 (O'Brien) Pte. Ltd");
    expect(safeItemName('A/B:C?D', "Company")).toBe("A-B-C-D");
  });
  it("never gives an empty or dotted name", () => {
    expect(safeItemName("...", "Company")).toBe("Company");
    expect(safeItemName("  ", "Company")).toBe("Company");
    expect(safeItemName("a".repeat(400), "Company")).toHaveLength(255);
  });
});

describe("safeItemName and the names SharePoint blocks", () => {
  it("changes CON, PRN, AUX, NUL, COM0-9 and LPT0-9 (alone or before an extension), desktop.ini, _vti_ and ~$ names, and nothing else", () => {
    for (const blocked of ["CON", "con", "PRN", "AUX", "NUL", "COM1", "com0", "LPT9", "desktop.ini", "Desktop.INI"]) {
      expect(safeItemName(blocked, "X")).toBe(blocked + "-");
    }
    // The part before the first dot is what counts, so the "-" goes right after it.
    expect(safeItemName("CON.pdf", "X")).toBe("CON-.pdf");
    expect(safeItemName("AUX. Holdings Pte. Ltd", "X")).toBe("AUX-. Holdings Pte. Ltd");
    expect(safeItemName("Report_vti_2026", "X")).toBe("Report_vti-2026");
    expect(safeItemName("~$budget.xlsx", "X")).toBe("~-budget.xlsx");
    for (const fine of ["Console", "COM10", "CONTRACT", "Auxiliary", "LPT", "Hello"]) expect(safeItemName(fine, "X")).toBe(fine);
  });

  it("cuts by whole characters: an emoji on the cut is dropped, not split, and the name can be used in a web address", () => {
    const name = safeItemName("a".repeat(254) + "😀😀", "X");
    expect(name).toBe("a".repeat(254));
    expect(() => encodeURIComponent(name)).not.toThrow();
    expect(safeItemName("ok" + "\uD83D" + "text", "X")).toBe("ok-text");
    expect(safeItemName("a".repeat(100), "X", 40)).toHaveLength(40);
  });
});

describe("the whole path stays under 400 characters", () => {
  const folder = (path: string, name: string) => ({ id: "f", name, webUrl: "", parentReference: { path: "/drives/d/root:" + path } });
  it("measures a folder's path inside the library, decoded", () => {
    expect(libraryPathLength(folder("/Clients/ZZ%20Test", "Signed documents"))).toBe("/Clients/ZZ Test/Signed documents".length);
    expect(libraryPathLength(folder("", "Clients"))).toBe("/Clients".length);
    expect(libraryPathLength({ id: "r", name: "root", webUrl: "" })).toBeNull();
  });
  it("leaves the file name what the folder path leaves of 400, never more than 255 and never less than 40", () => {
    expect(fileNameLimit(null)).toBe(255);
    expect(fileNameLimit(50)).toBe(255);
    expect(fileNameLimit(300)).toBe(99);
    expect(fileNameLimit(395)).toBe(40);
  });
  it("shortens the signed file name to what is left", () => {
    const name = signedFileName("x".repeat(300), fileNameLimit(300));
    expect(name.length + 8).toBeLessThanOrEqual(99);
    expect(name.endsWith(" (signed).pdf")).toBe(true);
  });
});

describe("companyFolderSearchTerm", () => {
  it("drops legal endings, as Oakcloud does", () => {
    expect(companyFolderSearchTerm("ZZ Test Pte. Ltd.")).toBe("ZZ Test");
    expect(companyFolderSearchTerm("Kopi Lane Holdings Private Limited")).toBe("Kopi Lane Holdings");
    expect(companyFolderSearchTerm("Ltd")).toBe("Ltd");
  });
});

describe("suffixedFileName", () => {
  it("adds (2), (3) before the extension and leaves attempt 1 alone", () => {
    expect(suffixedFileName("Deed (signed).pdf", 1)).toBe("Deed (signed).pdf");
    expect(suffixedFileName("Deed (signed).pdf", 2)).toBe("Deed (signed) (2).pdf");
    expect(suffixedFileName("noextension", 3)).toBe("noextension (3)");
  });
});

describe("httpsUrlOrNull", () => {
  it("links only https addresses", () => {
    expect(httpsUrlOrNull("https://firm.sharepoint.example/x")).toBe("https://firm.sharepoint.example/x");
    expect(httpsUrlOrNull("http://firm.sharepoint.example/x")).toBeNull();
    expect(httpsUrlOrNull("javascript:alert(1)")).toBeNull();
    expect(httpsUrlOrNull(null)).toBeNull();
  });
});

describe("filingBackoffMs", () => {
  it("doubles from a minute and stops at an hour", () => {
    expect([1, 2, 3].map(filingBackoffMs)).toEqual([60_000, 120_000, 240_000]);
    expect(filingBackoffMs(30)).toBe(3_600_000);
  });
});

describe("signedFileName", () => {
  it("adds (signed).pdf and keeps a very long title within 255 characters even with a clash suffix", () => {
    expect(signedFileName("Share transfer")).toBe("Share transfer (signed).pdf");
    expect(suffixedFileName(signedFileName("x".repeat(400)), 12).length).toBeLessThanOrEqual(255);
  });

  it("says that a document nobody signed was sent for reading, and keeps saying so when the title is cut", () => {
    expect(signedFileName("Fee table (sent for reading)")).toBe("Fee table (sent for reading).pdf");
    const long = signedFileName("x".repeat(400) + " (sent for reading)");
    expect(long.endsWith("x (sent for reading).pdf")).toBe(true);
    expect(suffixedFileName(long, 12).length).toBeLessThanOrEqual(255);
  });
});
