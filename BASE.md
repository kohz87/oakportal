# BASE.md: shared form readers and demo data (fm-base)

File names are as planned. Remove this file before commit. All readers are pure (no database, no `@/server`, no `next`), never throw on bad stored data (the bad key reads as its default), and never change their input.

## Readers

**`src/lib/forms/settings/read-form-settings.ts`**: `readFormSettings(raw: unknown): FormSettings` (types in `settings/form-settings.ts`).
`FormSettings = { acceptingResponses, closesAt: Date|null, saveAndContinue, completion, notifications, drafts, hideLogo, hideFooter, fileNaming, responseTable, i18n, appearance, template, aiParsing }`.
- `completion {reviewStep, reviewTitle, reviewIntro, submitLabel, successTitle, successMessage, showPdfActions}` (texts null when blank; showPdfActions true unless stored false)
- `notifications {completionRecipientEmails, attachmentMode: "attachments"|"link_only", enabled}` (`enabled` is stored as `notifications.staffEmailEnabled`, default false; write that key, never `notifications.enabled`)
- `drafts {enabled, autoDeleteDays}` (14, clamp 1..365); `fileNaming {pdfTemplate}`; `responseTable {summaryFieldKeys, columnOrder, columnWidths}`
- `i18n {defaultLocale, enabledLocales, allowLocaleSwitch, translations}`; `appearance {backgroundImageUrl, backgroundImageOpacity (40), panelOpacity (100), headingColor}`; `template {key, version, definitionHash, installedAt, lockedAt} | null`; `aiParsing {enabled, customContext}`
- Also: `formSettingsPatchSchema` and `type FormSettingsPatch` (`settings/form-settings-patch-schema.ts`, zod, strict, section-wise, `null` removes a key); `mergeFormSettings(stored, patch)` (`settings/merge-form-settings.ts`) writes Oakcloud key names and keeps unknown keys. Replaces `parseFormSettings`; `FormPublicSettings` is now `FormSettings`.

**`src/lib/forms/validation/read-field-validation.ts`**: `readFieldValidation(raw): FieldValidation` (type in `validation/field-validation.ts`): one flat object, stored key names, every key set (default when absent). Sections: text (maxLength, minLength, min, max, equal, formulas, startsWith...), date (minDate/maxDate `YYYY-MM-DD`|`today`, *FieldKey, *OffsetDays, *OffsetMonths, *OffsetDaysWhen), upload (maxFileSizeMb is null when missing: the consumer supplies its own limit, allowMultipleFiles, allowedMimeTypes, uploadFileNameTemplate), choice, tooltip, info (padding resolved per side; `faqMainDefaultExpanded` is the effective value), repeat, defaults (phone `+65`, zone `Asia/Singapore`). Data lists: `PHONE_COUNTRY_CODE_VALUES`, `TIMEZONE_VALUES`.

**`src/lib/forms/options/read-field-option.ts`**: `readFieldOptions(raw): FieldChoice[]` (bare list or `{choices}`). `FieldChoice = {value, label, defaultSelected, requiredSelected, bodyHtml, tooltipText, allowTextInput, textInputLabel, textInputPlaceholder, childSelectionMode, childOptions (one level), condition, stored}`.
**Rename:** this is the old `readStoredChoices`. The old server `readFieldOptions` is now `readOptionsColumn` (`src/server/forms/read-options-column.ts`, returns `{choices, entries, mapTo, presetId}`). `field-choice`, `read-stored-list` and `as-json-record` moved to `src/lib/forms/options/` and `src/lib/forms/read-json/`; no shims.

**`src/lib/forms/input-type.ts`**: `FORM_INPUT_TYPES` (18 values) and `readInputType(raw): FormInputType | null` (exact match only). Used by `is-page-boundary`, `repeat-marker-label`, `classify-field-options`, `read-faq-block`.

