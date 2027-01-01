import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { Party } from "@/lib/templates/party/party-types";
import { loadPersonQuestions } from "../person-answers/load-person-questions";
import type { FilledSetup } from "./fill-setup-defaults";
import type { PreparedDocument } from "./prepare-batch";
import { setupListProblems } from "./setup-list-problems";

const DIRECTOR = vi.hoisted(() => ({ key: "officer:o1", name: "ZZ UX TEST Ana", roles: ["Director"], sources: ["officers"], corporate: false }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn(async () => undefined) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ company: { findMany: async () => [{ id: "co1" }] }, contact: { findMany: async () => [] } }) }));
vi.mock("../people/load-company-parties", () => ({ loadCompanyParties: vi.fn(async () => ({ companyName: "ZZ UX TEST Co", officers: [DIRECTOR as Party], shareholders: [] })) }));

const ctx = {} as Ctx;
// A template with one section for each director, that asks these fields about each.
const template = (id: string, asks: string[]) => ({
  id,
  contentJson: { type: "doc", content: [{ type: "oakSection", attrs: { id: "people", title: "Directors", use: "required", repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: ["{{director.name}}", ...asks.map((key) => "{{item." + key + "}}")].join(" ") }] }] }] },
  placeholders: asks.map((key) => ({ fieldKind: "personField", repeaterTag: "repeat.directors", key: "item." + key, label: "ZZ " + key, type: "text", required: true })),
});
const documentOf = (id: string) => ({ company: { id: "co1", name: "ZZ UX TEST Co" }, source: { id }, decisions: [{ id: "people", on: true, by: "default", askField: null }], picks: { "repeat.directors": [DIRECTOR.key] }, master: {} }) as unknown as PreparedDocument;

describe("setupListProblems", () => {
  it("asks each document only the questions of its own template about the people both list", async () => {
    const templates = [template("resolution", []), template("notice", ["changed"]), template("transfer", ["shares"])];
    const lists = await loadPersonQuestions(ctx, { templateIds: templates.map(({ id }) => id), companyIds: ["co1"], templates, partials: new Map() });
    const problems = await setupListProblems(ctx, { filled: { lists } as unknown as FilledSetup, documents: templates.map(({ id }) => documentOf(id)), answersOf: () => ({}) });
    expect(problems.map(({ templateId, key }) => [templateId, key?.split("\n").at(-1)])).toEqual([["notice", "changed"], ["transfer", "shares"]]);
  });
});
