import type { GeneratedDocument, GeneratedDocumentVersion } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { DiffBlock } from "@/lib/diff/diff-types";
import { htmlToBlocks } from "@/lib/diff/html-to-blocks";
import { wordToBlocks } from "@/lib/diff/word-to-blocks";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { readStoredLive } from "../live/read-stored-live";
import { isWordDocument } from "../is-word-document";
import { readEditableHtml } from "../read-editable-html";
import { readVersionWordFile } from "./read-version-word-file";

// The words of one version, to compare, or null when they cannot be read: its Word file is gone, damaged or out of reach just now. The text of a text document is
// read as the editor would open it, so the marks printed around a missing field do not count as a change.
export async function readVersionBlocks(ctx: Ctx, doc: GeneratedDocument, version: GeneratedDocumentVersion): Promise<DiffBlock[] | null> {
  const live = readStoredLive(version);
  // A live version holds no printed page; its ID numbers stay masked here.
  if (live) return htmlToBlocks(readEditableHtml(renderLiveHtml(live)));
  if (!isWordDocument({ ...doc, contentJson: version.contentJson })) return version.content === null ? null : htmlToBlocks(readEditableHtml(version.content));
  const bytes = await readVersionWordFile(ctx, doc, version).catch(() => null);
  return bytes ? wordToBlocks(bytes).catch(() => null) : null;
}
