import { newMenuItems, type NewMenuItem } from "@/components/shell/new-menu-items";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";

// The New menu entries this person may finish: every permission an entry needs must be held.
export async function loadNewMenuItems(ctx: Ctx): Promise<NewMenuItem[]> {
  const items = newMenuItems();
  const allowed = await Promise.all(
    items.map(async (item) => {
      const checks = await Promise.all(item.needs.map(([resource, action]) => hasPermission(ctx, resource, action)));
      return checks.every(Boolean);
    }),
  );
  return items.filter((_item, index) => allowed[index]);
}
