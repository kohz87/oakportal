import "./load-test-env";
import { describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { archiveServiceFamily } from "@/server/catalog/archive-service-family";
import { archiveServiceVariant } from "@/server/catalog/archive-service-variant";
import { attachVariantRule } from "@/server/catalog/attach-variant-rule";
import { createServiceFamily } from "@/server/catalog/create-service-family";
import { createServiceVariant } from "@/server/catalog/create-service-variant";
import { detachVariantRule } from "@/server/catalog/detach-variant-rule";
import { listCatalog } from "@/server/catalog/list-catalog";
import { updateServiceVariant } from "@/server/catalog/update-service-variant";
import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const CATALOG_GRANTS: [string, PermissionAction][] = [
  ["catalog", "READ"],
  ["catalog", "CREATE"],
  ["catalog", "UPDATE"],
  ["catalog", "DELETE"],
  ["rules", "READ"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = CATALOG_GRANTS) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

// A published rule with two parameters, seeded through the raw client for the test.
async function seedRule(workspaceId: string) {
  const suffix = uniqueSuffix();
  const rule = await db.deadlineRule.create({
    data: { workspaceId, code: "AGM-" + suffix, name: "AGM deadline" },
  });
  const version = await db.deadlineRuleVersion.create({
    data: { workspaceId, ruleId: rule.id, version: 1, state: "PUBLISHED", schemaVersion: 1, configHash: "a".repeat(64) },
  });
  await db.deadlineRuleParameterDefinition.create({
    data: { workspaceId, ruleVersionId: version.id, key: "fye", label: "Financial year end", type: "STRING" },
  });
  await db.deadlineRuleParameterDefinition.create({
    data: { workspaceId, ruleVersionId: version.id, key: "months", label: "Months", type: "INTEGER" },
  });
  return db.deadlineRule.update({ where: { id: rule.id }, data: { currentVersionId: version.id } });
}

describe("service catalog", () => {
  it("creates a family and a variant, stores codes upper-case, and lists them", async () => {
    const { ctx } = await tenant("cat-list");
    const family = (await createServiceFamily(ctx, { code: "corp-sec", name: "Corporate secretarial" })) as ServiceFamilyDto;
    expect(family.code).toBe("CORP-SEC");
    await createServiceVariant(ctx, { familyId: family.id, code: "agm", name: "AGM pack", serviceCadence: "ANNUALLY" });
    const catalog = await listCatalog(ctx, {});
    expect(catalog.families[0].variants.map((v) => v.code)).toEqual(["AGM"]);
  });

  it("rejects a duplicate family code in the workspace", async () => {
    const { ctx } = await tenant("cat-dupe");
    await createServiceFamily(ctx, { code: "tax", name: "Tax" });
    await expect(createServiceFamily(ctx, { code: "TAX", name: "Tax again" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("requires a label for a CUSTOM cadence", async () => {
    const { ctx } = await tenant("cat-custom");
    const family = (await createServiceFamily(ctx, { code: "gst", name: "GST" })) as ServiceFamilyDto;
    await expect(
      createServiceVariant(ctx, { familyId: family.id, code: "f5", name: "GST F5", serviceCadence: "CUSTOM" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("blocks archiving a family with live variants, and allows it once they are archived", async () => {
    const { ctx } = await tenant("cat-archive");
    const family = (await createServiceFamily(ctx, { code: "acc", name: "Accounting" })) as ServiceFamilyDto;
    const variant = (await createServiceVariant(ctx, { familyId: family.id, code: "bk", name: "Bookkeeping", serviceCadence: "MONTHLY" })) as ServiceVariantDto;
    await expect(archiveServiceFamily(ctx, { familyId: family.id })).rejects.toBeInstanceOf(ConflictError);
    await archiveServiceVariant(ctx, { variantId: variant.id });
    await archiveServiceFamily(ctx, { familyId: family.id });
    const catalog = await listCatalog(ctx, {});
    expect(catalog.families).toHaveLength(0);
  });

  it("bumps the variant version on a material change", async () => {
    const { ctx } = await tenant("cat-version");
    const family = (await createServiceFamily(ctx, { code: "ctl", name: "Control" })) as ServiceFamilyDto;
    const variant = (await createServiceVariant(ctx, { familyId: family.id, code: "kyc", name: "KYC refresh", serviceCadence: "ANNUALLY" })) as ServiceVariantDto;
    expect(variant.version).toBe(1);
    const renamed = (await updateServiceVariant(ctx, { variantId: variant.id, name: "KYC refresh 2026" })) as ServiceVariantDto;
    expect(renamed.version).toBe(2);
  });

  it("attaches a rule with valid defaults, refuses a second attach, detaches, and revives the link", async () => {
    const { ws, ctx } = await tenant("cat-rule");
    const family = (await createServiceFamily(ctx, { code: "cs", name: "Company secretary" })) as ServiceFamilyDto;
    const variant = (await createServiceVariant(ctx, { familyId: family.id, code: "agm2", name: "AGM", serviceCadence: "ANNUALLY" })) as ServiceVariantDto;
    const rule = await seedRule(ws.id);

    await expect(
      attachVariantRule(ctx, { variantId: variant.id, ruleId: rule.id, parameterDefaults: { fye: 5 } }),
    ).rejects.toBeInstanceOf(ValidationError);

    await attachVariantRule(ctx, { variantId: variant.id, ruleId: rule.id, parameterDefaults: { fye: "31 Dec", months: 3 } });
    await expect(attachVariantRule(ctx, { variantId: variant.id, ruleId: rule.id })).rejects.toBeInstanceOf(ConflictError);

    const listed = await listCatalog(ctx, {});
    expect(listed.families[0].variants[0].ruleLinks).toHaveLength(1);
    expect(listed.families[0].variants[0].ruleLinks[0].ruleCode).toBe(rule.code);

    await detachVariantRule(ctx, { variantId: variant.id, ruleId: rule.id });
    await attachVariantRule(ctx, { variantId: variant.id, ruleId: rule.id, parameterDefaults: { fye: "31 Dec" } });
    const after = await db.serviceVariant.findUnique({ where: { id: variant.id } });
    expect(after?.version).toBe(4);
  });

  it("does not attach a rule from another workspace", async () => {
    const { ctx } = await tenant("cat-foreign");
    const family = (await createServiceFamily(ctx, { code: "fx", name: "Foreign" })) as ServiceFamilyDto;
    const variant = (await createServiceVariant(ctx, { familyId: family.id, code: "fx1", name: "Foreign one", serviceCadence: "AD_HOC" })) as ServiceVariantDto;
    const other = await makeWorkspace("cat-other");
    const foreignRule = await seedRule(other.id);
    await expect(attachVariantRule(ctx, { variantId: variant.id, ruleId: foreignRule.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("gives an agent a proposal and creates no family", async () => {
    const { ws, ctx } = await tenant("cat-agent");
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const proposal = await createServiceFamily(agent, { code: "ai", name: "Agent family" });
    expect(proposal).toMatchObject({ kind: "proposed", proposalId: expect.any(String) });
    expect(await db.proposal.findFirst({ where: { workspaceId: ws.id, resource: "catalog", status: "PENDING" } })).not.toBeNull();
    expect(await db.serviceFamily.count({ where: { workspaceId: ws.id } })).toBe(0);
  });
});