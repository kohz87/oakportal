import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { normaliseSignaturePng } from "./normalise-signature-png";

export interface SavedPicture {
  dataUrl: string;
  sha256: string;
}

// The person's saved signature and initials, normalised as a submitted picture is, with the hash the server compares against.
// A picture that cannot be read counts as not saved.
export async function loadSavedSpecimen(
  ctx: Ctx,
  userId: string,
): Promise<{ signature: SavedPicture | null; initials: SavedPicture | null }> {
  const row = await getScopedDb(ctx).signatureSpecimen.findFirst({
    where: { userId },
    select: { signatureFileId: true, initialsFileId: true },
  });
  const read = async (fileId: string | null): Promise<SavedPicture | null> => {
    if (!fileId) return null;
    try {
      const { bytes } = await readStoredFile(ctx, fileId);
      const normalised = normaliseSignaturePng(bytes);
      return {
        dataUrl: "data:image/png;base64," + Buffer.from(normalised).toString("base64"),
        sha256: createHash("sha256").update(normalised).digest("hex"),
      };
    } catch {
      return null;
    }
  };
  return { signature: await read(row?.signatureFileId ?? null), initials: await read(row?.initialsFileId ?? null) };
}
