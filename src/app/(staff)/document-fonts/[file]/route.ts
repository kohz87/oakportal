import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { FONT_FACES } from "@/lib/pdf-fonts/font-faces";
import { bundledFonts } from "@/lib/pdf-fonts/bundled-fonts";
import { readFontFile } from "@/lib/pdf-fonts/read-font-file";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";

// One file of a bundled document font, for the editors (styles/document-fonts.css). Only the files of the list, and only those that are there.
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  try {
    await requireCtx();
    const { file } = await context.params;
    const known = bundledFonts().some((key) => FONT_FACES.some((face) => DOCUMENT_FONTS[key].files + "-" + face.file + ".ttf" === file));
    if (!known) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(readFontFile(file)), {
      headers: { "Content-Type": "font/ttf", "Cache-Control": "private, max-age=604800", "X-Content-Type-Options": "nosniff" },
    });
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Document font download failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
