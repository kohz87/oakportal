import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "op_company" ? { value: state.value } : undefined),
  }),
}));

import { readShellCookies } from "./read-shell-cookies";

const UUID = "3f2b8c1e-9a4d-4e6f-b1a2-7c5d9e0f1a2b";

describe("readShellCookies", () => {
  beforeEach(() => {
    state.value = "";
  });

  it("keeps an imported company chosen in the top bar", async () => {
    state.value = UUID;
    await expect(readShellCookies()).resolves.toEqual({ companyId: UUID });
  });

  it("reads all companies as no company", async () => {
    state.value = "all";
    await expect(readShellCookies()).resolves.toEqual({ companyId: null });
  });
});
