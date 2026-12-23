import type { Ctx } from "@/lib/ctx/types";
import { isTypedIdKey } from "@/lib/live-doc/is-typed-id-key";
import { listPrintedIds } from "@/lib/live-doc/list-printed-ids";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { findGoneIdOwners } from "../id-numbers/find-gone-id-owners";
import { findIdTargets } from "../id-numbers/find-id-targets";
import { loadFullIdNumbers } from "../id-numbers/load-full-id-numbers";
import { mayPrintFullIds } from "../id-numbers/may-print-full-ids";
import { idNumberMarks } from "../signing/seal/id-number-marks";
import { wrapDocumentHtml } from "../wrap-document-html";

// ids: marks of the full numbers of records it prints (idNumberMarks).
export type PrintedLive = { html: string; idAudit: { fields: string[]; count: number } | null; ids: Record<string, string> };

// The printable page of a live document. The full ID numbers are read again each time, for a person who may print them today; everyone else
// gets them masked, and one whose record is gone prints as a blank. A number typed for this document (typedIds) always prints in full. Each number read is added to secrets, so a failure can be scrubbed of it.
export async function printLiveHtml(ctx: Ctx, live: LiveDocument, secrets: Set<string>, typedIds: TypedIds): Promise<PrintedLive> {
  const printed = listPrintedIds(live);
  const all = [...new Set(printed.map((one) => one.idKey))];
  const keys = all.filter((key) => !isTypedIdKey(key));
  const typed = all.filter(isTypedIdKey).map((key) => [key, Object.hasOwn(typedIds, key) ? typedIds[key]! : null] as const);
  for (const [, number] of typed) if (number) secrets.add(number);
  const page = (numbers: Iterable<readonly [string, string | null]> = []) => wrapDocumentHtml(renderLiveHtml(live, new Map([...typed, ...numbers])), pageLetterOf(live.doc) ?? "gelasio", letterRule(live.doc, live), ownMarginsOf(live.doc));
  if (keys.length === 0 || !(await mayPrintFullIds(ctx))) return { html: page(), idAudit: null, ids: {} };
  const [targets, gone] = await Promise.all([findIdTargets(ctx, keys), findGoneIdOwners(ctx, keys)]);
  const full = loadFullIdNumbers(targets);
  for (const number of full.values()) secrets.add(number);
  const fields = [...new Set(printed.filter((one) => full.has(one.idKey)).map((one) => one.field))];
  return {
    html: page([...gone.map((key) => [key, null] as const), ...full]),
    idAudit: targets.length > 0 ? { fields, count: new Set(targets.map((target) => target.person)).size } : null,
    ids: idNumberMarks(targets),
  };
}
