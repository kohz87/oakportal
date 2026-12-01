import { SECTIONS, sectionOfPath } from "@/lib/nav/routes";

/** The dock item lit for a path. Profile pages (reached from the avatar menu) have no dock item of their own, so they light Home; no page leaves the dock unlit except an unknown path. */
export function dockSection(pathname: string): (typeof SECTIONS)[number]["id"] | null {
  const section = sectionOfPath(pathname);
  return section === "profile" ? "home" : section;
}
