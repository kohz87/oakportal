import { endSentence } from "@/lib/labels/end-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { joinNames } from "@/lib/labels/join-names";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { finaliseGeneratedDocument } from "../finalise-generated-document";
import { EnvelopeStop } from "./envelope-stop";
import type { BatchDocument } from "./load-batch-company";

// Finalises the drafts among one company's documents, each only at the revision and under the name that was checked. When one cannot be after all (somebody saved it a moment ago), the
// others stay finalised, so the stop names them and says what to do next.
export async function finaliseDrafts(ctx: Ctx, documents: readonly Pick<BatchDocument, "id" | "title" | "status" | "revision">[]): Promise<void> {
  const done = documents.filter(({ status }) => status !== "DRAFT").map(({ title }) => title);
  for (const { id, title, revision, status } of documents) {
    if (status !== "DRAFT") continue;
    try {
      // Filed in SharePoint only when all have signed.
      await finaliseGeneratedDocument(ctx, { documentId: id }, { queueSharePointFiling: false, seen: { revision, title } });
    } catch (err) {
      if (!(err instanceof AppError)) logUnexpectedError("finalising a document for its envelope", err);
      const why = err instanceof AppError ? err.message : title + " could not be finalised.";
      const already = done.length === 0 ? "" : endSentence(" Already finalised: " + joinNames(done));
      throw new EnvelopeStop("unfinished", why + already + " There is no envelope yet. Check " + title + ", then try again.", [id]);
    }
    done.push(title);
  }
}
