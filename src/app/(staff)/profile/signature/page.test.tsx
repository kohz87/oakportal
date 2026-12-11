import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1", actorName: "ZZ Test" }) }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "ZZ Firm" }) }));
vi.mock("@/server/profile/get-signature-specimen", () => ({ getSignatureSpecimen: async () => ({ signature: null, initials: null, updatedAt: null }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/profile/signature", useRouter: () => ({ push() {}, replace() {}, refresh() {} }), useSearchParams: () => new URLSearchParams() }));
vi.mock("./actions/save-specimen-action", () => ({ saveSpecimenAction: async () => ({ ok: true }) }));
vi.mock("./actions/remove-specimen-action", () => ({ removeSpecimenAction: async () => ({ ok: true }) }));
vi.mock("@/app/(staff)/_shared/use-saved-toast", () => ({ useSavedToast: () => {} }));

import Page from "./page";

// With nothing saved, each card says so once, in its empty box, and has no subtitle.
describe("Signature specimen page", () => {
  it("says that nothing is saved once on each card", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html.match(/saved yet/gi)).toHaveLength(2);
    expect(html).toContain("No signature saved yet.");
    expect(html).toContain("No initials saved yet.");
  });
});
