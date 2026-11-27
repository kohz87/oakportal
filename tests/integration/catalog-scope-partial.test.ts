import "./load-test-env";
import { describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { ConflictError } from "@/lib/errors";
import { createServiceFamily } from "@/server/catalog/create-service-family";
import { createServiceVariant } from "@/server/catalog/create-service-variant";
import { listScopePartials } from "@/server/catalog/list-scope-partials";
import { updateServiceVariant } from "@/server/catalog/update-service-variant";
import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { archivePartial } from "@/server/templates/archive-partial";
import { createPartial } from "@/server/templates/create-partial";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["catalog", "READ"],
  ["catalog", "CREATE"],
  ["catalog", "UPDATE"],
  ["partials", "READ"],
  ["partials", "CREATE"],
  ["partials", "DELETE"],
];

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const family = (await createServiceFamily(ctx, { code: "corp-sec", name: "Corporate secretarial" })) as ServiceFamilyDto;
  const partial = await createPartial(ctx, { name: "sow-annual-return", category: "OTHER", displayName: "Annual return scope" });
  if (partial.kind !== "done") throw new Error("expected a created partial");
  const variant = (await createServiceVariant(ctx, {
    familyId: family.id,
    code: "ar-1",
    name: "Annual return",
    serviceCadence: "ANNUALLY",
    sowPartialId: partial.value.id,
  })) as ServiceVariantDto;
  return { ctx, partialId: partial.value.id, variant };
}

describe("a variant's scope-of-work partial", () => {
  it("is left alone when an update does not mention it", async () => {
    const { ctx, partialId, variant } = await setup("scope-keep");
    const updated = (await updateServiceVariant(ctx, { variantId: variant.id, name: "Annual return v2" })) as ServiceVariantDto;
    expect(updated.sowPartialId).toBe(partialId);
  });

  it("refuses archiving a partial a variant uses, naming the variant", async () => {
    const { ctx, partialId } = await setup("scope-archive");
    await expect(archivePartial(ctx, partialId)).rejects.toThrow(ConflictError);
    await expect(archivePartial(ctx, partialId)).rejects.toThrow(/Annual return/);
  });

  it("lists an archived partial that a variant still points at and lets the variant save with it", async () => {
    const { ctx, partialId, variant } = await setup("scope-listed");
    await updateServiceVariant(ctx, { variantId: variant.id, sowPartialId: null });
    await archivePartial(ctx, partialId);
    // Point the variant back at it the way old data would hold it: set directly, then save without changing it.
    const { db } = await import("@/lib/db/client");
    await db.serviceVariant.update({ where: { id: variant.id }, data: { sowPartialId: partialId } });
    const listed = await listScopePartials(ctx);
    expect(listed.find((p) => p.id === partialId)?.archived).toBe(true);
    const saved = (await updateServiceVariant(ctx, { variantId: variant.id, name: "Annual return v3", sowPartialId: partialId })) as ServiceVariantDto;
    expect(saved.sowPartialId).toBe(partialId);
  });
});
