import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement } from "react";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { seedTwoCompanyLists } from "./helpers/seed-two-company-lists";

const mocks = vi.hoisted(() => ({ ctx: null as unknown, companyId: null as string | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("@/app/(staff)/_shared/read-shell-cookies", () => ({ readShellCookies: async () => ({ companyId: mocks.companyId }) }));

import EsigningPage from "@/app/(staff)/documents/esigning/page";
import GeneratedPage from "@/app/(staff)/documents/generated/page";
import ServicesPage from "@/app/(staff)/services/page";
import ContactsPage from "@/app/(staff)/contacts/page";
import { CompanyScopeChip } from "@/app/(staff)/_shared/CompanyScopeChip";
import { clearCompanyScopeHref } from "@/app/(staff)/_shared/clear-company-scope-href";
import { EsigningQueueTable } from "@/app/(staff)/documents/esigning/_components/EsigningQueueTable";
import { GeneratedTable } from "@/app/(staff)/documents/generated/_components/GeneratedTable";
import { ServicesTable } from "@/app/(staff)/services/_components/ServicesTable";
import { ContactsTable } from "@/app/(staff)/contacts/_components/ContactsTable";
import { GeneratedStatusChips } from "@/app/(staff)/documents/generated/_components/GeneratedStatusChips";
import { Pager } from "@/components/ui";

// The first element of the given type in a rendered tree (arrays and element props are searched; nothing is rendered).
function find<P>(node: unknown, type: unknown): { props: P } | undefined {
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = find<P>(item, type);
      if (hit) return hit;
    }
    return undefined;
  }
  if (isValidElement(node)) {
    if (node.type === type) return node as { props: P };
    return find<P>(Object.values(node.props as Record<string, unknown>), type);
  }
  return undefined;
}

type EsigningProps = { rows: { title: string; matched: string | null }[] };
type GeneratedProps = { rows: { title: string }[] };
type ServicesProps = { rows: { service: string }[]; clearHref: string; filterLabels: string[] };
type ContactsProps = { rows: { fullName: string }[]; filterLabels: string[] };
type ChipProps = { label: string; next: string };

let seeded: Awaited<ReturnType<typeof seedTwoCompanyLists>>;

beforeAll(async () => {
  seeded = await seedTwoCompanyLists("list-scope-pages");
  mocks.ctx = seeded.ctx;
});

afterAll(async () => {
  if (seeded) await deleteTestWorkspace(db, seeded.workspaceId);
});

beforeEach(() => {
  mocks.companyId = seeded.a.id;
});

describe("e-signing page reads the header company", () => {
  it("lists only the scoped company's envelopes and shows its chip", async () => {
    const tree = await EsigningPage({ searchParams: Promise.resolve({}) });
    const table = find<EsigningProps>(tree, EsigningQueueTable)!;
    expect(table.props.rows.map((row) => row.title)).toEqual(["Envelope A"]);
    const chip = find<ChipProps>(tree, CompanyScopeChip)!;
    expect(chip.props.label).toBe(seeded.a.name);
    expect(chip.props.next).toBe("/documents/esigning");
  });

  it("says what a search matched when the title does not hold it", async () => {
    const { workspaceId, a } = seeded;
    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { workspaceId, companyId: a.id }, select: { id: true } });
    await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId: envelope.id, type: "SIGNER", name: "Priya Nair", colorTag: "blue" } });
    const tree = await EsigningPage({ searchParams: Promise.resolve({ q: "priya" }) });
    expect(find<EsigningProps>(tree, EsigningQueueTable)!.props.rows.map((row) => row.matched)).toEqual(["Matched recipient: Priya Nair"]);
  });

  it("shows every company's envelopes and no chip when no company is picked", async () => {
    mocks.companyId = null;
    const tree = await EsigningPage({ searchParams: Promise.resolve({}) });
    const titles = find<EsigningProps>(tree, EsigningQueueTable)!.props.rows.map((row) => row.title).sort();
    expect(titles).toEqual(["Envelope A", "Envelope B", "Envelope none"]);
    expect(find(tree, CompanyScopeChip)).toBeUndefined();
  });
});

