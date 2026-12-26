import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { GeneratedMoreMenu } from "./GeneratedMoreMenu";

// The menu is shut until clicked, so it is drawn open here.
vi.mock("@/components/ui", () => ({
  Button: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  ButtonLink: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
  MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => children(() => undefined),
}));
vi.mock("./ArchiveToggleForm", () => ({ ArchiveToggleForm: () => <button>Archive</button> }));
vi.mock("./RenameDialog", () => ({ RenameDialog: () => null }));
vi.mock("./DeleteDocumentDialog", () => ({ DeleteDocumentDialog: () => null }));

const render = (archived: boolean, canDelete: boolean, sendAgainHref: string | null = null) =>
  renderToStaticMarkup(
    <GeneratedMoreMenu documentId="d1" title="ZZ UX TEST Letter" archived={archived} finalizedNote={null} sendAgainHref={sendAgainHref} vaultDocumentId={null} canDelete={canDelete} deleteBlocker={null} />,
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

  it("offers to send a signed document again, and says nothing of it for others", () => {
    expect(render(false, true, "/documents/esigning/new?generated=d1")).toContain('<a href="/documents/esigning/new?generated=d1">Send again for signing</a>');
    expect(render(false, true)).not.toContain("Send again");
  });

  // Regression: a made draft in Generate documents had no way to its details and envelopes.
  it("leads to the details and envelopes from a page without them", () => {
    const menu = (detailsHref?: string) => renderToStaticMarkup(<GeneratedMoreMenu documentId="d1" title="ZZ" archived={false} finalizedNote={null} sendAgainHref={null} detailsHref={detailsHref} vaultDocumentId={null} canDelete={false} deleteBlocker={null} />);
    expect(menu("/documents/generated/d1?comments=1")).toContain('<a href="/documents/generated/d1?comments=1">Details and envelopes</a>');
    expect(menu()).not.toContain("Details and envelopes");
  });
});
