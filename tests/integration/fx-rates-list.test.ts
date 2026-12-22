import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countRates } from "@/server/fx/count-rates";
import { listRates } from "@/server/fx/list-rates";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const created: string[] = [];

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, [["fx", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const rate = (sourceCurrency: string, rateDate: string, rateType: "MAS_MONTHLY_RATE" | "MAS_DAILY_RATE" | "MANUAL_RATE", value: string) =>
    db.exchangeRate.create({ data: { workspaceId: ws.id, sourceCurrency, rate: value, inverseRate: "1", rateDate: new Date(rateDate + "T00:00:00Z"), rateType } });
  return { ctx: personCtx(user.id, ws.id, role.id), rate };
}

describe("exchange rates list, search and latest view", () => {
  it("searches the currency code or the source name in the database", async () => {
    const t = await tenant("fx-search");
    await t.rate("USD", "2026-09-01", "MAS_MONTHLY_RATE", "1.3");
    await t.rate("EUR", "2026-09-01", "MANUAL_RATE", "1.5");
    expect((await listRates(t.ctx, { q: "usd" })).map((r) => r.sourceCurrency)).toEqual(["USD"]);
    expect((await listRates(t.ctx, { q: "manual" })).map((r) => r.sourceCurrency)).toEqual(["EUR"]);
    expect(await countRates(t.ctx, { q: "mas" })).toEqual({ all: 1, latest: 1 });
  });

  it("gives the newest rate of each currency, a manual rate winning a tie, without the 500-row cap", async () => {
    const t = await tenant("fx-latest");
    await t.rate("USD", "2026-08-01", "MAS_MONTHLY_RATE", "1.2");
    await t.rate("USD", "2026-09-01", "MAS_MONTHLY_RATE", "1.3");
    await t.rate("USD", "2026-09-01", "MANUAL_RATE", "1.31");
    await t.rate("EUR", "2026-07-01", "MAS_MONTHLY_RATE", "1.5");
    const latest = await listRates(t.ctx, { view: "latest" });
    expect(latest.map((r) => [r.sourceCurrency, r.rateDayKey, r.rateType])).toEqual([
      ["EUR", "2026-07-01", "MAS_MONTHLY_RATE"],
      ["USD", "2026-09-01", "MANUAL_RATE"],
    ]);
    expect(await countRates(t.ctx, {})).toEqual({ all: 4, latest: 2 });
    expect((await listRates(t.ctx, { view: "latest", to: "2026-08-31" })).map((r) => r.rateDayKey)).toEqual(["2026-07-01", "2026-08-01"]);
  });

  it("pages the whole list, sorting every page by the column and never repeating or missing a rate", async () => {
    const t = await tenant("fx-paging");
    const rates: [string, string][] = [["AUD", "1.1"], ["CAD", "1.9"], ["EUR", "1.5"], ["GBP", "1.7"], ["JPY", "0.9"]];
    for (const [code, value] of rates) await t.rate(code, "2026-09-01", "MAS_MONTHLY_RATE", value);
    const codes = async (input: object) => (await listRates(t.ctx, { pageSize: 2, ...input })).map((r) => r.sourceCurrency);
    // By rate, high to low: the order holds across the pages, not inside one page.
    expect(await codes({ sort: "rate", dir: "desc", page: 1 })).toEqual(["CAD", "GBP"]);
    expect(await codes({ sort: "rate", dir: "desc", page: 2 })).toEqual(["EUR", "AUD"]);
    expect(await codes({ sort: "rate", dir: "desc", page: 3 })).toEqual(["JPY"]);
    // Same-day rates keep one order without a sort too.
    expect([...(await codes({ page: 1 })), ...(await codes({ page: 2 })), ...(await codes({ page: 3 }))]).toEqual(["AUD", "CAD", "EUR", "GBP", "JPY"]);
    // The latest view sorts its whole short list, then cuts it.
    expect(await codes({ view: "latest", sort: "rate", dir: "desc", page: 2 })).toEqual(["EUR", "AUD"]);
  });
});
