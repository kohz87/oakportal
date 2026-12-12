import "./load-test-env";
import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { readCompanyScope } from "@/app/(staff)/_shared/read-company-scope";
import { loadPrefillCompany } from "@/app/(staff)/documents/esigning/new/_data/load-prefill-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const cookieState = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "op_company" ? { value: cookieState.value } : undefined),
  }),
}));

describe("company with an imported UUID id", () => {
  it("prefills a new envelope and stays picked in the top bar", async () => {
    const staff = await makeVaultUser("company-uuid", [["companies", "READ"]]);
    try {
      const id = randomUUID();
      await db.company.create({
        data: { id, workspaceId: staff.workspaceId, uen: "201998765M", name: "Teck Wah Imports Pte. Ltd." },
      });
      await expect(loadPrefillCompany(staff.ctx, id)).resolves.toEqual({ id, name: "Teck Wah Imports Pte. Ltd." });
      cookieState.value = id;
      await expect(readCompanyScope(staff.ctx)).resolves.toBe(id);
      await expect(loadPrefillCompany(staff.ctx, "a;b")).resolves.toBeNull();
    } finally {
      cookieState.value = "";
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});
