import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SharePointScopeNote } from "./SharePointScopeNote";

// With no company the list is everything in the clients folder, and the note says so with the count.
describe("SharePointScopeNote", () => {
  it("names the folder and gives the count of one folder", () => {
    const html = renderToStaticMarkup(<SharePointScopeNote folderName="ZZ Clients" entries={[{ kind: "folder" }]} total={1} />);
    expect(html).toContain("No company chosen: showing the folders and PDFs in ZZ Clients. 1 folder.");
  });

  it("names the folders and PDFs when all of them are on screen, and only the total when they are not", () => {
    const some = [{ kind: "folder" as const }, { kind: "folder" as const }, { kind: "pdf" as const }];
    expect(renderToStaticMarkup(<SharePointScopeNote folderName="ZZ Clients" entries={some} total={3} />)).toContain("2 folders, 1 PDF.");
    expect(renderToStaticMarkup(<SharePointScopeNote folderName="ZZ Clients" entries={some} total={453} />)).toContain("453 items.");
  });

  it("leaves the count out when the folder is empty (the empty box says it)", () => {
    const html = renderToStaticMarkup(<SharePointScopeNote folderName="ZZ Clients" entries={[]} total={0} />);
    expect(html).toContain("No company chosen: showing the folders and PDFs in ZZ Clients.");
    expect(html).not.toContain("Nothing here");
  });
});
