import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { assertFormsPerson } from "./assert-forms-person";
import { REMINDER_PER_DRAFT_MS, REMINDER_PER_FORM } from "./draft-reminder-limits";
import { getDraftResumeUrl } from "./get-draft-resume-url";
import { reservationKeyOf } from "./reservation-key-of";
import { draftRefSchema } from "./schemas";

const ACTION = "FORM_DRAFT_REMINDED";
const FAILED_ACTION = "FORM_DRAFT_REMINDER_FAILED";
const MAYBE_SENT_ACTION = "FORM_DRAFT_REMINDER_MAYBE_SENT";

// Emails the person who saved a draft their resume link. The address is whatever the respondent typed on the public form, so
// it is checked, and the greeting never uses the typed name. One reminder per draft per 24 hours and five per form per hour,
// counted from the moment one is reserved, less the ones that certainly failed; an expired draft or a form that is not live is refused. The throttle check runs
// under one lock per form, and the audit row (draft id, form id and recipient) is written there as a reservation; the mail is sent after that transaction.
export async function remindDraft(ctx: Ctx, input: unknown): Promise<{ maybeSent: boolean }> {
  const data = parseOrThrow(draftRefSchema, input);
  await requirePermission(ctx, "forms", "update");
  if (!agentActPasses(ctx, "remind_form_draft")) assertFormsPerson(ctx);
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({
    where: { id: data.draftId, formId: data.formId },
    select: { respondentEmail: true, expiresAt: true },
  });
  if (!draft) throw new NotFoundError("Draft not found");
  if (!draft.respondentEmail) throw new ConflictError("This draft has no email address to remind.");
  const email = z.email().safeParse(draft.respondentEmail.trim());
  if (!email.success) throw new ConflictError("The email address saved on this draft is not valid, so it cannot be reminded.");
  if (draft.expiresAt.getTime() <= Date.now()) throw new ConflictError("This draft has expired, so its link no longer works. Extend it first.");
  const form = await scoped.form.findFirst({ where: { id: data.formId, deletedAt: null }, select: { title: true, status: true } });
  if (!form) throw new NotFoundError("Form not found");
  if (form.status !== "PUBLISHED") throw new ConflictError("This form is not live, so its drafts cannot be reminded.");
  const link = await getDraftResumeUrl(ctx, data.formId, data.draftId);

  // Step one, under the per-form lock: the throttle checks, then the FORM_DRAFT_REMINDED audit row as a reservation. It counts at once, so
  // a second click during the send is refused. Step two: the mail goes out with no transaction open (a Microsoft 365 send can take longer
  // than any transaction limit). Step three: a send that certainly failed writes a FORM_DRAFT_REMINDER_FAILED row, which the two counts
  // subtract, so it blocks nothing. A send that may have gone out keeps its reservation: it counts as sent and the person is not invited
  // to click again; the result says maybeSent so the person is told to check Sent Items.
  const reserved = { formId: data.formId, draftId: data.draftId, recipient: email.data, reservationKey: crypto.randomUUID() };
  await scoped.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"remind-draft:" + data.formId}))`;
      const now = Date.now();
      const draftSince = { gte: new Date(now - REMINDER_PER_DRAFT_MS) };
      const formSince = { gte: new Date(now - REMINDER_PER_FORM.windowMs) };
      // Reminders still counted in a window: the reservations made inside it, less those whose own send certainly failed. A failure row
      // is matched to its reservation by key, not by its own time, so a failure written later cannot cancel a different reminder.
      const countedIn = async (at: { gte: Date }, byForm: boolean) => {
        const scope = byForm ? { resource: "forms", after: { path: ["formId"], equals: data.formId } } : { resource: "forms", resourceId: data.draftId };
        const [reservations, failures] = await Promise.all([
          tx.auditLog.findMany({ where: { action: ACTION, at, ...scope }, select: { after: true } }),
          tx.auditLog.findMany({ where: { action: FAILED_ACTION, at, ...scope }, select: { after: true } }),
        ]);
        const failedKeys = new Set(failures.map((row) => reservationKeyOf(row.after)).filter((key) => key !== undefined));
        return reservations.filter((row) => {
          const key = reservationKeyOf(row.after);
          return key === undefined || !failedKeys.has(key);
        }).length;
      };
      // Counted by form id (kept in the audit row), not by the form's current drafts.
      const [draftCounted, formCounted] = await Promise.all([countedIn(draftSince, false), countedIn(formSince, true)]);
      if (draftCounted > 0) throw new ConflictError("A reminder for this draft was already sent in the last 24 hours.");
      if (formCounted >= REMINDER_PER_FORM.limit) throw new ConflictError("This form has had too many reminders this hour. Try again later.");
      await writeAudit(tx, ctx, {
        action: ACTION,
        resource: "forms",
        resourceId: data.draftId,
        summary: "Sent a reminder for a saved form draft to " + email.data,
        after: reserved,
      });
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
  try {
    await sendMail(ctx, {
      to: [email.data],
      subject: "Finish your form: " + form.title,
      text: "Hello,\n\nYou saved part of a form and can carry on where you stopped:\n" + link + "\n",
    });
  } catch (err) {
    if (isMailMaybeSent(err)) {
      // The reservation row already counts it. This one records the doubt for whoever reads the trail; failing to write it changes nothing.
      await scoped
        .$transaction(async (tx) => {
          await writeAudit(tx, ctx, {
            action: MAYBE_SENT_ACTION,
            resource: "forms",
            resourceId: data.draftId,
            summary: "The reminder for a saved form draft to " + email.data + " may have been sent: check the Sent Items of the shared mailbox",
            after: reserved,
          });
        })
        .catch((auditErr: unknown) => void logUnexpectedError("Could not record a maybe-sent draft reminder", auditErr));
      return { maybeSent: true };
    }
    await scoped.$transaction(async (tx) => {
      await writeAudit(tx, ctx, {
        action: FAILED_ACTION,
        resource: "forms",
        resourceId: data.draftId,
        summary: "The reminder for a saved form draft to " + email.data + " could not be sent",
        after: reserved,
      });
    });
    throw err;
  }
  return { maybeSent: false };
}
