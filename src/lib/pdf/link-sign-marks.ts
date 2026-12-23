import { randomBytes } from "node:crypto";
import { parseDocument } from "htmlparser2";
import { signMarkSchema, type SignMark } from "@/lib/templates/signatures/sign-mark";

// room: how far the box of a line reaches above and below it, in points.
export type LinkedSignMarks = { html: string; marks: { url: string; mark: SignMark; room?: { above: number; below: number } }[] };

const MARKED = /<span data-sign="([^"]*)"(?: data-room="([\d.]+) ([\d.]+) ([01])")?>([\s\S]*?)<\/span>/g;

// Turns the marked lines of the signature blocks into links to addresses that exist nowhere, so that Chrome writes the exact box of each into
// the PDF. Only the copy being printed has them: read-sign-anchors.ts reads the boxes and takes the links out again. The addresses are
// made anew each time, so no link in the text itself can pass for one. A mark that is damaged, or comes a second time, is printed without a link.
export function linkSignMarks(html: string): LinkedSignMarks {
  const host = "https://sign-" + randomBytes(16).toString("hex") + ".invalid/";
  const marks: LinkedSignMarks["marks"] = [];
  const linked = html.replace(MARKED, (_whole, written: string, above: string | undefined, below: string | undefined, wide: string | undefined, inner: string) => {
    let value: unknown = null;
    try {
      // The browser's own reading of the attribute, so every escaped character comes back.
      value = JSON.parse((parseDocument("<i a=\"" + written + "\"></i>").children[0] as { attribs?: Record<string, string> } | undefined)?.attribs?.a ?? "");
    } catch {
      return inner;
    }
    const parsed = signMarkSchema.safeParse(value);
    if (!parsed.success || marks.some(({ mark }) => mark.key === parsed.data.key)) return inner;
    const url = host + marks.length;
    // The box reaches over the room beside the line and moves nothing.
    const room = above === undefined ? "" : ";padding:" + above + "pt 0 " + below + "pt;margin:-" + above + "pt 0 -" + below + "pt" + (wide === "1" ? ";width:100%" : "");
    marks.push({ url, mark: parsed.data, ...(above === undefined ? {} : { room: { above: Number(above), below: Number(below) } }) });
    return '<a href="' + url + '" style="display:inline-block;color:inherit;text-decoration:none' + room + '">' + inner + "</a>";
  });
  return { html: linked, marks };
}
