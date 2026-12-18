import { describe, expect, it } from "vitest";
import { folderAddress } from "./folder-address";

describe("folderAddress", () => {
  it("reads an encoded and a plain address the same, without regard to case or a closing slash", () => {
    expect(folderAddress("https://firm.sharepoint.example/Clients/ZZ%20Kopi/")).toBe(folderAddress("https://firm.sharepoint.example/clients/zz kopi"));
  });

  it("does not count a folder whose name only starts the same as inside", () => {
    expect(folderAddress("https://firm.sharepoint.example/Clients/ZZ 2").startsWith(folderAddress("https://firm.sharepoint.example/Clients/ZZ"))).toBe(false);
  });

  it("keeps an address it cannot decode", () => {
    expect(folderAddress("https://firm.sharepoint.example/100%")).toBe("https://firm.sharepoint.example/100%/");
  });
});
