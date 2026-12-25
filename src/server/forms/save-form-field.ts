import { isDeepStrictEqual } from "node:util";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readStoredList } from "@/lib/forms/options/read-stored-list";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { applyFieldKeyRename } from "./apply-field-key-rename";
import { countRewordedAnswers } from "./asked/count-reworded-answers";
import { describeRewording } from "./asked/describe-rewording";
import { rewordingNote } from "./asked/rewording-note";
import { assertIdFieldStaysEncrypted } from "./assert-id-field-stays-encrypted";
import { assertChoicesMappable } from "./assert-choices-mappable";
import { assertSetupAllowed } from "./assert-setup-allowed";
import { buildFieldSetupData } from "./build-field-setup-data";
import { choiceCountMessage } from "./choice-count-message";
import { choiceEditorLabel } from "./choice-editor-label";
import { hasStoredAnswers } from "./has-stored-answers";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { mergeEditedChoices } from "./merge-edited-choices";
import { prepareFieldCondition } from "./prepare-field-condition";
import { prepareFieldLabel } from "./prepare-field-label";
import { readOptionsColumn } from "./read-options-column";
import { sameText } from "./same-text";
import { sameStoredChoices } from "./same-stored-choices";
import { mergeEditedOptions } from "./merge-edited-options";
import { choiceSettingsPatch } from "./choice-settings-patch";
import { requireQuestionUnchanged } from "./require-question-unchanged";
import { resolvePresetOptions } from "./resolve-preset-options";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { Prisma } from "@/generated/prisma/client";
import { planRulesSave, type RulesSavePlan } from "./field-rules/plan-rules-save";
import { saveFormFieldSchema } from "./schemas";
import { setSummaryKey } from "./set-summary-key";
import { toFieldOptionsJson } from "./to-field-options-json";
import { toInputJson } from "./to-input-json";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import { updateUnchangedQuestion } from "./update-unchanged-question";
import type { MappingTarget } from "./mapping-targets";

