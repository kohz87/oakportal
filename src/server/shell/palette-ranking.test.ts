import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";
import { paletteCompanies } from "./palette-companies";
import { paletteContacts } from "./palette-contacts";

const { sideWhere } = vi.hoisted(() => ({ sideWhere: vi.fn(async () => ({ __side: true })) }));

type Row = Record<string, unknown>;
type Where = Record<string, unknown>;

const state = {
  companies: [] as Row[],
  contacts: [] as Row[],
  details: [] as Row[],
  denied: new Set<string>(),
  scopes: [] as string[],
};

function matches(row: Row, where: Where): boolean {
  return Object.entries(where).every(([key, cond]) => {
    if (key === "OR") return (cond as Where[]).some((w) => matches(row, w));
    if (key === "AND") return (cond as Where[]).every((w) => matches(row, w));
    if (key === "__side") return row.side === true;
    if (cond === null) return row[key] == null;
    if (cond && typeof cond === "object") {
      const c = cond as { contains?: string; notIn?: unknown[]; in?: unknown[]; some?: unknown };
      const value = row[key];
      // Prisma passes contains to ILIKE: a backslash escapes %, _ and itself, so the pattern is unescaped here to its literal text.
      if (c.contains !== undefined) return typeof value === "string" && value.toLowerCase().includes(c.contains.replace(/\\(.)/g, "$1").toLowerCase());
      if (c.some) return state.details.some((d) => d.contactId === row.id && matches(d, c.some as Where));
      if (c.notIn) return !c.notIn.includes(value);
      if (c.in) return c.in.includes(value);
      // Fail loudly on an operator this mock does not understand, so a changed query cannot pass for the wrong reason.
      throw new Error("palette test mock: unknown filter " + JSON.stringify(cond));
    }
    return row[key] === cond;
  });
}

function table(rows: () => Row[], sortKey: string) {
  return {
    findMany: async (args: { where: Where; orderBy?: unknown; take?: number; select?: Record<string, boolean> }) => {
      const hit = rows().filter((r) => matches(r, args.where)).sort((a, b) => String(a[sortKey]).localeCompare(String(b[sortKey])) || String(a.id).localeCompare(String(b.id)));
      const taken = args.take === undefined ? hit : hit.slice(0, args.take);
      return taken.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => args.select?.[k])));
    },
  };
}

vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: (ctx: { workspaceId: string }) => {
    state.scopes.push(ctx.workspaceId);
    const ws = (rows: Row[]) => rows.filter((r) => r.workspaceId === ctx.workspaceId);
    return {
      company: table(() => ws(state.companies), "name"),
      contact: table(() => ws(state.contacts), "fullName"),
      contactDetail: table(() => ws(state.details), "id"),
    };
  },
}));
vi.mock("@/lib/permissions/require-permission", () => ({
  requirePermission: async (_ctx: unknown, resource: string) => {
    if (state.denied.has(resource)) throw new PermissionError("No.");
  },
}));
vi.mock("@/server/companies/company-filter-where", () => ({ buildCompanyWhere: sideWhere }));

const ctx = { userId: "u", workspaceId: "w1", roleId: "r", actor: "person", channel: "portal" } as never;

function company(id: string, name: string, extra: Row = {}): Row {
  return { id, name, uen: null, deletedAt: null, workspaceId: "w1", side: false, ...extra };
}
function contact(id: string, fullName: string, extra: Row = {}): Row {
  return { id, fullName, corporateName: null, deletedAt: null, workspaceId: "w1", ...extra };
}

beforeEach(() => {
  state.companies = [];
  state.contacts = [];
  state.details = [];
  state.denied = new Set();
  state.scopes = [];
  sideWhere.mockClear();
});

