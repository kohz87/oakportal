import { SAMPLE_AGREEMENT } from "../../../src/lib/templates/agreement/sample-agreement";
import type { OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { renderTemplateHtml } from "../../../src/lib/templates/render-template-html";
import { repeatListTag } from "../../../src/lib/templates/repeats/repeat-list-tag";
import { listSections } from "../../../src/lib/templates/sections/list-sections";
import { prepareTemplateWrite } from "../../../src/server/templates/prepare-template-write";

// The printable page of a converted template, as it is stored, filled with the made-up answers its Word file was filled with (sample-fill.ts).
export function sampleHtml({ doc, repeats }: Pick<ConvertedOakDoc, "doc" | "repeats">, fill: OakDocFill, data: Record<string, unknown>): string {
  const lists = Object.fromEntries(
    listSections(doc).flatMap(({ attrs }) => {
      const tag = attrs.repeat === "resolutions" ? null : repeatListTag(attrs);
      return tag ? [[tag, (fill.items[repeats[attrs.id] ?? ""] ?? []).map(({ values }, index) => ({ key: String(index + 1), values }))]] : [];
    }),
  );
  return renderTemplateHtml({ contentJson: prepareTemplateWrite(doc).contentJson, data: { ...data, ...lists }, partials: [], agreement: SAMPLE_AGREEMENT });
}
