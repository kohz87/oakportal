import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { ServiceModel } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { serviceNodes } from "./service-nodes";

type Setting = { newPage: boolean; align: string | null; startsPage: boolean; model?: ServiceModel; print?: (nodes: readonly TiptapNode[]) => string };

// The services of an agreement, each with its scope of work. Each one after the first starts a new page, and with newPage the first does too,
// unless the block already starts one (startsPage). Their HTML was cleaned when the agreement was read (agreement-service-html.ts). With a model line they are set like it, printed by print.
export function serviceSectionsHtml(services: OakDocAgreement["services"], { newPage, align, startsPage, model, print }: Setting): string {
  return services
    .map(({ html }, index) => {
      const styles = [align ? "text-align:" + align : "", index > 0 || (newPage && !startsPage) ? "break-before:page" : ""].filter(Boolean);
      const wording = model && print ? print(serviceNodes(html, model)) : html;
      return "<div" + (styles.length > 0 ? ' style="' + styles.join(";") + '"' : "") + ">" + (wording.trim() === "" ? "<p><br></p>" : wording) + "</div>";
    })
    .join("\n");
}