## Shared seams (final names)
- `src/lib/forms/validation/merge-field-validation.ts`: `mergeFieldValidation(stored, patch)`. Changes only the patched keys (values may be arrays or objects; `null` removes a key, `undefined` leaves it); every other stored key stays exactly. Every part that saves `validation` goes through it.
- `src/lib/forms/signature-image.ts`: `readSignatureImage(raw): {mimeType, dataUrl} | null` and `SIGNATURE_IMAGE_MAX_CHARACTERS` (1,000,000). PNG or JPEG base64 data URLs only; typed names, WebP, SVG, other text and oversized data are not images.
- `src/lib/forms/tint-of-colour.ts`: `tintOfColour(raw): "red"|"amber"|"green"|"blue"|"violet"|"grey" | null`. Callers show `var(--<tint>Bg)`; the colour itself is never printed.
- `src/server/forms/lock-submission-meta.ts`: `lockSubmissionMeta(tx, workspaceId, submissionId, change)`. Row lock (FOR UPDATE), `change(copyOfMetadata)` returns the keys to set (`undefined` removes one), every other key is kept; returns the new metadata or null. Call it inside a transaction, and do your own permission check and audit entry.
- `PublicFormField.validation?` and `AnswerField.validation?`: optional `FieldValidation`. `validateFieldAnswer(field, raw, context?)` with `FieldAnswerContext {answers, fields, today, partial}` (`src/server/forms/field-answer-context.ts`); today only `partial: true` acts (nothing is required); with no context nothing changes.
- `src/middleware.ts` now lets `/f/<id>/step`, `entries`, `remove-file`, `email-draft` and `email-copy` through unbuffered, like `save-draft`, `upload` and `submit` (any path starting with those words is also let through, as before).
- No caller yet in fm-base for the four files above: they are in `scripts/reachable-allowlist.json` (remove each line when its first real caller lands).

## Defaults (final)
`maxFileSizeMb` null when missing; `repeatAddLabel` "Add row"; repeat total suffix at most 10 characters; `block_divider` is not a page start; `saveAndContinue`, then `drafts.enabled`, then true; `notifications.staffEmailEnabled` false. Demo upload: the seed needs `--storage <demo app's storage folder>` always.

Small helpers in `src/lib/forms/read-json/`: `asJsonRecord, readText, readInt, readPercent, readHexColour, readStringList, readEnum`.

## Rules in four lines
- D4 drafts: `saveAndContinue` is Oakportal's own key if boolean, else imported `drafts.enabled`, else true. **Changed on purpose:** an import with `drafts.enabled: false` and no `saveAndContinue` no longer offers "save and finish later". `mergeFormSettings` keeps `saveAndContinue` and `drafts.enabled` in step both ways (a patch of either writes both), and `setFormSaveLater` goes through it. Other parts read only `saveAndContinue`.
- D5 mail: `notifications.enabled` is true only when `notifications.staffEmailEnabled === true` (new key, absent on every import). Recipients and attachment mode are read but nothing sends unless `enabled`.
- D6 colours: readers return hex (`headingColor` upper case) or null; callers map to the nearest token tint and never print the hex into CSS.
- D7 `backgroundImageUrl`: kept only for `http(s)://` or a plain single-slash path (returned as the normalised address). An Oakcloud storage key, and Oakcloud's `/api/storage/...` route (what its uploader saved), read as null: Oakportal serves neither, so those old background images show nothing until the files are copied over. The patch schema refuses an address the reader would drop. A date `defaultValue` is kept as text: the date check is for the rules part.

## Demo data
Run: `npx tsx prisma/seed-data/forms/seed-ux-test-forms.ts --storage <the demo app's storage folder>` (add `--rebuild` after a definition changed; a folder inside the checkout is refused; loads the app's env itself; refuses a database named fresh, live or prod, or one without both the oaktree and demo workspaces; safe to rerun: a whole form is skipped, a half-built one, or one with a seeded response, question or upload file missing, is emptied and rebuilt; extra responses or questions never trigger that; without --storage it stops). Run on the demo database with the demo app's storage folder (/home/raven/oaktree/oakportal/app/storage): 5 forms, 61 fields, 31 responses, 1 upload.
- ZZ UX TEST Info and text
- ZZ UX TEST Choices
- ZZ UX TEST Repeat and uploads
- ZZ UX TEST Dates phone and time
- ZZ UX TEST Settings and signature
Import-like data: the Dates form stores raw settings (`drafts.enabled: false`, no `saveAndContinue`, `/api/storage/...` background, notifications). The Info form's stop block shows only after "No" on a question before it; nested options sit on a list-layout multiple-choice question with `children` answers. A block divider is no longer a page start. Staff notification is not switched on for any of them. The signature is stored as a small `data:image/png` answer; the upload answer holds the file id in an array.
