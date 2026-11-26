import { describe, expect, it } from "vitest";
import { buildClientFolderPath } from "./build-client-folder-path";
import { chunkRanges } from "./chunk-ranges";
import { driveItemPath } from "./drive-item-path";
import { joinDrivePath } from "./join-drive-path";
import { sanitizeFolderName } from "./sanitize-folder-name";

describe("sanitizeFolderName", () => {
  it("removes characters SharePoint refuses and tidies spaces", () => {
    expect(sanitizeFolderName("Kopi Lane: Holdings/Pte?")).toBe("Kopi Lane Holdings Pte");
    expect(sanitizeFolderName("  Harbourline   Logistics  ")).toBe("Harbourline Logistics");
  });

  it("drops trailing dots", () => {
    expect(sanitizeFolderName("Mei Ling Tan.")).toBe("Mei Ling Tan");
  });

  it("renames reserved names", () => {
    expect(sanitizeFolderName("forms")).toBe("forms (client)");
    expect(sanitizeFolderName("_vti_history")).toBe("_vti_history (client)");
  });

  it("refuses a name with nothing usable left", () => {
    expect(() => sanitizeFolderName("  ")).toThrow();
    expect(() => sanitizeFolderName("..")).toThrow();
    expect(() => sanitizeFolderName('"*:<>?')).toThrow();
  });

  it("caps the length at 120 characters", () => {
    expect(sanitizeFolderName("a".repeat(300)).length).toBe(120);
  });
});

describe("client folder paths", () => {
  it("builds Clients/<company>/<subfolders>", () => {
    expect(buildClientFolderPath("Harbourline Logistics Pte Ltd", ["2026"])).toEqual([
      "Clients",
      "Harbourline Logistics Pte Ltd",
      "2026",
    ]);
  });

  it("puts the file name last, sanitised", () => {
    expect(joinDrivePath(["Clients", "Kopi Lane Holdings"], "Form: C.pdf")).toEqual([
      "Clients",
      "Kopi Lane Holdings",
      "Form C.pdf",
    ]);
  });
});

describe("driveItemPath", () => {
  it("encodes each segment and addresses the library root when there are none", () => {
    expect(driveItemPath("b!abc", ["Clients", "Kopi Lane"], "/children")).toBe(
      "/drives/b!abc/root:/Clients/Kopi%20Lane:/children",
    );
    expect(driveItemPath("b!abc", [], "/children")).toBe("/drives/b!abc/root/children");
  });
});

describe("chunkRanges", () => {
  const unit = 320 * 1024;

  it("splits into fragments with an inclusive last byte and a shorter last fragment", () => {
    const ranges = chunkRanges(unit * 3 + 5, unit);
    expect(ranges).toHaveLength(4);
    expect(ranges[0]).toEqual({ start: 0, end: unit - 1 });
    expect(ranges[3]).toEqual({ start: unit * 3, end: unit * 3 + 4 });
  });

  it("refuses a fragment that is not a multiple of 320 KiB", () => {
    expect(() => chunkRanges(1000, 100_000)).toThrow(RangeError);
  });

  it("refuses a fragment of 60 MiB or more", () => {
    expect(() => chunkRanges(1000, 60 * 1024 * 1024)).toThrow(RangeError);
  });

  it("refuses an empty file", () => {
    expect(() => chunkRanges(0, unit)).toThrow(RangeError);
  });
});
