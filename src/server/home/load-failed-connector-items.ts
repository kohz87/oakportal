import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";

// Enabled connectors whose last connection test failed. Only the name is read, never the settings.
export async function loadFailedConnectorItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  // Connectors belong to no company, so a company view leaves them out.
  if (companyId || !(await hasPermission(ctx, "connectors", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { lastTestStatus: "FAILED" as const, status: "ENABLED" as const };
  const [count, rows] = await Promise.all([
    scoped.connector.count({ where }),
    scoped.connector.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, name: true },
    }),
  ]);
  return {
    count,
    items: rows.map((row) => ({
      id: "connector-" + row.id,
      source: "failed-connector" as const,
      title: row.name,
      context: "The last connection test failed. Check its settings.",
      href: "/setup/connectors",
      tone: "red" as const,
      companyId: null,
      companyName: null,
      dayKey: null,
      pill: null,
      scoreDrafted: false,
    })),
  };
}
