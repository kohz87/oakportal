import type { Ctx } from "@/lib/ctx/types";
import { AppError, NotFoundError } from "@/lib/errors";
import { isMissingFileError } from "@/lib/storage/is-missing-file-error";
import { readStoredFile } from "@/lib/storage/read-file";
import { StoredFileDamagedError } from "@/lib/storage/stored-file-damaged-error";
import { wordFileHasNotice } from "@/lib/templates/word-section/word-file-has-notice";

// What keeps a Word document made here from going out, by its file: "notice" when it holds one of Oakcloud's, otherwise in words why nobody can tell. Null when nothing does.
export async function wordLetterProblem(ctx: Ctx, letter: { title: string; status: string; docxFileId: string | null }): Promise<"notice" | { problem: string } | null> {
  const file = "The Word file of " + letter.title;
  const again = (letter.status === "FINALIZED" ? " Unlock it, make" : " Make") + " it again, and read it before it goes out.";
  if (!letter.docxFileId) return { problem: file + " is missing, so nobody can check what it says." + again };
  try {
    return (await wordFileHasNotice((await readStoredFile(ctx, letter.docxFileId)).bytes)) ? "notice" : null;
  } catch (err) {
    if (isMissingFileError(err) || err instanceof NotFoundError) return { problem: file + " is missing, so nobody can check what it says." + again };
    if (err instanceof AppError || err instanceof StoredFileDamagedError) return { problem: file + " can't be read, so nobody can check what it says." + again };
    return { problem: file + " couldn't be read just now. Try again in a moment." };
  }
}
