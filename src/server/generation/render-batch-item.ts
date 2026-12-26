import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { htmlToSignablePdf } from "@/lib/pdf/html-to-signable-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { personIdFields } from "@/lib/templates/company-answers/person-id-fields";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import { openPoints } from "@/lib/live-doc/open-points";
import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { assertPersonRulesDecided } from "@/lib/templates/repeats/assert-person-rules-decided";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { deadRefsText } from "@/lib/templates/numbering/dead-refs-text";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { withRecordChanges } from "@/lib/templates/record-fields/with-record-changes";
import { printedTemplateText } from "@/lib/templates/sections/printed-template-text";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { StepClaim } from "@/server/automations/run/hold-step-claim";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLetterAgreement } from "./agreement/load-letter-agreement";
import { assertDraftDocument } from "./assert-draft-document";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { assertNotLiveText } from "./live/assert-not-live-text";
import { acceptShownLive } from "./live/accept-shown-live";
import { makeLiveItem, type RefusedLive } from "./live/make-live-item";
import { printLiveHtml } from "./live/print-live-html";
import { claimBatchItem } from "./claim-batch-item";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadPrintData } from "./load-print-data";
import { idFieldsInTemplate } from "./id-numbers/id-fields-in-template";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { scrubIdNumbers } from "./id-numbers/scrub-id-numbers";
import { loadBatchItemContext } from "./load-batch-item-context";
import { loadLetterhead } from "./load-letterhead";
import { markItemFailed } from "./mark-item-failed";
import { failureMessage } from "./failure-message";
import { readPageMargins, DEFAULT_PAGE_MARGINS } from "./read-page-margins";
import { renderWordBatchItem } from "./render-word-batch-item";
import { emptyPersonFields } from "./repeats/empty-person-fields";
import { peopleToPrint } from "./repeats/people-to-print";
import { printedPersonIds } from "./repeats/printed-person-ids";
import { generateBatchItemSchema } from "./schemas";
import { hasTemplateText } from "./sections/has-template-text";
import { loadItemParts } from "./sections/load-item-parts";
import { withMasterValues } from "./with-master-values";
import { letterheadMark } from "./signing/seal/letterhead-mark";
import { writeRenderedItem } from "./write-rendered-item";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

export interface RenderItemResult {
  status: "GENERATED" | "FAILED";
  missing: string[];
  // The details of people that are empty and print nothing: told, and in nobody's way.
  blank: string[];
  // What else is open in it, in words (open-points.ts).
  needs: string[];
  // Why it failed; for one that was made, what still stops it from being finalised beside the missing fields.
  message: string;
}

