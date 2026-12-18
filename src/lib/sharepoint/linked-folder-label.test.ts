import { describe, expect, it } from "vitest";
import { linkedFolderLabel } from "./linked-folder-label";

const at = (path: string) => ({ name: "ZZ UX TEST Kopi", webUrl: "https://firm.sharepoint.example/sites/clients/Shared%20Documents/" + path });

describe("linkedFolderLabel", () => {
  it("reads from the clients folder down, keeping the folders between", () => {
    expect(linkedFolderLabel(at("Clients/ZZ%20Group/ZZ%20UX%20TEST%20Kopi"), "Clients")).toBe("Clients › ZZ Group › ZZ UX TEST Kopi");
    expect(linkedFolderLabel(at("Operations/0.%20ZZ%20Client%20Files/ZZ%20UX%20TEST%20Kopi"), "Operations/0. ZZ Client Files")).toBe("Operations › 0. ZZ Client Files › ZZ UX TEST Kopi");
  });

  it("is the folder's name when its address does not go through the clients folder, or cannot be read", () => {
    expect(linkedFolderLabel(at("ZZ%20Old/ZZ%20UX%20TEST%20Kopi"), "Ledgers")).toBe("ZZ UX TEST Kopi");
    expect(linkedFolderLabel({ name: "ZZ UX TEST Kopi", webUrl: null }, "Clients")).toBe("ZZ UX TEST Kopi");
  });
});