// Saves the whole question panel as one change: wording, hint, tooltip, behaviour, information block, answer key, type,
// requirement, choices, choice display settings, layout, rules, condition, record mapping and option list. Every rule is
// checked before anything is written and the write is one transaction, so a refused save leaves the question as it was. A save
// that changes nothing writes nothing and leaves no audit entry. A chosen option list is linked (the question keeps the link,
// not a copy). The stored options are written only when the person changed the choices, mapping or list, and a choice left as
// it was keeps its stored entry (value, wording, flags, rule and any key this panel does not own). A save on top of somebody else's change is
// refused (seenVersion). note says how many answers were given under the old wording when the save rewords an answered question.
export async function saveFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  requireQuestionUnchanged(data.seenVersion, field);
  const scoped = getScopedDb(ctx);
  const isPageBreak = field.type === "PAGE_BREAK";
  const current = readOptionsColumn(field.options);
  const rows = await scoped.formField.findMany({
    where: { formId: form.id },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true, key: true, position: true, condition: true, options: true, optionPresetId: true, type: true, inputType: true },
  });

  const setup = buildFieldSetupData(field, data.setupPatch ?? {});
  const finalType = setup.newType ?? field.type;
  const finalInputType = setup.columns.inputType !== undefined ? setup.columns.inputType : field.inputType;
  if (setup.newKey !== undefined || setup.newType !== undefined) {
    assertSetupAllowed({
      field,
      newKey: setup.newKey,
      newType: setup.newType,
      otherKeys: rows.filter((row) => row.id !== field.id).map((row) => row.key),
      hasAnswers: await hasStoredAnswers(ctx, form.id),
    });
  }
  // A label posted back as stored is kept as stored (an imported FAQ header is HTML and is not cleaned again).
  const label = data.label === undefined || sameText(data.label, field.label) ? field.label : prepareFieldLabel(data.label, finalType, finalInputType);
  // A question linked to a list has the list's choices, so a rule on it keeps the list's stored value.
  const ruleRows = data.condition === undefined || data.condition === null ? rows : await resolvePresetOptions(ctx, rows);
  const { condition, replacesRule } = prepareFieldCondition({ stored: field.condition, next: data.condition, replaceRule: data.replaceRule, field, rows: ruleRows });

  // Layout: a page break has no width; the new-row flag is written into the stored rules without touching any other key.
  const layoutWidth = isPageBreak || data.layoutWidth === undefined || data.layoutWidth === field.layoutWidth ? undefined : data.layoutWidth;
  // The stored rules as they will be: the setup section's keys first, then the new-row flag, the choice display settings and the
  // Rules tab, each changing only its own keys.
  let validation: Record<string, unknown> | null | undefined = undefined;
  const validationAfterSetup = setup.columns.validation === undefined ? field.validation : setup.columns.validation === Prisma.DbNull ? null : setup.columns.validation;
  let rules: unknown = validationAfterSetup;
  if (data.layoutBreakBefore !== undefined && !isPageBreak && readFieldValidation(rules).layoutBreakBefore !== data.layoutBreakBefore) {
    rules = mergeFieldValidation(rules, { layoutBreakBefore: data.layoutBreakBefore ? true : null });
  }
  // The choice display settings go into the stored rules next to the new-row flag, one key at a time.
  if (data.choiceSettings) rules = mergeFieldValidation(rules, choiceSettingsPatch(data.choiceSettings));
  if (JSON.stringify(rules ?? {}) !== JSON.stringify(validationAfterSetup ?? {})) validation = rules as Record<string, unknown>;

  let rulesPlan: RulesSavePlan = { inputType: undefined, validation: undefined };
  if (data.rules !== undefined || data.inputType !== undefined) {
    const dateKeys = rows.filter((row) => row.type === "SHORT_TEXT" && row.inputType === "date").map((row) => row.key);
    rulesPlan = planRulesSave({ ...field, validation: (validation ?? validationAfterSetup) as typeof field.validation }, { inputType: data.inputType, rules: data.rules }, dateKeys);
  }

  const shownChoices = current.entries.map((entry) => choiceEditorLabel(entry.label));
  const linkedNow = field.optionPresetId;
  const links = typeof data.presetId === "string";
  const unlinks = data.presetId === null && linkedNow !== null;
  // The list the question links to. The question keeps the link, not a copy: later edits to the list flow to it.
  if (links) {
    const preset = await scoped.formOptionPreset.findFirst({ where: { id: data.presetId as string }, select: { id: true } });
    if (!preset) throw new NotFoundError("That list was not found.");
  }
  // Stopping use of a list keeps its choices on the question, as its own copy.
  const copied = unlinks ? readFieldOptions((await resolvePresetOptions(ctx, [field]))[0]!.options).map((choice) => choice.stored) : null;
  const rowsStored = data.options === undefined || linkedNow !== null || links ? null : mergeEditedOptions(data.options, current.entries, data.optionsOpenedWith);
  const rowsChanged = rowsStored !== null && !sameStoredChoices(rowsStored, readStoredList(field.options));
  const choicesChanged = rowsChanged || (data.options === undefined && data.choices !== undefined && JSON.stringify(data.choices) !== JSON.stringify(shownChoices));
  // An old copied list (the id kept inside the options) is only forgotten; its choices stay.
  const forgetsCopy = data.presetId === null && !unlinks && current.presetId !== null;
  const mappingChanged = data.mapTo !== undefined && data.mapTo !== current.mapTo;
  const optionsChanged = choicesChanged || links || unlinks || forgetsCopy || mappingChanged;
  let stored: unknown[] = copied ?? rowsStored ?? (choicesChanged ? mergeEditedChoices(data.choices ?? [], current.entries) : readStoredList(field.options));
  if (links) stored = [];
  const isLinked = links || (linkedNow !== null && !unlinks);
  // An imported declaration is one tick box: rewording it, still as one choice, is allowed.
  const rewordsOnlyChoice = current.entries.length === 1 && stored.length === 1;
  const choiceProblem = !choicesChanged || isLinked || rewordsOnlyChoice ? null : choiceCountMessage(finalType, readFieldOptions(stored).map((choice) => choice.label));
  if (choiceProblem) throw new ValidationError(choiceProblem, { choices: [choiceProblem] });

  const mapTo = (data.mapTo === undefined ? current.mapTo : data.mapTo) as MappingTarget | null;
  if (optionsChanged && mapTo) {
    // A linked question is checked against its list's choices: a record takes the stored value, so a coded list cannot be mapped.
    const source = links ? data.presetId : linkedNow;
    const choices = isLinked ? (await resolvePresetOptions(ctx, [{ optionPresetId: source as string, options: null }]))[0]!.options : stored;
    assertChoicesMappable(readFieldOptions(choices), finalType);
  }
  if (data.mapTo !== undefined && mapTo) {
    if (mapTo === "contact.idNumber" && finalType !== "SHORT_TEXT") {
      throw new ValidationError("Only a short text question can hold an ID number.", { mapTo: ["Choose a short text question."] });
    }
    const siblings = await scoped.formField.findMany({ where: { formId: form.id, NOT: { id: field.id } }, select: { options: true } });
    if (siblings.some((sibling) => readOptionsColumn(sibling.options).mapTo === mapTo)) throw new ConflictError("Another question already maps to this field.");
  }

  // A change of type or key is refused for an ID question. A new label or mapping is refused only once answers exist: with none,
  // a wrong mapping or an unlucky word in the label can still be put right.
  const wordingChanged = label !== field.label || mapTo !== current.mapTo;
  const answersExist = wordingChanged ? await hasStoredAnswers(ctx, form.id) : false;
  assertIdFieldStaysEncrypted(field, {
    type: finalType,
    key: setup.newKey ?? field.key,
    label: answersExist ? label : field.label,
    options: answersExist && mapTo !== current.mapTo ? { mapTo } : field.options,
  });

  // The FAQ items and the rule/choice edit write the same column only when one of them changed it.
  const options =
    setup.columns.options ??
    (!optionsChanged ? undefined : isLinked ? (mapTo ? toFieldOptionsJson({ stored: [], mapTo, presetId: null }) : Prisma.DbNull) : Array.isArray(field.options) && !mapTo ? toInputJson(stored) : toFieldOptionsJson({ stored, mapTo, presetId: null }));
  const validationColumn =
    rulesPlan.validation !== undefined ? toJsonOrDbNull(rulesPlan.validation)
    : validation !== undefined ? toJsonOrDbNull(Object.keys(validation).length > 0 ? validation : null)
    : setup.columns.validation;
  const columns = {
    ...setup.columns,
    ...(label !== field.label ? { label } : {}),
    ...(data.isRequired !== undefined && data.isRequired !== field.isRequired ? { isRequired: data.isRequired } : {}),
    ...(layoutWidth !== undefined ? { layoutWidth } : {}),
    ...(setup.newType !== undefined ? { type: setup.newType } : {}),
    ...(options !== undefined ? { options } : {}),
    ...(links ? { optionPresetId: data.presetId as string } : unlinks ? { optionPresetId: null } : {}),
    ...(validationColumn !== undefined ? { validation: validationColumn } : {}),
    ...(rulesPlan.inputType !== undefined ? { inputType: rulesPlan.inputType } : {}),
    ...(condition !== undefined && !isDeepStrictEqual(condition, field.condition ?? null) ? { condition: toJsonOrDbNull(condition) } : {}),
  };
  const settingsAfterSummary = setup.summaryKey === undefined ? null : setSummaryKey(form.settings, setup.newKey ?? field.key, setup.summaryKey);
  if (Object.keys(columns).length === 0 && setup.newKey === undefined && settingsAfterSummary === null) return { ...field, note: null };

  const onlyRules = (rulesPlan.validation !== undefined || rulesPlan.inputType !== undefined) && Object.keys(columns).every((key) => key === "validation" || key === "inputType");
  const summary =
    setup.newKey !== undefined ? "Changed the answer key of a question on " + form.title
    : setup.newType !== undefined ? "Changed the type of a question on " + form.title
    : (replacesRule ? "Replaced the show or hide rule the editor could not change on a question on " : onlyRules ? "Changed the rules of a question on " : "Updated a question on ") + form.title;
  // The choices as people read them, before and after: a linked question's are those of its list.
  const [before, after] = optionsChanged
    ? await resolvePresetOptions(ctx, [field, { ...field, options: { choices: stored } as typeof field.options, optionPresetId: links ? (data.presetId as string) : isLinked ? linkedNow : null }])
    : [field, field];
  const rewording = describeRewording(before!, { label, options: after!.options });
  const saved = await scoped.$transaction(async (tx) => {
    const updated = await updateUnchangedQuestion(tx, field, columns);
    if (setup.newKey !== undefined) await applyFieldKeyRename(tx, form, field, setup.newKey);
    if (setup.summaryKey !== undefined) {
      // Read again: a rename has just rewritten the settings.
      const latest = await tx.form.findUniqueOrThrow({ where: { id: form.id }, select: { settings: true } });
      const next = setSummaryKey(latest.settings, setup.newKey ?? field.key, setup.summaryKey);
      if (next !== null) await tx.form.update({ where: { id: form.id }, data: { settings: toInputJson(next) } });
    }
    await writeAudit(tx, ctx, { action: "FORM_FIELD_UPDATED", resource: "forms", resourceId: form.id, summary, ...(rewording ? { before: rewording.before, after: rewording.after } : {}) });
    return setup.newKey === undefined ? updated : { ...updated, key: setup.newKey };
  });
  return { ...saved, note: rewording && setup.newKey === undefined ? rewordingNote(await countRewordedAnswers(ctx, form.id, rewording)) : null };
}
