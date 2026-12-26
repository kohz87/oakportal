import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import { readWordPin } from "@/lib/templates/word-section/read-word-pin";
import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { scopeTextProblem } from "@/lib/templates/word-section/scope-text-problem";
import { isTemplateAssetKey } from "@/server/migration-import/template-files/is-template-asset-key";
import { readLibraryScope, type ScopeText, type ScopeUnread } from "./read-library-scope";

export type ScopeItem = { id: string; sowPartialId: string; partialVersion: number; partialContentSnapshot: string; createdAt: Date };

// The wording in Setup now, for a scope whose agreed wording cannot print. It is only offered: nobody's agreement takes it by itself. agreedAt: when the agreed version was
// published, or null when that is not known; the service was put on the agreement at takenAt.
export type ScopeOffer = { version: number; at: Date; agreedVersion: number; agreedAt: Date | null; takenAt: Date };
// inBin: the section is in the recycle bin, so Setup offers nothing until it is restored. isLost: nothing of the agreed wording is kept here, neither as text nor as a Word file that can be read now.
// tryAgain: a file was not given by the disk just now, its own or the one in Setup, so nobody knows yet: nothing is offered.
// contentJson: the text a Word file or an earlier version was read as; loadScopeDocs finds it for a copy that is text.
export type ScopeWording = { content: string; contentJson?: unknown } | { problem: string; isLost: boolean; tryAgain: boolean; sectionId: string; inBin: boolean; offer: (ScopeOffer & ScopeText) | null };

// The one reader of what the scopes of work of an agreement print, by item. The agreement's own copy when it is text. When it is one of the notices Oakcloud left for a Word file, the
// Word version it points to, read as text. Else why not, with what Setup has now. The agreement is only read.
export async function loadScopeWordings(ctx: Ctx, items: readonly ScopeItem[]): Promise<Map<string, ScopeWording>> {
  const found = new Map<string, ScopeWording>();
  const open = items.filter((item) => scopeTextProblem(item.partialContentSnapshot) !== null || !found.set(item.id, { content: item.partialContentSnapshot }));
  if (open.length === 0) return found;
  const db = getScopedDb(ctx);
  const ids = [...new Set(open.map((item) => item.sowPartialId))];
  const [sections, versions] = await Promise.all([
    db.templatePartial.findMany({ where: { id: { in: ids } }, select: { id: true, version: true, content: true, contentJson: true, placeholders: true, updatedAt: true, deletedAt: true } }),
    db.templatePartialVersion.findMany({ where: { partialId: { in: ids } }, select: { partialId: true, version: true, content: true, contentJson: true, placeholders: true, createdAt: true } }),
  ]);
  for (const item of open) {
    const section = sections.find((one) => one.id === item.sowPartialId);
    const past = versions.filter((one) => one.partialId === item.sowPartialId);
    const records = [...(section ? [section] : []), ...past];
    const read = async (): Promise<ScopeText | ScopeUnread> => {
      if (findWordNotice(item.partialContentSnapshot) !== "all") return { problem: scopeTextProblem(item.partialContentSnapshot)! };
      const pin = readWordPin(item.partialContentSnapshot);
      if (!pin) {
        const agreed = records.find((one) => one.version === item.partialVersion);
        return agreed ? readLibraryScope(agreed) : { problem: "The version the agreement was made with is not kept here.", unreadable: true };
      }
      // The file itself says which version is meant: the same one may lie in another place too.
      const same = records.filter((one) => readOakDocMetadata(one.contentJson)?.sha256 === pin.sha256);
      const named = isTemplateAssetKey(ctx.workspaceId, pin.storageKey) ? [{ content: "", contentJson: { oakDoc: pin }, placeholders: same[0]?.placeholders ?? [] }] : [];
      let last: ScopeUnread = { problem: "Its Word file has not been brought over from Oakcloud.", unreadable: true };
      for (const record of [...named, ...same]) {
        const one = await readLibraryScope(record);
        if (!("problem" in one)) return one;
        // A file that is here but cannot print says more than another place where it is missing.
        if (last.unreadable) last = one;
      }
      return last;
    };
    const agreed = await read();
    if (!("problem" in agreed)) {
      found.set(item.id, { content: agreed.content, contentJson: agreed.contentJson });
      continue;
    }
    const now = section && !section.deletedAt && !agreed.tryAgain ? await readLibraryScope(section) : null;
    const isUnknown = now !== null && "problem" in now && now.tryAgain === true;
    const at = (version: number) => past.find((one) => one.version === version)?.createdAt;
    found.set(item.id, {
      problem: agreed.problem + (isUnknown ? " " + WORD_FILE_UNREAD : ""),
      tryAgain: agreed.tryAgain === true || isUnknown,
      isLost: agreed.unreadable === true,
      sectionId: item.sowPartialId,
      inBin: section?.deletedAt != null,
      offer: section && now && !("problem" in now) ? { ...now, version: section.version, at: at(section.version) ?? section.updatedAt, agreedVersion: item.partialVersion, agreedAt: at(item.partialVersion) ?? null, takenAt: item.createdAt } : null,
    });
  }
  return found;
}
