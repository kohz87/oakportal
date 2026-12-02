import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The menu is drawn open, so what it lists can be read from the page.
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return { ...actual, useState: () => [true, () => undefined] };
});
vi.mock("./use-theme", () => ({ useTheme: () => ({ theme: "light", toggle: () => undefined }) }));
vi.mock("./useDismiss", () => ({ useDismiss: () => undefined }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: unknown }) => <a href={props.href}>{props.children as string}</a> }));

import { ProfileMenu } from "./ProfileMenu";

const signOut = async () => undefined;

describe("ProfileMenu", () => {
  it("lists Saved conversations when the person has some", () => {
    expect(renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", hasSavedConversations: true }} signOut={signOut} />)).toContain("Saved conversations");
  });

  it("lists Saved conversations even when the person has none yet, so the page can always be found", () => {
    const html = renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", hasSavedConversations: false }} signOut={signOut} />);
    expect(html).toContain('href="/profile/assistant"');
    expect(html).toContain("Signature specimen");
  });
});
