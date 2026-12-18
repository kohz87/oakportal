import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { FolderCandidates } from "@/server/sharepoint/company-folder-types";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { SuggestedFolders } from "./SuggestedFolders";

const found: FolderCandidates = {
  searchTerm: "ZZ UX TEST Kopi",
  hasClientsFolder: true,
  clientsName: "Clients",
  choices: [
    { id: "f1", name: "ZZ UX TEST Kopi Pte. Ltd.", webUrl: "https://example.com/f1" },
    { id: "f2", name: "ZZ UX TEST Kopi (old)", webUrl: "https://example.com/f2" },
  ],
  linkedFolderId: "f2",
  suggestedExists: false,
  newFolderName: "ZZ UX TEST Kopi",
};

// The suggested folders: a Link per folder (Linked for the one in use) and a Create button only when that folder is not there yet.
describe("SuggestedFolders", () => {
  it("does not offer to create a folder that is already there", () => {
    const html = renderToStaticMarkup(<SuggestedFolders found={{ ...found, suggestedExists: true }} pending={false} onLink={() => undefined} onCreate={() => undefined} />);
    expect(html).not.toContain("Create Clients");
  });

  it("offers Create Clients › name, and calls onCreate when pressed", () => {
    const onCreate = vi.fn();
    const html = renderToStaticMarkup(<SuggestedFolders found={found} pending={false} onLink={() => undefined} onCreate={onCreate} />);
    expect(html).toContain("Create Clients › ZZ UX TEST Kopi");
    const button = findElements(SuggestedFolders({ found, pending: false, onLink: () => undefined, onCreate }), (el) => el.props.variant === "primary")[0];
    button!.props.onClick();
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("shows the linked folder as Linked and disabled", () => {
    const html = renderToStaticMarkup(<SuggestedFolders found={found} pending={false} onLink={() => undefined} onCreate={() => undefined} />);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(<[^>]+>)*Linked/);
  });

  it("says plainly that there is no clients folder yet, and offers to make the company's folder", () => {
    const none = { ...found, hasClientsFolder: false, choices: [], linkedFolderId: null };
    const html = renderToStaticMarkup(<SuggestedFolders found={none} pending={false} onLink={() => undefined} onCreate={() => undefined} />);
    expect(html).toContain("There is no Clients folder in SharePoint yet.");
    expect(html).not.toContain("No folder found.");
    expect(html).toContain("Create Clients › ZZ UX TEST Kopi");
  });
});
