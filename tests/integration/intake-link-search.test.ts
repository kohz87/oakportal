import "./load-test-env";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

const state = vi.hoisted(() => ({ ctx: null as Ctx | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => state.ctx }));

import { loadCompanyChoices } from "@/app/(staff)/_shared/load-company-choices";
import { searchCompanyOptionsAction } from "@/app/(staff)/_shared/search-company-options-action";
import { searchLinkContactsAction } from "@/app/(staff)/_shared/search-link-contacts-action";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const LAST = "ZZ UX TEST Zebra Pte. Ltd.";
const TWIN = "ZZ UX TEST Lim Wei Jie";
let ctx: Ctx;
let proposalId: string;

beforeAll(async () => {
  const ws = await makeWorkspace("intake-link");
  const role = await makeRole(ws.id, [["companies", "READ"], ["contacts", "READ"], ["intake", "READ"], ["intake", "APPROVE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  state.ctx = ctx = personCtx(user.id, ws.id, role.id);
  const names = [...Array.from({ length: 25 }, (_, index) => "ZZ UX TEST Alpha " + String(index).padStart(2, "0")), LAST];
  await db.company.createMany({ data: names.map((name, index) => ({ workspaceId: ws.id, name, uen: "2026" + String(10000 + index) + "Z" })) });
  await db.contact.createMany({ data: [1, 2].map(() => ({ workspaceId: ws.id, contactType: "INDIVIDUAL" as const, fullName: TWIN })) });
  proposalId = (
    await db.proposal.create({
      data: { workspaceId: ws.id, source: "FORM", sourceName: "ZZ UX TEST form", resource: "contacts", title: "ZZ UX TEST item", changes: {}, fields: { create: [{ fieldKey: "contact.fullName", label: "Name", incomingValue: TWIN }] } },
    })
  ).id;
});
afterAll(() => deleteTestWorkspace(db, ctx.workspaceId));

it("a company past the first 20 is found by typing and linked by its id", async () => {
  expect((await loadCompanyChoices(ctx))!.map((row) => row.label)).not.toContain(LAST);
  const found = await searchCompanyOptionsAction("zebra");
  expect(found.map((row) => row.label)).toEqual([LAST]);
  await linkProposalRecord(ctx, { proposalId, companyId: found[0]!.value });
  expect(await getIntakeItem(ctx, { proposalId })).toMatchObject({ companyId: found[0]!.value, companyName: LAST });
});

it("two contacts of one name are both offered, and the chosen one is linked", async () => {
  const found = await searchLinkContactsAction(TWIN);
  const ids = found.ok ? found.rows.map((row) => row.id) : [];
  expect(new Set(ids).size).toBe(2);
  for (const contactId of ids) {
    await linkProposalRecord(ctx, { proposalId, contactId });
    expect((await getIntakeItem(ctx, { proposalId }))?.contactId).toBe(contactId);
  }
});
