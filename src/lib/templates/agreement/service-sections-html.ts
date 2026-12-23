import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";

// The services of an agreement, each with its scope of work. Each one after the first starts a new page, and with newPage the first does too,
// unless the block already starts one (startsPage). Their HTML was cleaned when the agreement was read (agreement-service-html.ts).
export function serviceSectionsHtml(services: OakDocAgreement["services"], { newPage, align, startsPage }: { newPage: boolean; align: string | null; startsPage: boolean }): string {
  return services
    .map(({ html }, index) => {
      const styles = [align ? "text-align:" + align : "", index > 0 || (newPage && !startsPage) ? "break-before:page" : ""].filter(Boolean);
      return "<div" + (styles.length > 0 ? ' style="' + styles.join(";") + '"' : "") + ">" + (html.trim() === "" ? "<p><br></p>" : html) + "</div>";
    })
    .join("\n");
}
