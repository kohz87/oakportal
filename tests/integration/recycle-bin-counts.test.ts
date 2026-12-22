import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

// The list loads only the newest 2 of each kind here, so the counts must come from the database, not from what was loaded.
vi.mock("@/server/recycle-bin/deleted-kinds", async (original) => ({ ...(await original<typeof import("@/server/recycle-bin/deleted-kinds")>()), BIN_LIST_LIMIT: 2 }));

const workspaces: string[] = [];

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("recycle bin counts", () => {
  it("counts every deleted record even when the list holds only the newest few, and names the kind that was cut", async () => {
    const ws = await makeWorkspace("bin-counts");
    workspaces.push(ws.id);
    const role = await makeRole(ws.id, [["bin", "READ"], ["companies", "READ"], ["companies", "CREATE"], ["companies", "DELETE"]]);
    const user = await makeUser({ name: "Arjun Nair" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    for (const [index, name] of ["Alpha", "Bravo", "Charlie"].entries()) {
      const company = await createCompany(ctx, { uen: "20269950" + index + "K", name: "ZZ UX TEST " + name });
      await softDeleteCompany(ctx, { companyId: company.id, reason: "Test" });
    }

    const list = await listDeletedItems(ctx);

    expect(list.items).toHaveLength(2);
    expect(list.counts.company).toBe(3);
    expect(list.cutKinds).toEqual(["company"]);
  });
});
