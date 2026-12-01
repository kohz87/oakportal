import { SECTIONS, sectionOfPath } from "@/lib/nav/routes";

/** The dock item lit for a path. Profile pages (reached from the avatar menu: signature specimen, earlier questions) belong to no dock item, so nothing is lit and the dock does not suggest the person is on Home. */
export function dockSection(pathname: string): (typeof SECTIONS)[number]["id"] | null {
  const section = sectionOfPath(pathname);
  return section === "profile" ? null : section;
}
