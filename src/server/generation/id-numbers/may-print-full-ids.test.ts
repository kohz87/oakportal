import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { mayPrintFullIds } from "./may-print-full-ids";

vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn() }));

const PERSON: Ctx = { userId: "user-1", workspaceId: "ws-1", roleId: "role-1", actor: "person", channel: "portal" };

describe("mayPrintFullIds", () => {
  beforeEach(() => {
    vi.mocked(hasPermission).mockReset();
  });

  it("is true for a person with both grants", async () => {
    vi.mocked(hasPermission).mockResolvedValue(true);
    await expect(mayPrintFullIds(PERSON)).resolves.toBe(true);
  });

  it("is false when either grant is missing", async () => {
    vi.mocked(hasPermission).mockImplementation(async (_ctx, resource) => resource !== "companies");
    await expect(mayPrintFullIds(PERSON)).resolves.toBe(false);
    vi.mocked(hasPermission).mockImplementation(async (_ctx, resource) => resource !== "generation");
    await expect(mayPrintFullIds(PERSON)).resolves.toBe(false);
  });

  it("is false for an agent or a system run, whatever the grants", async () => {
    vi.mocked(hasPermission).mockResolvedValue(true);
    await expect(mayPrintFullIds({ ...PERSON, actor: "agent" })).resolves.toBe(false);
    await expect(mayPrintFullIds({ ...PERSON, actor: "system", userId: null })).resolves.toBe(false);
  });
});