describe("paletteCompanies", () => {
  it("lists own-name matches before side matches, even when the side match sorts first", async () => {
    state.companies = [company("a", "Alpha Pte Ltd", { side: true }), company("z", "Zeta Kopi"), company("c", "Charlie Pte", { side: true })];
    const rows = await paletteCompanies(ctx, "kopi", 6);
    expect(rows.map((r) => r.id)).toEqual(["z", "a", "c"]);
  });

  it("returns at most the limit and skips the side query when own matches fill it", async () => {
    state.companies = Array.from({ length: 10 }, (_, i) => company("c" + i, "Kopi " + i));
    const rows = await paletteCompanies(ctx, "kopi", 6);
    expect(rows).toHaveLength(6);
    expect(sideWhere).not.toHaveBeenCalled();
  });

  it("runs the side query when own matches do not fill the limit", async () => {
    state.companies = [company("z", "Zeta Kopi"), company("a", "Alpha", { side: true })];
    await paletteCompanies(ctx, "kopi", 6);
    expect(sideWhere).toHaveBeenCalledTimes(1);
  });

  it("never repeats a company across the two steps", async () => {
    state.companies = [company("a", "Kopi One", { side: true }), company("b", "Other", { side: true })];
    const rows = await paletteCompanies(ctx, "kopi", 6);
    expect(rows.map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("matches the UEN, ignores deleted companies and stays in the workspace", async () => {
    state.companies = [
      company("a", "Mei Ling Tan Pte", { uen: "201912345K" }),
      company("b", "Gone Kopi", { deletedAt: new Date() }),
      company("c", "Kopi Other Workspace", { workspaceId: "w2" }),
    ];
    expect((await paletteCompanies(ctx, "2019123", 6)).map((r) => r.id)).toEqual(["a"]);
    expect(await paletteCompanies(ctx, "kopi", 6)).toEqual([]);
    expect(new Set(state.scopes)).toEqual(new Set(["w1"]));
  });

  it("needs companies:read", async () => {
    state.denied.add("companies");
    await expect(paletteCompanies(ctx, "kopi", 6)).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("paletteContacts", () => {
  it("lists own-name matches first, then email or phone matches, at most the limit", async () => {
    state.contacts = [contact("a", "Aaron Lim"), contact("b", "Mei Ling Tan"), contact("c", "Zoe Mei"), contact("d", "Bala")];
    state.details = [{ id: "d1", contactId: "a", detailType: "EMAIL", value: "mei.ling@example.test", deletedAt: null, workspaceId: "w1" }];
    const rows = await paletteContacts(ctx, "mei", 6);
    expect(rows.map((r) => r.id)).toEqual(["b", "c", "a"]);
    const capped = await paletteContacts(ctx, "mei", 2);
    expect(capped.map((r) => r.id)).toEqual(["b", "c"]);
  });

  it("never matches an ID number", async () => {
    state.contacts = [contact("a", "Aaron Lim", { idNumber: "S1234567D" })];
    state.details = [{ id: "d1", contactId: "a", detailType: "ID_NUMBER", value: "S1234567D", deletedAt: null, workspaceId: "w1" }];
    expect(await paletteContacts(ctx, "S1234567", 6)).toEqual([]);
  });

  it("does not repeat a contact that matches by name and by email", async () => {
    state.contacts = [contact("a", "Mei Ling Tan")];
    state.details = [{ id: "d1", contactId: "a", detailType: "EMAIL", value: "mei@example.test", deletedAt: null, workspaceId: "w1" }];
    expect((await paletteContacts(ctx, "mei", 6)).map((r) => r.id)).toEqual(["a"]);
  });

  it("stays in the workspace and skips deleted rows", async () => {
    state.contacts = [contact("a", "Mei Other", { workspaceId: "w2" }), contact("b", "Mei Gone", { deletedAt: new Date() })];
    state.details = [{ id: "d1", contactId: "a", detailType: "EMAIL", value: "mei@x.test", deletedAt: null, workspaceId: "w2" }];
    expect(await paletteContacts(ctx, "mei", 6)).toEqual([]);
  });

  it("matches a typed % or _ literally, never as a wildcard", async () => {
    state.companies = [company("a", "Kopi 50% Off"), company("b", "Kopi 500 Off"), company("c", "Kopi_Lane"), company("d", "Kopi Lane")];
    state.contacts = [contact("a", "Mei 100% Tan"), contact("b", "Mei 1000 Tan")];
    expect((await paletteCompanies(ctx, "50%", 6)).map((r) => r.id)).toEqual(["a"]);
    expect((await paletteCompanies(ctx, "kopi_", 6)).map((r) => r.id)).toEqual(["c"]);
    expect((await paletteContacts(ctx, "100%", 6)).map((r) => r.id)).toEqual(["a"]);
    expect(await paletteCompanies(ctx, "%", 6)).toHaveLength(1);
  });

  it("orders detail matches by name, skips deleted contacts and listed ones before the limit", async () => {
    state.contacts = [contact("a", "Zed Lim"), contact("b", "Abel Lim"), contact("c", "Mei Own"), contact("d", "Gone Lim", { deletedAt: new Date() })];
    const mail = (id: string, contactId: string) => ({ id, contactId, detailType: "EMAIL", value: "x@mei.test", deletedAt: null, workspaceId: "w1" });
    state.details = [mail("d1", "a"), mail("d2", "b"), mail("d3", "c"), mail("d4", "d")];
    expect((await paletteContacts(ctx, "mei", 6)).map((r) => r.id)).toEqual(["c", "b", "a"]);
    expect((await paletteContacts(ctx, "mei", 2)).map((r) => r.id)).toEqual(["c", "b"]);
  });

  it("needs contacts:read", async () => {
    state.denied.add("contacts");
    await expect(paletteContacts(ctx, "mei", 6)).rejects.toBeInstanceOf(PermissionError);
  });
});
