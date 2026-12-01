import { PAGES } from "@/lib/nav/routes";

export interface NewMenuItem {
  label: string;
  href: string;
}

// Each action points at a page from the nav map, so the link is the map's path.
const ACTIONS: ReadonlyArray<{ pageId: string; label: string }> = [
  { pageId: "companies", label: "Add a company" },
  { pageId: "contacts", label: "Add a contact" },
  { pageId: "tasks", label: "Start a task" },
  { pageId: "generate", label: "Generate a document" },
  { pageId: "envnew", label: "Send for e-signature" },
  { pageId: "agreementnew", label: "Start a service agreement" },
  { pageId: "vault", label: "Upload to the vault" },
  { pageId: "intake", label: "Upload a BizFile" },
];

/** The New menu entries, resolved against the nav map. Actions whose page is missing from the map are left out. */
export function newMenuItems(): NewMenuItem[] {
  const items: NewMenuItem[] = [];
  for (const action of ACTIONS) {
    const page = PAGES.find((p) => p.id === action.pageId);
    if (page) items.push({ label: action.label, href: page.path });
  }
  return items;
}
