import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Pager, PathCrumbs } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { SharePointNoFolder } from "./SharePointNoFolder";
import { SharePointPicker } from "./SharePointPicker";
import { listSharePointFolderAction } from "../actions/list-sharepoint-folder-action";
import type { PickerListing } from "@/server/sharepoint/picker/list-picker-folder";

// A fake SharePoint connector: the company's folder holds two year folders and two PDFs. No network is used.
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("../actions/list-sharepoint-folder-action", () => ({ listSharePointFolderAction: vi.fn() }));
vi.mock("../actions/search-sharepoint-folder-action", () => ({ searchSharePointFolderAction: vi.fn() }));
vi.mock("../../../../companies/[id]/_components/documents/LinkFolderButton", () => ({
  LinkFolderButton: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

const listing: PickerListing = {
  folder: { id: "mine", name: "ZZ UX TEST Pte Ltd" },
  trail: [
    { id: "root", name: "ZZ Shared – Documents", plain: true },
    { id: "clients", name: "Clients", plain: false },
    { id: "mine", name: "ZZ UX TEST Pte Ltd", plain: false },
  ],
  total: 4,
  page: 1,
  pageSize: 10,
  entries: [
    { id: "f2025", name: "2025", kind: "folder", size: null },
    { id: "f2026", name: "2026", kind: "folder", size: null },
    { id: "p1", name: "ZZ UX TEST resolution.pdf", kind: "pdf", size: 1000 },
    { id: "p2", name: "ZZ UX TEST consent.pdf", kind: "pdf", size: 1000 },
  ],
  truncated: false,
};
const css = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8").replace(/\s+/g, "");

describe("SharePointPicker layout", () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  // Calls the picker as a function. Its effects run once; a second call, after the answer, gives the tree to render.
  const call = (props: Partial<Parameters<typeof SharePointPicker>[0]> = {}) => {
    slots.next = 0;
    return SharePointPicker({ envelopeId: null, companyId: "c1", busy: false, canLinkFolder: true, addedSourceIds: new Set<string>(), onAdd: () => undefined, ...props } as Parameters<typeof SharePointPicker>[0]);
  };
  const renderAfterAnswer = async (props: Partial<Parameters<typeof SharePointPicker>[0]> = {}) => {
    call(props);
    await settle();
    return renderToStaticMarkup(call(props));
  };

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(listSharePointFolderAction).mockResolvedValue({ ok: true, listing });
  });

  it("draws the app's search input under the folder path", async () => {
    const html = await renderAfterAnswer();
    expect(html).toMatch(/class="filter search-field"/);
    expect(html).toContain('type="search"');
    expect(html).toContain('aria-label="Search this folder and everything in it"');
    expect(html).toContain("ZZ UX TEST Pte Ltd");
    expect(html).not.toContain('class="mono"');
    expect(html).toContain('aria-label="Folder path"');
    expect(html).toContain('aria-current="page">ZZ UX TEST Pte Ltd');
    expect(html).not.toContain(">Back<");
  });

  it("gives each PDF Add, or Added once it is in the envelope, with no tick boxes and no bulk button", async () => {
    const html = await renderAfterAnswer({ addedSourceIds: new Set(["p2"]) });
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain("Add selected");
    expect(html.match(/>Added</g)).toHaveLength(1);
    expect(html.match(/>Add</g)).toHaveLength(1);
  });

  it("asks for another page of the same folder without its path", async () => {
    vi.mocked(listSharePointFolderAction).mockResolvedValue({ ok: true, listing: { ...listing, total: 25 } });
    await renderAfterAnswer();
    findElements(call(), (element) => element.type === Pager)[0]!.props.onPage(2);
    call();
    await settle();
    expect(vi.mocked(listSharePointFolderAction).mock.calls.at(-1)).toEqual([null, "c1", undefined, 2, false]);
  });

  it("opens a part of the path when it is chosen", async () => {
    await renderAfterAnswer();
    const crumbs = findElements(call(), (element) => element.type === PathCrumbs)[0]!;
    crumbs.props.onJump("clients", 1);
    call();
    await settle();
    expect(vi.mocked(listSharePointFolderAction).mock.calls.at(-1)).toEqual([null, "c1", "clients", 1, true]);
  });

  it("pins the search input's size rules in the stylesheet", () => {
    expect(css).toMatch(/\.filter\{[^}]*height:38px/);
    expect(css).toMatch(/\.filter\{[^}]*max-width:360px/);
    expect(css).toContain(".modal>.filter,.drawer>.filter,.card>.filter,.list>.filter,.stack>.filter{flex:0 0 auto}".replace(/\s+/g, ""));
  });

  it("shows a calm notice and no search while the company has no folder linked", async () => {
    vi.mocked(listSharePointFolderAction).mockResolvedValue({ ok: true, listing: null });
    const html = await renderAfterAnswer();
    expect(html).toContain("No SharePoint folder linked yet");
    expect(html).not.toContain('type="search"');
    expect(html).not.toContain("Search this folder");
    const asked = await renderAfterAnswer({ canLinkFolder: false });
    expect(asked).toContain("Ask someone who can edit companies");
  });

  it("reloads the folder once a folder is linked, without leaving the wizard", async () => {
    vi.mocked(listSharePointFolderAction).mockResolvedValue({ ok: true, listing: null });
    call();
    await settle();
    const link = findElements(call(), (element) => element.type === SharePointNoFolder)[0]!;
    vi.mocked(listSharePointFolderAction).mockResolvedValue({ ok: true, listing });
    link.props.onLinked();
    // The next render asks again; the one after the answer shows the folder.
    const html = await renderAfterAnswer();
    expect(html).toContain("ZZ UX TEST resolution.pdf");
    expect(listSharePointFolderAction).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("writes the picker and the notice side by side to look at", async () => {
    const picker = await renderAfterAnswer();
    const notice = renderToStaticMarkup(<SharePointNoFolder companyId="c1" canLinkFolder onLinked={() => undefined} />);
    mkdirSync("tests/output", { recursive: true });
    const file = "tests/output/esigning-sharepoint-tab.html";
    writeFileSync(
      file,
      `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>E-signing: SharePoint tab (fake connector)</title>
<link rel="stylesheet" href="../../src/styles/index.css">
</head>
<body>
<section class="card"><h2>Linked folder</h2>${picker}</section>
<section class="card"><h2>No folder linked</h2>${notice}</section>
</body>
</html>
`,
    );
    expect(existsSync(file)).toBe(true);
  });

  it("shows only that it is looking until the first answer, then says when SharePoint cannot be reached", async () => {
    const first = renderToStaticMarkup(call());
    expect(first).toContain("Looking in SharePoint…");
    expect(first).not.toContain('type="search"');
    expect(first).not.toContain("Folder path");
    slots.values.length = 0;
    vi.mocked(listSharePointFolderAction).mockRejectedValue(new Error("offline"));
    expect(await renderAfterAnswer()).toContain("SharePoint could not be reached. Try again.");
  });

  it("asks again from Try again after SharePoint could not be reached", async () => {
    vi.mocked(listSharePointFolderAction).mockRejectedValueOnce(new Error("offline"));
    call();
    await settle();
    const again = findElements(call(), (element) => element.props.children === "Try again")[0]!;
    again.props.onClick();
    const html = await renderAfterAnswer();
    expect(html).toContain("ZZ UX TEST resolution.pdf");
    expect(html).not.toContain("Try again");
    expect(listSharePointFolderAction).toHaveBeenCalledTimes(2);
  });
});
