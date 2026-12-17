import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { GeneratedMoreMenu } from "./GeneratedMoreMenu";

// The menu is shut until clicked, so it is drawn open here.
vi.mock("@/components/ui", () => ({
  Button: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => children(() => undefined),
}));
vi.mock("./ArchiveToggleForm", () => ({ ArchiveToggleForm: () => <button>Archive</button> }));
vi.mock("./RenameDialog", () => ({ RenameDialog: () => null }));
vi.mock("./DeleteDocumentDialog", () => ({ DeleteDocumentDialog: () => null }));

const render = (archived: boolean, canDelete: boolean) =>
  renderToStaticMarkup(
    <GeneratedMoreMenu documentId="d1" title="ZZ UX TEST Letter" archived={archived} finalizedNote={null} vaultDocumentId={null} canDelete={canDelete} deleteBlocker={null} />,
  );

describe("GeneratedMoreMenu", () => {
  it("offers Delete only to someone who may delete", () => {
    expect(render(false, true)).toContain(">Delete<");
    expect(render(false, false)).not.toContain(">Delete<");
  });

  it("has Rename and Delete, but no Archive, on an archived document", () => {
    const html = render(true, true);
    expect(html).toContain(">Rename<");
    expect(html).toContain(">Delete<");
    expect(html).not.toContain(">Archive<");
    expect(render(false, true)).toContain(">Archive<");
  });
});