// Renders one draft to PDF and keeps the file. An Oakcloud Word template is filled as a Word file instead (render-word-batch-item.ts). Rendering runs outside any transaction; failures are recorded on the item.
export async function renderBatchItem(ctx: Ctx, input: unknown, options: { claim?: StepClaim } = {}): Promise<RenderItemResult> {
  const { batchId, itemId, shown } = parseOrThrow(generateBatchItemSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { master, item, template, templates, partials, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  assertNotLiveText(document);
  if (!(await claimBatchItem(ctx, batchId, itemId))) {
    throw new ConflictError("This document is already being generated. Wait for it to finish.");
  }
  // The full ID numbers read during this render, so a failure that is logged or shown can be scrubbed of them.
  const secrets = new Set<string>();
  try {
    const parts = await loadItemParts(ctx, { configuration: item.configuration, since: item.createdAt, companyId: document.companyId, documentId: document.id, master, template, templates, partials });
    const { specs, questions, answers, typed, decisions, printed, people, yearEnd } = parts;
    if (isOakDocTemplate(template.contentJson)) {
      const empty = await renderWordBatchItem(ctx, { batchId, itemId, master, template, document, specs, answers, configuration: item.configuration, claim: options.claim }, secrets);
      return { status: "GENERATED", ...empty, needs: [], message: "" };
    }
    if (hidesEmptyDetails(template.contentJson)) assertPersonRulesDecided(template.sections.map(({ attrs }) => attrs), (section) => people[repeatListTag(section) ?? ""] ?? []);
    for (const number of Object.values(answers.typedIds)) secrets.add(number);
    const letterhead = await loadLetterhead(ctx);
    const activeLetterhead = document.useLetterhead ? letterhead : null;
    const chrome = activeLetterhead ? await loadLetterheadChrome(ctx, activeLetterhead) : null;
    const agreement = await loadLetterAgreement(ctx, { contentJson: template.contentJson, decisions, documentId: document.id });
    const result = await makeLiveItem(ctx, { template, partials, parts, configuration: item.configuration, companyId: document.companyId, agreement });
    const fromAnswers = "refused" in result ? null : result;
    // The page somebody wrote in, when they did: made is then what they saw.
    if (shown && !fromAnswers) throw new ValidationError(template.name + " " + (result as RefusedLive).refused);
    const made = fromAnswers && shown ? await acceptShownLive(ctx, { made: fromAnswers, shown, companyId: document.companyId }) : fromAnswers;
    // A template with only stored HTML has no text to make a live document from; its draft is made the older way.
    const older = async () => {
      const supplied = personIdFields(questions);
      // Only what this document prints: an ID number that only a section left out would print is never read.
      const idFields = idFieldsInTemplate({ content: printedTemplateText(template, decisions, partials), controlTags: null, supplied });
      const loaded = await loadPrintData(ctx, document.companyId, {
        idFields: idFields.filter((field) => !supplied.includes(field)),
        idKeys: Object.fromEntries(Object.entries(answers.idKeys).filter(([field]) => idFields.includes(field))),
        people: printedPersonIds(template.contentJson, decisions, { ...typed, ...people }, partials),
        documentYearEnd: yearEnd,
        mayPrint: await mayPrintFullIds(ctx),
        secrets,
      });
      const data = withMasterValues(typed, { ...withRecordChanges(loaded.data, answers.record.values), ...people });
      const html = renderTemplateHtml({
        contentJson: template.contentJson,
        contentHtml: template.content,
        data: withMasterValues({ ...typed, ...loaded.idValues, ...answers.typedIds }, { ...withRecordChanges(loaded.printData, answers.record.values), ...peopleToPrint(people, loaded.numbers) }),
        partials: [...partials].map(([name, contentJson]) => ({ name, contentJson })),
        agreement,
        // The sections as decided, so the printed copy cannot decide again on full ID numbers.
        ticks: { person: Object.fromEntries(decisions.map((one) => [one.id, one.on])) },
      });
      const empty = emptyPersonFields(template.contentJson, decisions, data, partials);
      return { html, data, idAudit: loaded.idAudit, ids: undefined, missing: [...findMissingPlaceholders(printed, data), ...empty.missing], blank: empty.blank };
    };
    const { html, data, idAudit, ids, missing, blank } = made ? { ...(await printLiveHtml(ctx, made.live, secrets, made.typedIds)), data: made.data, missing: blankKeys(made.live), blank: leftBlankKeys(made.live) } : await older();
    if (isBlankHtml(html)) {
      // Said of a template without text only: one with every section off is blank too.
      throw new ValidationError(hasTemplateText(template) ? "Nothing in " + template.name + " prints for this company, so the document would be blank. Look at its sections and answers." : "This template has no text yet, so the document would be blank. Add text to the template in Setup, then generate again.");
    }
    const { bytes, anchors } = await htmlToSignablePdf({
      html,
      pageSize: template.pageSize,
      margins: activeLetterhead ? readPageMargins(activeLetterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
      header: chrome?.header,
      footer: chrome?.footer,
    });
    const file = await storeFile(ctx, {
      name: sanitizeFileName(document.title) + ".pdf",
      mimeType: "application/pdf",
      bytes,
    });
    await writeRenderedItem(ctx, {
      batchId,
      itemId,
      documentId: document.id,
      title: document.title,
      template,
      html,
      data,
      pdfFileId: file.id,
      signAnchors: anchors,
      printed: ids && { letterhead: letterheadMark(activeLetterhead), ids },
      missing,
      blank,
      contentJson: made ? made.live.doc : template.contentJson,
      liveState: made?.live.state ?? null,
      typedIds: made?.typedIds,
      idAudit,
      claim: options.claim,
    }).catch(async (err: unknown) => {
      // Nothing names the PDF of a refused write, and it may hold full ID numbers.
      await discardReplacedDocx(ctx, file.id);
      throw err;
    });
    return { status: "GENERATED", missing, blank, needs: made ? openPoints(made.live).needs : [], message: deadRefsText(findDeadRefs(html)) };
  } catch (err) {
    const safe = secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
    await markItemFailed(ctx, batchId, itemId, safe, options.claim);
    return { status: "FAILED", missing: [], blank: [], needs: [], message: failureMessage(safe) };
  }
}

