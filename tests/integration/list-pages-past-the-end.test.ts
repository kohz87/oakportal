import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement } from "react";
import { db } from "@/lib/db/client";
import { createContact } from "@/server/contacts/create-contact";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("@/app/(staff)/_shared/read-shell-cookies", () => ({ readShellCookies: async () => ({ companyId: null }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import ContactsPage from "@/app/(staff)/contacts/page";
import { ContactsTable } from "@/app/(staff)/contacts/_components/ContactsTable";
import EsigningPage from "@/app/(staff)/documents/esigning/page";
import { EsigningQueueTable } from "@/app/(staff)/documents/esigning/_components/EsigningQueueTable";
import VaultPage from "@/app/(staff)/documents/vault/page";
import { VaultQueueTable } from "@/app/(staff)/documents/vault/_components/VaultQueueTable";
import SsicPage from "@/app/(staff)/setup/ssic/page";
import { SsicTable } from "@/app/(staff)/setup/ssic/_components/SsicTable";
import TasksPage from "@/app/(staff)/tasks/page";
import { TaskTable } from "@/app/(staff)/tasks/_components/TaskTable";
import { Pager } from "@/components/ui";

// An old address, or a list that shrank, can ask for a page past the last one. Every list then shows its last page.
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  staff = await makeVaultUser("list-past-end", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["companies", "READ"],
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["vault", "READ"],
    ["catalog", "READ"],
    ["pipelines", "CREATE"],
    ["pipelines", "READ"],
    ["pipelines", "UPDATE"],
    ["tasks", "CREATE"],
    ["tasks", "READ"],
  ]);
  mocks.ctx = staff.ctx;
  const { workspaceId, userId, company, ctx } = staff;
  await createContact(ctx, { fullName: "ZZ UX TEST Contact", contactType: "INDIVIDUAL" });
  await createEnvelopeDraft(ctx, { title: "ZZ UX TEST Envelope" });
  const file = await db.storedFile.create({
    data: { workspaceId, storageKey: "test/past-end-" + workspaceId, name: "zz.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) },
  });
  await db.document.create({
    data: { workspaceId, companyId: company.id, fileId: file.id, category: "TREASURY", fileName: "ZZ UX TEST.pdf", originalFileName: "ZZ UX TEST.pdf", documentType: "Letter", uploadedById: userId },
  });
  await db.ssicCode.create({ data: { workspaceId, code: "99999", description: "ZZ UX TEST activity" } });
  await startStageTask({ ctx, company } as Parameters<typeof startStageTask>[0], { name: "ZZ UX TEST", actionType: "MANUAL" });
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("a page past the end of a list shows the last page", () => {
  // Helpers live inside describe: the one-function check counts top-level functions.
  const find = (node: unknown, type: unknown): ReactElement<Record<string, unknown>> | undefined => {
    if (Array.isArray(node)) return node.map((item) => find(item, type)).find(Boolean);
    if (!isValidElement<Record<string, unknown>>(node)) return undefined;
    return node.type === type ? node : find(Object.values(node.props), type);
  };
  const query = () => ({ searchParams: Promise.resolve({ page: "7" }) });

  it.each([
    ["contacts", ContactsPage, ContactsTable],
    ["e-signing", EsigningPage, EsigningQueueTable],
    ["the vault queue", VaultPage, VaultQueueTable],
    ["SSIC codes", SsicPage, SsicTable],
    ["tasks", TasksPage, TaskTable],
  ] as const)("%s", async (_name, page, table) => {
    const tree = await (page as (props: ReturnType<typeof query>) => Promise<unknown>)(query());
    expect(find(tree, table)!.props.rows).toHaveLength(1);
    expect(find(tree, Pager)!.props.page).toBe(1);
  });
});
