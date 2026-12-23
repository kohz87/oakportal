import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import type { PageMargins } from "@/lib/templates/template-page-css";

// The page margins one version of a document has of its own, or null for the workspace's: read from its page, or from its text when it is a live one, which keeps no page.
export function versionMargins(version: { content: string | null; contentJson: unknown }): PageMargins | null {
  return version.content === null ? ownMarginsOf(version.contentJson) : marginsInPage(version.content);
}
