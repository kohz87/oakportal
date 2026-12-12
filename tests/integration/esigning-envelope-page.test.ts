import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement } from "react";
import { db } from "@/lib/db/client";
import { loadAttentionEnvelopeItems } from "@/server/home/load-attention-envelope-items";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("@/app/(staff)/_shared/read-shell-cookies", () => ({ readShellCookies: async () => ({ companyId: null }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import EnvelopePage from "@/app/(staff)/documents/esigning/[id]/page";
import { ClosedNotice } from "@/app/(staff)/documents/esigning/[id]/_components/ClosedNotice";
import { CopyAsDraftButton } from "@/app/(staff)/documents/esigning/[id]/_components/CopyAsDraftButton";
import { FocusReturnedEnvelope } from "@/app/(staff)/documents/esigning/_components/FocusReturnedEnvelope";
import { renameDraftAction } from "@/app/(staff)/documents/esigning/new/actions/rename-draft-action";
import ListPage from "@/app/(staff)/documents/esigning/page";
import { PageHead } from "@/components/ui";

// Every element of the given type in a rendered tree (arrays and element props are searched; nothing is rendered).
function all(node: unknown, type: unknown): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap((item) => all(item, type));
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  const inside = all(Object.values(node.props), type);
  return node.type === type ? [node, ...inside] : inside;
}

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let voidedId: string;
let draftId: string;

const open = (id: string, query: Record<string, string> = {}) => EnvelopePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(query) });
const breadcrumbHref = (tree: unknown) => (all(tree, PageHead)[0]!.props.breadcrumb as ReactElement<{ href: string }>).props.href;

beforeAll(async () => {
  staff = await makeVaultUser("esign-envelope-page", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["esigning", "UPDATE"],
  ]);
  mocks.ctx = staff.ctx;
  const { workspaceId, userId } = staff;
  const make = (title: string, data: object) =>
    db.esigningEnvelope.create({ data: { workspaceId, createdById: userId, title, certificateId: generateCertificateId(), ...data } });
  voidedId = (await make("Voided pack", { status: "VOIDED", voidedAt: new Date(), voidReason: "Wrong client" })).id;
  draftId = (await make("Draft pack", { status: "DRAFT" })).id;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("the envelope page", () => {
  it("returns to the list as it was left, at this envelope's row, and never to another site", async () => {
    const back = "/documents/esigning?tab=void&q=pack&page=2";
    expect(breadcrumbHref(await open(voidedId, { back }))).toBe(back + "#row-" + voidedId);
    expect(breadcrumbHref(await open(voidedId, { back: "https://evil.example" }))).toBe("/documents/esigning#row-" + voidedId);
    expect(breadcrumbHref(await open(voidedId))).toBe("/documents/esigning");
  });

  it("says why a voided envelope is closed and offers a copy", async () => {
    const tree = await open(voidedId);
    expect(all(tree, ClosedNotice)[0]!.props.closure).toMatchObject({ kind: "VOIDED", reason: "Wrong client" });
    expect(all(tree, CopyAsDraftButton)[0]!.props.envelopeId).toBe(voidedId);
  });

  it("opens a draft straight in the wizard", async () => {
    await expect(open(draftId)).rejects.toMatchObject({ digest: expect.stringContaining("/documents/esigning/new?envelope=" + draftId) });
  });
});

describe("the list page", () => {
  it("notes that the counts are filtered and what Needs attention lists, and restores focus", async () => {
    const tree = await ListPage({ searchParams: Promise.resolve({ tab: "attn", q: "pack" }) });
    const text = JSON.stringify(tree, (key, value) => (key === "_owner" || key === "_debugInfo" ? undefined : value));
    expect(text).toContain("Tab counts are filtered");
    expect(text).toContain("Needs attention lists envelopes a signer declined.");
    expect(all(tree, FocusReturnedEnvelope)).toHaveLength(1);
  });
});

describe("Home on an expired envelope", () => {
  it("points to the copy, not a blank envelope", async () => {
    const lapsed = await db.esigningEnvelope.create({
      data: { workspaceId: staff.workspaceId, createdById: staff.userId, title: "Lapsed", status: "EXPIRED", certificateId: generateCertificateId() },
    });
    const section = await loadAttentionEnvelopeItems(staff.ctx);
    expect(section.items.find((item) => item.id === "envelope-" + lapsed.id)?.context).toBe("Expired. Open it to copy it as a new draft.");
  });
});

describe("renaming a draft", () => {
  it("saves the new title, and refuses one that is not a draft or is empty", async () => {
    expect(await renameDraftAction({ envelopeId: draftId, title: "  Lease renewal 2026 " })).toEqual({ ok: true });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: draftId } })).title).toBe("Lease renewal 2026");
    expect((await renameDraftAction({ envelopeId: draftId, title: "  " })).ok).toBe(false);
    expect((await renameDraftAction({ envelopeId: voidedId, title: "Renamed" })).ok).toBe(false);
  });
});
