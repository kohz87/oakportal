import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FolderManageButtons", () => ({ FolderManageButtons: (props: { ready: boolean }) => <span>{props.ready ? "manage" : "unlink only"}</span> }));
vi.mock("./LinkFolderButton", () => ({ LinkFolderButton: (props: { label: string }) => <button>{props.label}</button> }));

import { SharePointFolderCard } from "./SharePointFolderCard";

const base = { companyId: "co1", clientsFolder: "Clients", treasury: 1, corporateSecretarial: 2, generated: 3, signed: 0 };
const folder = { name: "ZZ Test", url: "https://firm.sharepoint.example/Clients/ZZ%20Test", checked: "8 Dec 2026, 10:00" };

describe("SharePointFolderCard", () => {
  it("offers Link a folder when SharePoint is set up and the person may edit", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready canEdit />);
    expect(html).toContain("Link a folder");
    expect(html).not.toContain("disabled");
  });

  it("gives SharePoint being off as the reason Link a folder is disabled", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready={false} canEdit />);
    expect(html).toContain("aria-disabled");
    expect(html).toContain("SharePoint is switched off");
    expect(html).not.toContain("Needs the");
  });

  it("gives the missing permission as the reason, even when SharePoint is also off", () => {
    for (const ready of [true, false]) {
      const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready={ready} canEdit={false} />);
      expect(html).toContain("aria-disabled");
      expect(html).toContain("You can&#x27;t change this company");
      expect(html).not.toContain("SharePoint is switched off");
    }
  });

  it("shows the linked folder as a link with its checked time, and the buttons only for an editor", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={folder} ready canEdit />);
    expect(html).toContain('href="https://firm.sharepoint.example/Clients/ZZ%20Test"');
    expect(html).toContain("Clients › ZZ Test");
    expect(html).toContain("Checked 8 Dec 2026, 10:00");
    expect(html).toContain("manage");
    expect(renderToStaticMarkup(<SharePointFolderCard {...base} folder={folder} ready canEdit={false} />)).not.toContain("manage");
  });

  it("reads the path from the clients folder setting, with the folders between", () => {
    const nested = { ...folder, name: "ZZ Test", url: "https://firm.sharepoint.example/sites/zz/Shared%20Documents/0.%20ZZ%20Client%20Files/ZZ%20Group/ZZ%20Test" };
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} clientsFolder="0. ZZ Client Files" folder={nested} ready canEdit />);
    expect(html).toContain("0. ZZ Client Files › ZZ Group › ZZ Test");
  });

  it("shows a linked folder as plain text, with a note and Unlink only, while SharePoint is switched off", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={folder} ready={false} canEdit />);
    expect(html).toContain("Clients › ZZ Test");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("Checked");
    expect(html).toContain("SharePoint is switched off");
    expect(html).toContain("unlink only");
    expect(html).not.toContain("manage");
  });

  it("says in a whole sentence that no folder is linked, and where files go", () => {
    const on = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready canEdit />);
    expect(on).toContain("No folder linked yet. Signed copies are saved under Ad hoc signing.");
    const off = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready={false} canEdit />);
    expect(off).toContain("No folder linked yet. Files are kept in Oakportal only.");
    expect(on + off).not.toContain("also saved to");
    expect(renderToStaticMarkup(<SharePointFolderCard {...base} folder={folder} ready canEdit />)).toContain("Files here are also saved to");
  });

  it("shows the name alone, without a link, when the stored address is not https", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={{ ...folder, url: null }} ready canEdit={false} />);
    expect(html).toContain("ZZ Test");
    expect(html).not.toContain("<a ");
  });

  it("lists the file counts only when a folder is linked, as Treasury, Corporate secretarial, Generated and Signed documents", () => {
    const none = renderToStaticMarkup(<SharePointFolderCard {...base} folder={null} ready canEdit />);
    expect(none).not.toMatch(/\d+ files?/);
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} folder={folder} ready canEdit />);
    const order = ["Treasury", "Corporate secretarial", "Generated", "Signed documents"].map((t) => html.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain("Statements");
    expect(html).toMatch(/Treasury[\s\S]*?1 file</);
    expect(html).toMatch(/Generated[\s\S]*?3 files/);
  });

  it("shows no Generated row when its count is not known", () => {
    const html = renderToStaticMarkup(<SharePointFolderCard {...base} generated={null} folder={folder} ready canEdit />);
    expect(html).not.toContain("Generated");
    expect(html).toContain("Corporate secretarial");
  });
});
