import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { getServiceOwner } from "@/server/client-services/get-service-owner";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import { createCompany } from "@/server/companies/create-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["services", "UPDATE"],
];
const created: string[] = [];

describe("getServiceOwner", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("finds a paused or removed service by id alone, and refuses without services:read", async () => {
    const ws = await makeWorkspace("svc-owner");
    created.push(ws.id);
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699002K", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const { service } = (await assignServiceVariant(ctx, {
      companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 },
    })) as { service: { id: string } };
    await pauseClientService(ctx, { clientServiceId: service.id, reason: "Waiting for contract" });
    expect(await getServiceOwner(ctx, service.id)).toEqual({ companyId: company.id, companyName: "Harbourline Logistics", archived: false, ownerUserId: null });
    await db.clientService.update({ where: { id: service.id }, data: { deletedAt: new Date() } });
    expect((await getServiceOwner(ctx, service.id))?.archived).toBe(true);
    expect(await getServiceOwner(ctx, "missing")).toBeNull();
    const bare = await makeRole(ws.id, []);
    const other = await makeUser({ name: "Daniel Ong" });
    await makeMembership(other.id, ws.id, bare.id);
    await expect(getServiceOwner(personCtx(other.id, ws.id, bare.id), service.id)).rejects.toBeInstanceOf(PermissionError);
  });
});
