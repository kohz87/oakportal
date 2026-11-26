import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { listForms } from "@/server/forms/list-forms";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { seedForms } from "../../prisma/seed-data/forms/seed-forms";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
  ["forms", "DELETE"],
];

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-seed");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("forms seed", () => {
  it("creates the two demo forms and the preset once, and a rerun changes nothing", async () => {
    await seedForms(db, workspaceId, ctx);
    await seedForms(db, workspaceId, ctx);
    const forms = await listForms(ctx, { status: "all" });
    expect(forms.map((form) => form.title).sort()).toEqual(["Client onboarding", "Director details update"]);
    const presets = await listOptionPresets(ctx);
    expect(presets.filter((preset) => preset.name === "Nationalities")).toHaveLength(1);
    const onboarding = forms.find((form) => form.title === "Client onboarding");
    expect(onboarding?.submissionsCount).toBe(2);
  });
});
