import { randomBytes } from "node:crypto";
import { parseDocument } from "htmlparser2";
import { signMarkSchema, type SignMark } from "@/lib/templates/signatures/sign-mark";

export type LinkedSignMarks = { html: string; marks: { url: string; mark: SignMark }[] };

const MARKED = /<span data-sign="([^"]*)">([\s\S]*?)<\/span>/g;

// Turns the marked lines of the signature blocks into links to addresses that exist nowhere, so that Chrome writes the exact box of each into
// the PDF. Only the copy being printed has them: read-sign-anchors.ts reads the boxes and takes the links out again. The addresses are
// made anew each time, so no link in the text itself can pass for one. A mark that is damaged, or comes a second time, is printed without a link.
export function linkSignMarks(html: string): LinkedSignMarks {
  const host = "https://sign-" + randomBytes(16).toString("hex") + ".invalid/";
  const marks: LinkedSignMarks["marks"] = [];
  const linked = html.replace(MARKED, (_whole, written: string, inner: string) => {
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
    marks.push({ url, mark: parsed.data });
    return '<a href="' + url + '" style="display:inline-block;color:inherit;text-decoration:none">' + inner + "</a>";
  });
  return { html: linked, marks };
}
