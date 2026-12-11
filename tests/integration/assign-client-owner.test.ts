import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import Page from "@/app/(staff)/services/page";
import { assignClientOwnerAction } from "@/app/(staff)/services/actions/assign-client-owner-action";
import { AssignClientOwnerDialog } from "@/app/(staff)/services/_components/AssignClientOwnerDialog";
import { ServiceDrawerFrame } from "@/app/(staff)/services/_components/ServiceDrawerFrame";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { createCompany } from "@/server/companies/create-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
// No header company picked: the page reads the shell cookies, which need a request.
vi.mock("@/app/(staff)/_shared/read-shell-cookies", () => ({ readShellCookies: async () => ({}) }));

const MEI_GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["companies", "UPDATE"],
  ["services", "CREATE"], ["services", "READ"], ["services", "UPDATE"],
];
// Can see and change services, but not the client, so the owner cannot be set.
const DANIEL_GRANTS: [string, PermissionAction][] = [["companies", "READ"], ["services", "READ"], ["services", "UPDATE"]];

// Builds the FormData the dialog's form posts.
function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("Assign client owner from Services", () => {
  let workspaceId = "";
  let meiCtx: ReturnType<typeof personCtx>;
  let danielCtx: ReturnType<typeof personCtx>;
  let companyId = "";
  let serviceA = "";
  let serviceB = "";
  let meiId = "";

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    const ws = await makeWorkspace("assign-owner");
    workspaceId = ws.id;
    const meiRole = await makeRole(ws.id, MEI_GRANTS);
    const mei = await makeUser({ name: "Mei Ling Tan" });
    meiId = mei.id;
    await makeMembership(mei.id, ws.id, meiRole.id);
    meiCtx = personCtx(mei.id, ws.id, meiRole.id);
    const danielRole = await makeRole(ws.id, DANIEL_GRANTS);
    const daniel = await makeUser({ name: "Daniel Ong" });
    await makeMembership(daniel.id, ws.id, danielRole.id);
    danielCtx = personCtx(daniel.id, ws.id, danielRole.id);

    const company = await createCompany(meiCtx, { uen: "202699031K", name: "Harbourline Logistics" });
    companyId = company.id;
    const catalog = await makeServiceCatalog(ws.id);
    const second = await db.serviceVariant.create({
      data: { workspaceId: ws.id, familyId: catalog.family.id, code: "VAR2_" + ws.id, name: "Registered address", serviceCadence: "ANNUALLY" },
    });
    const first = (await assignServiceVariant(meiCtx, {
      companyId, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 },
    })) as { service: { id: string } };
    const other = (await assignServiceVariant(meiCtx, {
      companyId, serviceVariantId: second.id, startDate: "2026-01-01", parameterValues: { ya: 2026 },
    })) as { service: { id: string } };
    serviceA = first.service.id;
    serviceB = other.service.id;
  });

  afterAll(async () => {
    await deleteTestWorkspace(db, workspaceId);
  });

  beforeEach(() => {
    mocks.revalidatePath.mockClear();
  });

  // The elements of the page tree, following the children of each element.
  function elementsOf(node: unknown): { type: unknown; props: Record<string, unknown> }[] {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (typeof node !== "object" || node === null || !("props" in node) || !("type" in node)) return [];
    const props = (node as { props: Record<string, unknown> }).props;
    return [{ type: (node as { type: unknown }).type, props }, ...elementsOf(props.children)];
  }

  it("opens the Assign client owner dialog for assign=owner, and not the service drawer", async () => {
    mocks.requireCtx.mockResolvedValue(meiCtx);
    const tree = await Page({ searchParams: Promise.resolve({ service: serviceA, assign: "owner" }) });
    const elements = elementsOf(tree);
    const dialogs = elements.filter((element) => element.type === AssignClientOwnerDialog);
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]?.props).toMatchObject({ closeHref: "/services", companyName: "Harbourline Logistics" });
    expect(elements.some((element) => element.type === ServiceDrawerFrame)).toBe(false);
  });

  it("closes the dialog back to the same search and page", async () => {
    mocks.requireCtx.mockResolvedValue(meiCtx);
    const searchParams = Promise.resolve({ service: serviceA, assign: "owner", q: "Harbour", page: "2" });
    const dialog = elementsOf(await Page({ searchParams })).find((element) => element.type === AssignClientOwnerDialog);
    expect(dialog?.props.closeHref).toBe("/services?q=Harbour&page=2");
  });

  it("opens the service drawer, and no dialog, without assign", async () => {
    mocks.requireCtx.mockResolvedValue(meiCtx);
    const elements = elementsOf(await Page({ searchParams: Promise.resolve({ service: serviceA }) }));
    expect(elements.filter((element) => element.type === AssignClientOwnerDialog)).toHaveLength(0);
    expect(elements.filter((element) => element.type === ServiceDrawerFrame)).toHaveLength(1);
  });

  it("does not open the dialog for a person who may not set the owner", async () => {
    mocks.requireCtx.mockResolvedValue(danielCtx);
    const elements = elementsOf(await Page({ searchParams: Promise.resolve({ service: serviceA, assign: "owner" }) }));
    expect(elements.filter((element) => element.type === AssignClientOwnerDialog)).toHaveLength(0);
    expect(elements.filter((element) => element.type === ServiceDrawerFrame)).toHaveLength(1);
  });

  it("refuses the save without companies:update, changes nothing and does not revalidate", async () => {
    mocks.requireCtx.mockResolvedValue(danielCtx);
    const result = await assignClientOwnerAction(null, form({ clientServiceId: serviceA, owner: meiId }));
    expect(result.ok).toBe(false);
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.ownerUserId).toBeNull();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("sets the owner for every service of the client, writes the audit entry and revalidates Services", async () => {
    const rosterBefore = await getServicesRoster(meiCtx, { limit: 200, page: 1, status: "active" });
    const warningsBefore = (id: string) => rosterBefore.serviceRows.find((row) => row.id === id)?.warnings ?? [];
    expect(warningsBefore(serviceA)).toContain("No owner");
    expect(warningsBefore(serviceB)).toContain("No owner");

    mocks.requireCtx.mockResolvedValue(meiCtx);
    const result = await assignClientOwnerAction(null, form({ clientServiceId: serviceA, owner: meiId }));
    expect(result).toEqual({ ok: true, id: serviceA });
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(company.ownerUserId).toBe(meiId);

    const rosterAfter = await getServicesRoster(meiCtx, { limit: 200, page: 1, status: "active" });
    const warningsAfter = (id: string) => rosterAfter.serviceRows.find((row) => row.id === id)?.warnings ?? [];
    expect(warningsAfter(serviceA)).not.toContain("No owner");
    expect(warningsAfter(serviceB)).not.toContain("No owner");

    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "COMPANY_OWNER_CHANGED", resourceId: companyId } });
    expect(audit).not.toBeNull();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/services");
  });
});
