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

  it("leaves Saved conversations out when the person has none", () => {
    const html = renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", hasSavedConversations: false }} signOut={signOut} />);
    expect(html).not.toContain("Saved conversations");
    expect(html).toContain("Signature specimen");
  });
});
