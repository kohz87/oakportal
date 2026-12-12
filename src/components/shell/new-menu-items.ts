import { PAGES } from "@/lib/nav/routes";
import type { PermissionResource } from "@/lib/permissions/resources";
import type { PermissionActionInput } from "@/lib/permissions/to-permission-action";

export interface NewMenuItem {
  label: string;
  href: string;
  /** Every permission the person needs to finish this action. */
  needs: ReadonlyArray<readonly [PermissionResource, PermissionActionInput]>;
}

// Each action points at a page from the nav map, so the link is the map's path.
const ACTIONS: ReadonlyArray<{ pageId: string; label: string; needs: NewMenuItem["needs"] }> = [
  { pageId: "companynew", label: "Add a company", needs: [["companies", "create"]] },
  { pageId: "contactnew", label: "Add a contact", needs: [["contacts", "create"]] },
  { pageId: "tasks", label: "Start a task", needs: [["tasks", "create"]] },
  { pageId: "generate", label: "Generate a document", needs: [["generation", "create"]] },
  { pageId: "envnew", label: "Prepare an e-sign envelope", needs: [["esigning", "create"]] },
  { pageId: "agreementnew", label: "Start a service agreement", needs: [["billing", "create"]] },
  { pageId: "vaultupload", label: "Upload to the vault", needs: [["vault", "create"]] },
  // The upload stores the file, files it as a BizFile and puts what was read in the intake inbox.
  { pageId: "bizfile", label: "Upload a BizFile", needs: [["vault", "create"], ["vault", "update"], ["intake", "create"]] },
];

/** The New menu entries, resolved against the nav map. Actions whose page is missing from the map are left out. */
export function newMenuItems(): NewMenuItem[] {
  const items: NewMenuItem[] = [];
  for (const action of ACTIONS) {
    const page = PAGES.find((p) => p.id === action.pageId);
    if (page) items.push({ label: action.label, href: page.path, needs: action.needs });
  }
  return items;
}
