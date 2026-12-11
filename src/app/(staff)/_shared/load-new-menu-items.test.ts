import { describe, expect, it, vi } from "vitest";
import { loadNewMenuItems } from "./load-new-menu-items";

const state = vi.hoisted(() => ({ granted: new Set<string>() }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) => state.granted.has(resource + ":" + action),
}));

describe("loadNewMenuItems", () => {
  it("offers nothing to a person who may create nothing", async () => {
    state.granted = new Set();
    expect(await loadNewMenuItems({} as never)).toEqual([]);
  });

  it("offers a company only to someone who may create companies", async () => {
    state.granted = new Set(["companies:create"]);
    expect((await loadNewMenuItems({} as never)).map((item) => item.label)).toEqual(["Add a company"]);
  });

  it("offers the vault upload, but not the BizFile upload, to someone who may only create vault documents", async () => {
    state.granted = new Set(["vault:create"]);
    expect((await loadNewMenuItems({} as never)).map((item) => item.label)).toEqual(["Upload to the vault"]);
  });

  it("offers the BizFile upload once vault and intake rights are both held", async () => {
    state.granted = new Set(["vault:create", "vault:update", "intake:create"]);
    expect((await loadNewMenuItems({} as never)).map((item) => item.label)).toEqual([
      "Upload to the vault",
      "Upload a BizFile",
    ]);
  });

  it("offers nothing to someone who may only read companies and contacts", async () => {
    state.granted = new Set(["companies:read", "contacts:read"]);
    expect(await loadNewMenuItems({} as never)).toEqual([]);
  });
});
