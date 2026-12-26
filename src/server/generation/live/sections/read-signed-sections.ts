import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { MAX_LIVE_JSON } from "../accept-shown-live";
import { sectionMac } from "./signed-section";

export const signedSectionsSchema = z.array(z.strictObject({ json: z.string().max(MAX_LIVE_JSON), mac: z.string().max(100) })).max(300);

// The sections handed back with a document that is saved, as this server made them for it. One that was changed, or made for another document, is refused.
export function readSignedSections(ctx: Ctx, documentId: string, signed: z.output<typeof signedSectionsSchema>): LiveDocument[] {
  return signed.map(({ json, mac }) => {
    const [given, right] = [Buffer.from(mac, "utf8"), Buffer.from(sectionMac(ctx.workspaceId, documentId, json), "utf8")];
    if (given.length !== right.length || !timingSafeEqual(given, right)) throw new ValidationError("A section that was added is not the one made for this document. Take it out and add it again.");
    return JSON.parse(json) as LiveDocument;
  });
}