describe("generated documents page reads the header company", () => {
  it("lists only the scoped company's documents and shows its chip", async () => {
    const tree = await GeneratedPage({ searchParams: Promise.resolve({}) });
    const table = find<GeneratedProps>(tree, GeneratedTable)!;
    expect(table.props.rows.map((row) => row.title)).toEqual(["Document A"]);
    expect(find<ChipProps>(tree, CompanyScopeChip)!.props.label).toBe(seeded.a.name);
    expect(find<{ counts: { all: number } }>(tree, GeneratedStatusChips)!.props.counts.all).toBe(1);
  });

  it("ignores the header company on a batch link, which names its own documents", async () => {
    const tree = await GeneratedPage({ searchParams: Promise.resolve({ batch: "no-such-batch" }) });
    expect(find(tree, CompanyScopeChip)).toBeUndefined();
  });

  it("shows every company's documents and no chip when no company is picked", async () => {
    mocks.companyId = null;
    const tree = await GeneratedPage({ searchParams: Promise.resolve({}) });
    const titles = find<GeneratedProps>(tree, GeneratedTable)!.props.rows.map((row) => row.title).sort();
    expect(titles).toEqual(["Document A", "Document B", "Document none"]);
    expect(find(tree, CompanyScopeChip)).toBeUndefined();
  });
});

describe("services page reads the header company", () => {
  it("lists only the scoped company's services, chip and clear link", async () => {
    const tree = await ServicesPage({ searchParams: Promise.resolve({}) });
    const table = find<ServicesProps>(tree, ServicesTable)!;
    expect(table.props.rows.map((row) => row.service)).toEqual(["Service A"]);
    expect(table.props.rows).toHaveLength(1);
    expect(find<ChipProps>(tree, CompanyScopeChip)!.props.next).toBe("/services");
    expect(table.props.clearHref).toBe(clearCompanyScopeHref("/services"));
  });

  it("still scopes the list when it is sorted", async () => {
    const tree = await ServicesPage({ searchParams: Promise.resolve({ sort: "service" }) });
    const rows = find<ServicesProps>(tree, ServicesTable)!.props.rows;
    expect(rows.map((row) => row.service)).toEqual(["Service A"]);
    // The pager counts the sorted ids, so it shows whether the sort itself was limited to the company.
    expect(find<{ total: number }>(tree, Pager)!.props.total).toBe(1);
  });

  it("shows every company's services and no chip when no company is picked", async () => {
    mocks.companyId = null;
    const tree = await ServicesPage({ searchParams: Promise.resolve({}) });
    const names = find<ServicesProps>(tree, ServicesTable)!.props.rows.map((row) => row.service).sort();
    expect(names).toEqual(["Service A", "Service B"]);
    expect(find(tree, CompanyScopeChip)).toBeUndefined();
  });
});

describe("contacts page reads the header company", () => {
  it("lists only the scoped company's contacts and shows its chip", async () => {
    const tree = await ContactsPage({ searchParams: Promise.resolve({}) });
    const table = find<ContactsProps>(tree, ContactsTable)!;
    expect(table.props.rows.map((row) => row.fullName)).toEqual(["Contact A"]);
    expect(find<ChipProps>(tree, CompanyScopeChip)!.props.label).toBe(seeded.a.name);
    expect(table.props.filterLabels).toContain(seeded.a.name);
  });

  it("shows every company's contacts, unlinked ones included, when no company is picked", async () => {
    mocks.companyId = null;
    const tree = await ContactsPage({ searchParams: Promise.resolve({}) });
    const names = find<ContactsProps>(tree, ContactsTable)!.props.rows.map((row) => row.fullName).sort();
    expect(names).toEqual(["Contact A", "Contact B", "Contact none"]);
    expect(find(tree, CompanyScopeChip)).toBeUndefined();
  });
});
