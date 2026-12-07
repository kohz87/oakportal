import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { createManualRate } from "@/server/fx/create-manual-rate";
import { deleteManualRate } from "@/server/fx/delete-manual-rate";
import { listRates } from "@/server/fx/list-rates";
import { updateManualRate } from "@/server/fx/update-manual-rate";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const FX_GRANTS: [string, PermissionAction][] = [
  ["fx", "READ"],
  ["fx", "CREATE"],
  ["fx", "UPDATE"],
  ["fx", "DELETE"],
];

const created: string[] = [];

async function tenant(label: string, grants: [string, PermissionAction][] = FX_GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { workspaceId: ws.id, ctx: personCtx(user.id, ws.id, role.id) };
}

// A MAS row written through the raw client, the way a future connector will store it.
async function masRow(workspaceId: string, currency: string, rateDayKey: string, rate: string, rateType: "MAS_MONTHLY_RATE" | "MAS_DAILY_RATE") {
  return db.exchangeRate.create({
    data: {
      workspaceId,
      sourceCurrency: currency,
      targetCurrency: "SGD",
      rate,
      inverseRate: "1.00000000",
      rateDate: dayKeyToDbDate(rateDayKey),
      rateType,
      isManualOverride: false,
    },
  });
}

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

describe("exchange rates", () => {
  it("adds a manual rate with its inverse and lists it with the source", async () => {
    const { ctx } = await tenant("fx-add");
    const rate = await createManualRate(ctx, { sourceCurrency: "usd", rate: "1.27", rateDate: "2026-11-20", reason: "Bank quote" });
    expect(rate).toMatchObject({ sourceCurrency: "USD", rate: "1.27000000", inverseRate: "0.78740157", rateDayKey: "2026-11-20", isManual: true, sourceLabel: "Manual" });
    const rows = await listRates(ctx, { currency: "USD" });
    expect(rows.map((r) => r.id)).toEqual([rate.id]);
  });

  it("allows one manual rate per currency and day", async () => {
    const { ctx } = await tenant("fx-dupe");
    await createManualRate(ctx, { sourceCurrency: "EUR", rate: "1.5", rateDate: "2026-11-20" });
    await expect(createManualRate(ctx, { sourceCurrency: "EUR", rate: "1.6", rateDate: "2026-11-20" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses SGD as a manual currency and bad rates", async () => {
    const { ctx } = await tenant("fx-invalid");
    await expect(createManualRate(ctx, { sourceCurrency: "SGD", rate: "1", rateDate: "2026-11-20" })).rejects.toBeInstanceOf(ValidationError);
    await expect(createManualRate(ctx, { sourceCurrency: "USD", rate: "0", rateDate: "2026-11-20" })).rejects.toBeInstanceOf(ValidationError);
  });
  it("edits and deletes manual rates but never MAS rates", async () => {
    const { workspaceId, ctx } = await tenant("fx-edit");
    const rate = await createManualRate(ctx, { sourceCurrency: "MYR", rate: "0.30", rateDate: "2026-11-20" });
    const edited = await updateManualRate(ctx, { rateId: rate.id, rate: "0.31", reason: null });
    expect(edited).toMatchObject({ rate: "0.31000000", manualReason: null });
    const mas = await masRow(workspaceId, "MYR", "2026-11-19", "0.29000000", "MAS_DAILY_RATE");
    await expect(updateManualRate(ctx, { rateId: mas.id, rate: "0.5" })).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteManualRate(ctx, { rateId: mas.id })).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteManualRate(ctx, { rateId: rate.id })).resolves.toEqual({ id: rate.id });
  });
  it("refuses agents and people without the grant", async () => {
    const { ctx, workspaceId } = await tenant("fx-perm");
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "score" };
    await expect(createManualRate(agentCtx, { sourceCurrency: "USD", rate: "1.3", rateDate: "2026-11-20" })).rejects.toBeInstanceOf(PermissionError);
    const none = await tenant("fx-none-grant", []);
    await expect(listRates(none.ctx)).rejects.toBeInstanceOf(PermissionError);
    expect(workspaceId).toBeTruthy();
  });
});
