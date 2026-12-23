import { z } from "zod";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";

const MAX_WORDING = 20_000_000;

// The documents of a saved batch somebody wrote in, by company then template: each checked as any stored live document is.
export const keptWordingSchema = z
  .record(
    z.string().max(64),
    z.record(
      z.string().max(64),
      z.object({ doc: z.unknown(), state: z.unknown() }).transform(({ doc, state }, ctx) => {
        try {
          return checkLiveJson({ contentJson: doc, liveState: state });
        } catch {
          ctx.addIssue({ code: "custom", message: "The text of one document is not valid." });
          return z.NEVER;
        }
      }),
    ),
  )
  .refine((wording) => JSON.stringify(wording).length <= MAX_WORDING, { message: "There is too much text in these documents to save them together. Create some of them first." });
