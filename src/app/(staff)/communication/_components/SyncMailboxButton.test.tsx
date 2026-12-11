import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SyncMailboxButton } from "./SyncMailboxButton";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("../actions/sync-mailbox-action", () => ({ syncMailboxAction: vi.fn() }));

describe("SyncMailboxButton", () => {
  it("has no icon, like the ACRA Sync now", () => {
    for (const html of [renderToStaticMarkup(<SyncMailboxButton />), renderToStaticMarkup(<SyncMailboxButton reason="Made up reason" />)]) {
      expect(html).toContain("Sync now");
      expect(html).not.toContain("<svg");
    }
  });
});
