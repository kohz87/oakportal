import { describe, expect, it, vi } from "vitest";
import { listIntakeItemsTool } from "./list-intake-items";

const asked = vi.hoisted(() => ({ input: undefined as unknown }));
vi.mock("@/server/intake/list-intake-items-for-agents", () => ({
  listIntakeItemsForAgents: async (_ctx: unknown, input: unknown) => {
    asked.input = input;
    return { items: [], total: 4000, page: 1, capped: false };
  },
}));

describe("list_intake_items tool", () => {
  it("reads one page of at most 200 when no limit is given", async () => {
    await listIntakeItemsTool.run({} as never, {});
    expect(asked.input).toMatchObject({ limit: 200 });
  });
  it("passes the page and the limit asked for", async () => {
    await listIntakeItemsTool.run({} as never, { page: 3, limit: 50 });
    expect(asked.input).toMatchObject({ page: 3, limit: 50 });
  });
  it("refuses a limit above 200", async () => {
    await expect(Promise.resolve().then(() => listIntakeItemsTool.run({} as never, { limit: 201 }))).rejects.toThrow();
  });
});
