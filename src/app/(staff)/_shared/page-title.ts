import { requireCtx } from "@/lib/auth/require-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type TitledRecord = "company" | "contact" | "task";

const FALLBACK: Record<TitledRecord, string> = { company: "Client page", contact: "Contact", task: "Task" };
const MAX_NAME = 60;

// The browser-tab title of a page about one record: its own name ("Kopi Lane Holdings Pte Ltd · Oakportal"), cut to a tab-friendly
// length. When the record cannot be read (missing, or no access) the title is the page's plain name; a title never breaks the page.
export async function pageTitle(kind: TitledRecord, id: string): Promise<string> {
  try {
    const ctx = await requireCtx();
    const db = getScopedDb(ctx);
    let name: string | null | undefined;
    if (kind === "company") {
      await requirePermission(ctx, "companies", "read");
      name = (await db.company.findFirst({ where: { id, deletedAt: null }, select: { name: true } }))?.name;
    } else if (kind === "contact") {
      await requirePermission(ctx, "contacts", "read");
      name = (await db.contact.findFirst({ where: { id, deletedAt: null }, select: { fullName: true } }))?.fullName;
    } else {
      await requirePermission(ctx, "tasks", "read");
      name = (await db.task.findFirst({ where: { id, deletedAt: null }, select: { title: true } }))?.title;
    }
    const clean = name?.trim();
    if (!clean) return FALLBACK[kind] + " · Oakportal";
    return (clean.length > MAX_NAME ? clean.slice(0, MAX_NAME - 1).trimEnd() + "…" : clean) + " · Oakportal";
  } catch {
    return FALLBACK[kind] + " · Oakportal";
  }
}
