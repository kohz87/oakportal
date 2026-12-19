import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { PinnedRow, type PinnedRowProps } from "./PinnedRow";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const ann: SignerSource = { key: "pinned-c1", name: "ZZ UX TEST Ann", role: "Signer", email: "ann@example.com", address: "", contactId: "c1", officerId: null };

describe("PinnedRow", () => {
  const render = (patch: Partial<PinnedRowProps> = {}) =>
    renderToStaticMarkup(<PinnedRow person={ann} added={false} busy={false} onAdd={() => undefined} onUnpin={() => undefined} {...patch} />);

  it("shows the name in bold and the email under it", () => {
    expect(render()).toContain("<b>ZZ UX TEST Ann</b><span>ann@example.com</span>");
  });

  it("offers a plus button named for the person when not added", () => {
    const html = render();
    expect(html).toContain('aria-label="Add ZZ UX TEST Ann as a signer"');
    expect(html).not.toContain("is already a signer");
  });

  it("shows a check mark, and no add button, when already added", () => {
    const html = render({ added: true });
    expect(html).toContain('aria-label="ZZ UX TEST Ann is already a signer"');
    expect(html).not.toContain("Add ZZ UX TEST Ann");
  });

  it("has a More menu named for the person, and no visible Unpin button", () => {
    const html = render();
    expect(html).toContain('aria-label="More for ZZ UX TEST Ann"');
    expect(html).not.toContain(">Unpin<");
  });
});
