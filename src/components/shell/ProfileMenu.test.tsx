import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The menu is drawn open, so what it lists can be read from the page.
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return { ...actual, useState: () => [true, () => undefined], useRef: () => ({ current: null }) };
});
vi.mock("./use-theme", () => ({ useTheme: () => ({ theme: "light", toggle: () => undefined }) }));
vi.mock("./useDismiss", () => ({ useDismiss: () => undefined }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: unknown }) => <a href={props.href}>{props.children as string}</a> }));

const clearTrails = vi.hoisted(() => vi.fn());
vi.mock("@/lib/surface/back-trail/clear-trails", () => ({ clearTrails }));

import { findElements } from "../../../tests/helpers/find-elements";
import { ProfileMenu } from "./ProfileMenu";

const signOut = async () => undefined;

describe("ProfileMenu", () => {
  it("lists Saved conversations when the person has some", () => {
    expect(renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", hasSavedConversations: true }} signOut={signOut} />)).toContain("Saved conversations");
  });

  it("shows the Oakportal version, small, at the foot of the menu", () => {
    const html = renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", appVersion: "0.2.0" }} signOut={signOut} />);
    expect(html).toContain('class="pop-ver">Oakportal 0.2.0<');
    expect(renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin" }} signOut={signOut} />)).not.toContain("pop-ver");
  });

  it("lists Saved conversations even when the person has none yet, so the page can always be found", () => {
    const html = renderToStaticMarkup(<ProfileMenu user={{ name: "Mei Ling Tan", role: "Admin", hasSavedConversations: false }} signOut={signOut} />);
    expect(html).toContain('href="/profile/assistant"');
    expect(html).toContain("Signature specimen");
  });

  it("logging out forgets the Back trail", () => {
    const forms = findElements(ProfileMenu({ user: { name: "Mei Ling Tan", role: "Admin" }, signOut }), (element) => element.type === "form");
    forms[0]!.props.onSubmit();
    expect(clearTrails).toHaveBeenCalledOnce();
  });
});
