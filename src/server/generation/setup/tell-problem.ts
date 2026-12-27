import { PermissionError, ValidationError } from "@/lib/errors";

// Something that keeps documents from being made, in words. key: the question it is about; templateId: the one document it is about, else it
// is the company's or the batch's. gone: the person or fee chosen for key is not there any more, so the choice is taken back (person: which one of a list).
// sectionId: the section it is about, which can be left out of the document.
// text: it is in the text of the template itself, so a newer text of it may be the way on.
// dropped: with gone, the sections whose switches mean nothing any more.
// given: resolutions somebody gave this document stop it, and leaving them out is the way on.
export type SetupProblem = { message: string; key?: string; templateId?: string; gone?: true; person?: string; given?: "resolutions"; sectionId?: string; text?: true; dropped?: string[] };
// Given to the readers below by the preview: what would stop a batch is told, and the document is shown with the rest.
export type TellProblem = (problem: SetupProblem) => void;

// Runs one check that would stop the batch. With tell, a refusal is told and the answer is null; without, it stops the batch as ever.
export async function tellProblem<T>(tell: TellProblem | undefined, about: Omit<SetupProblem, "message">, check: () => Promise<T>): Promise<T | null> {
  if (!tell) return check();
  try {
    return await check();
  } catch (err) {
    if (!(err instanceof ValidationError || err instanceof PermissionError)) throw err;
    tell({ ...about, message: err.message });
    return null;
  }
}
