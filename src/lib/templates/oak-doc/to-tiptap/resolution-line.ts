import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { ResolutionPrototype } from "@/lib/templates/oak-doc/resolution-prototype";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter } from "./convert-types";
import { joinLooks } from "./join-looks";
import { letterMarks } from "./letter-marks";
import { paragraphSpacing } from "./paragraph-spacing";
import { runMarks } from "./run-marks";
import { WORD_ALIGN } from "./word-align";

const KEYS = { subject: SUBJECT_LINE_KEY, heading: "resolution.heading", wording: "resolution.wording" } as const;

// One line of the numbered resolutions, set as filling the Word file sets it (resolution-paragraph.ts): in the look of the slot's first paragraph and first words; the subject and the
// heading in bold, the heading without the slot's indent; and a blank line in the wording starts a new paragraph.
export function resolutionLine(cx: Converter, { paragraphProperties, runProperties }: ResolutionPrototype, kind: keyof typeof KEYS): TiptapNode {
  const named = childNamed(paragraphProperties, "w:pStyle")?.attribs["w:val"] ?? "";
  const plain = cx.styles.get(cx.defaults?.plain ?? "");
  const style = cx.styles.get(named);
  const under = joinLooks(cx.defaults?.look ?? new Set(), new Set((style ?? plain)?.marks));
  const looks = runMarks(runProperties, under);
  const letters = letterMarks(cx, looks);
  const inCapitals = looks.has("caps") || looks.has("smallcaps");
  const marks: TiptapMark[] = [
    ...letters,
    // A heading is bold by itself.
    ...(kind === "subject" || (kind === "wording" && looks.has("bold")) ? [{ type: "bold" }] : []),
    ...["italic", "underline", "strike"].filter((mark) => looks.has(mark)).map((type) => ({ type })),
    ...(kind === "wording" || inCapitals ? [{ type: FIELD_LOOK, attrs: { date: null, letterCase: inCapitals ? "upper" : null, paragraphs: kind === "wording" } }] : []),
  ];
  const align = WORD_ALIGN[childNamed(paragraphProperties, "w:jc")?.attribs["w:val"] ?? ""];
  const attrs = { ...(kind === "heading" ? { level: 3 } : {}), ...(align ? { textAlign: align } : {}) };
  const node: TiptapNode = { type: kind === "heading" ? "heading" : "paragraph", ...(Object.keys(attrs).length > 0 ? { attrs } : {}), content: [{ type: "text", text: "{{" + KEYS[kind] + "}}", ...(marks.length > 0 ? { marks } : {}) }] };
  const { spacing, known } = paragraphSpacing(cx, paragraphProperties, style ?? plain, false);
  const own = letters[0]?.attrs;
  if (known) cx.spacings.push(spacing);
  cx.formats.set(node, { spacing: kind === "heading" ? { ...spacing, left: 0, first: 0 } : spacing, known, style: named, mark: { font: isFontKey(own?.fontFamily) ? own.fontFamily : null, pt: sizeInPoints(own?.fontSize as string | null) }, place: cx.place });
  return node;
}
