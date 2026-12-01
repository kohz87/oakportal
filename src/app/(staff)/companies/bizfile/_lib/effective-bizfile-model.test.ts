import { describe, expect, it, vi } from "vitest";

let allowed = false;
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => allowed) }));

import { effectiveBizfileModel } from "./effective-bizfile-model";

const ctx = {} as never;

describe("effectiveBizfileModel", () => {
  it("forces Auto for a person who cannot update connectors, even if a model was posted", async () => {
    allowed = false;
    expect(await effectiveBizfileModel(ctx, "claude")).toBe("auto");
  });
  it("keeps the chosen model for a connector administrator", async () => {
    allowed = true;
    expect(await effectiveBizfileModel(ctx, "claude")).toBe("claude");
    expect(await effectiveBizfileModel(ctx, "auto")).toBe("auto");
  });
});
