import type { Node as ProseNode } from "@tiptap/pm/model";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { PrintedCopy } from "@/lib/templates/sheets/sheet-types";
import { readLiveEditor } from "../read-live-editor";
import { tagPlaces } from "./tag-places";
import { withRule } from "./with-rule";

// A live document as it prints (print-live-html.ts), with its ID numbers masked as on the screen.
export function printLive(doc: ProseNode, follows: boolean): PrintedCopy {
  const live = readLiveEditor(doc);
  return { body: renderLiveHtml({ ...live, doc: withRule(tagPlaces(doc, live.doc, 0), follows) }), font: pageLetterOf(live.doc) ?? "gelasio", ownNumbers: false };
}
