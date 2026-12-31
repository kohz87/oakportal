# App routes (src/app)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/app
src/app/(public)/f/[publicId]/email-draft/route.ts — "Email me this link" from the saved-draft card: a plain post that mails the respondent their resume link, within the draft and form limits
src/app/(staff)/companies/[id]/_components/former-name-period-text.test.ts — Tests for former-name-period-text
src/app/(staff)/companies/[id]/_components/former-name-period-text.ts — Words for the dates of a former name ("from to to", or "until" when the start is not known)
src/app/(staff)/companies/[id]/actions/rename-company-action.ts — Server action: changes a company's name and keeps the old one as a former name
src/app/(staff)/companies/_components/CompanyEditAddressCard.test.tsx — Tests for CompanyEditAddressCard
src/app/(staff)/companies/_components/CompanyEditAddressCard.tsx — Edit page Addresses card: block, street, building, level, unit, country (shown only) and postal code
src/app/(staff)/companies/_components/CompanyEditComplianceCard.test.tsx — Tests for CompanyEditComplianceCard
src/app/(staff)/companies/_components/CompanyEditComplianceCard.tsx — Edit page Compliance card: entity type, incorporated date, status, financial year end and first year end (year)
src/app/(staff)/companies/_components/CompanyEditForm.test.tsx — Tests for CompanyEditForm
src/app/(staff)/companies/_components/CompanyEditForm.tsx — The company edit page form: three cards, one Save/Cancel footer, the name change dialog outside the form
src/app/(staff)/companies/_components/CompanyEditIdentityCard.tsx — Edit page Identity card: locked UEN, name with its New button, primary and secondary SSIC
src/app/(staff)/companies/_components/CompanyEditSsicRow.test.tsx — Tests for CompanyEditSsicRow
src/app/(staff)/companies/_components/CompanyEditSsicRow.tsx — One SSIC pair on the edit page: searchable code box and the activity description it fills in
src/app/(staff)/companies/_components/CompanyNameField.tsx — The Name box on the edit page with the New button beside it
src/app/(staff)/companies/_components/CompanyRenameDialog.tsx — The Change company name dialog
src/app/(staff)/companies/_components/CompanyRenameForm.test.tsx — Tests for CompanyRenameForm
src/app/(staff)/companies/_components/CompanyRenameForm.tsx — The new name and effective date form of the name change dialog
src/app/(staff)/companies/_components/SsicCombobox.test.tsx — Tests for SsicCombobox
src/app/(staff)/companies/_components/SsicCombobox.tsx — Searchable SSIC code box: searches code and description, choosing fills the description, a code not in the list is kept
src/app/(staff)/companies/_lib/cents-to-dollars-input.test.ts — Tests centsToDollarsInput
src/app/(staff)/companies/_lib/cents-to-dollars-input.ts — Integer cents as dollars for a text box ("10000000" shows "100000.00")
src/app/(staff)/companies/_lib/company-edit-defaults.test.ts — Tests for company-edit-defaults
src/app/(staff)/companies/_lib/company-edit-defaults.ts — Edit page form values for an existing company (strings only, no owner or capital)
src/app/(staff)/companies/_lib/company-edit-shown-keys.test.ts — Tests for company-edit-shown-keys
src/app/(staff)/companies/_lib/company-edit-shown-keys.ts — Field keys the edit page shows beside their inputs (the rest go to the summary)
src/app/(staff)/companies/_lib/decide-ssic-key.test.ts — Tests for decide-ssic-key
src/app/(staff)/companies/_lib/decide-ssic-key.ts — What Enter, Tab and Escape do in the SSIC box (Enter never saves the page, Tab takes the highlighted code)
src/app/(staff)/companies/_lib/find-exact-ssic.test.ts — Tests for find-exact-ssic
src/app/(staff)/companies/_lib/find-exact-ssic.ts — Looks a typed 5-digit code up in the SSIC list when the shown results had not caught up
src/app/(staff)/companies/_lib/read-company-edit-input.test.ts — Tests for read-company-edit-input
src/app/(staff)/companies/_lib/read-company-edit-input.ts — Reads the edit page form into the update input; never sets the owner or paid-up capital
src/app/(staff)/companies/_lib/read-first-fye-year.test.ts — Tests for read-first-fye-year
src/app/(staff)/companies/_lib/read-first-fye-year.ts — Reads the first year end year from the edit form, only when the person changed it
src/app/(staff)/companies/_lib/resolve-ssic-leave.test.ts — Tests for resolve-ssic-leave
src/app/(staff)/companies/_lib/resolve-ssic-leave.ts — What leaving or pressing Enter in the SSIC box does with the typed text (keep, clear, restore, fill)
src/app/(staff)/companies/_lib/use-ssic-search.ts — Hook: debounced SSIC code search for the combobox, ignoring out-of-order replies
src/app/(staff)/companies/actions/search-ssic-action.ts — Server action: searches the workspace's SSIC list for the combobox
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRowMenu.failure.test.tsx — Test: FieldRowMenu when the connection drops (menu freed, message shown)
src/app/(staff)/documents/forms/[id]/builder/_components/HtmlOrSourceEditor.test.tsx — Test: HtmlOrSourceEditor
src/app/(staff)/documents/forms/[id]/builder/_components/HtmlOrSourceEditor.tsx — The text editor when the stored HTML holds only what it can show, otherwise the HTML source in a box with a notice; the mode is decided once
src/app/(staff)/documents/forms/[id]/builder/_lib/info-editor-link-options.test.ts — Test: INFO_EDITOR_LINK_OPTIONS
src/app/(staff)/documents/forms/[id]/builder/_lib/info-editor-link-options.ts — The link options of the info text editor: no target or rel, so its own output stays editable
src/app/favicon.ico — Site icon
src/app/fonts.ts — Fonts (Geist, Geist Mono, signature script, and Gelasio for the text of documents) and their CSS variables
src/app/layout.tsx — Root layout: html/body, title, globals.css
src/app/page-titles.test.ts — Test: every page sets a browser-tab title ending in "· Oakportal"

## src/app/(auth)
src/app/(auth)/layout.tsx — Auth frame: styles plus centred card, no app shell

## src/app/(auth)/auth/microsoft/callback
src/app/(auth)/auth/microsoft/callback/route.ts — GET /auth/microsoft/callback (staff surface only): hands the return from Microsoft to finishMicrosoftSignIn

## src/app/(auth)/auth/microsoft/start
src/app/(auth)/auth/microsoft/start/route.ts — GET /auth/microsoft/start (staff surface only): hands over to startMicrosoftSignIn

## src/app/(auth)/change-password
src/app/(auth)/change-password/ChangePasswordForm.test.tsx — Tests for the change-password form: messages under their own boxes, cleared when edited
src/app/(auth)/change-password/ChangePasswordForm.tsx — Current + new password form; "required" mode for forced change; each error shows under its own box and clears when the box is edited
src/app/(auth)/change-password/visible-password-errors.test.ts — Tests for visiblePasswordErrors
src/app/(auth)/change-password/visible-password-errors.ts — The message to show under each password box, minus boxes edited since the answer
src/app/(auth)/change-password/page.tsx — Change-password page (signed in)

## src/app/(auth)/change-password/actions
src/app/(auth)/change-password/actions/change-password-action.ts — Server action: changes own password
src/app/(auth)/change-password/actions/blank-password-errors.ts — A message for each empty password box
src/app/(auth)/change-password/actions/blank-password-errors.test.ts — Tests for blankPasswordErrors

## src/app/(auth)/forgot-password
src/app/(auth)/forgot-password/ForgotPasswordForm.tsx — Email form; says what happened, and that an admin has the link when email is off
src/app/(auth)/forgot-password/page.tsx — Forgot-password page
src/app/(auth)/forgot-password/ForgotPasswordForm.test.tsx — Test: email-off wording appears once

## src/app/(auth)/forgot-password/actions
src/app/(auth)/forgot-password/actions/request-reset-action.ts — Server action: requests reset email without revealing accounts
src/app/(auth)/forgot-password/actions/request-reset-action.test.ts — Tests: a bad address is keyed to the email box

## src/app/(auth)/login
src/app/(auth)/login/LoginForm.test.tsx — Tests for the sign-in form keeping the email after a wrong password
src/app/(auth)/login/LoginForm.tsx — Sign-in form wired to signInAction: "Keep me signed in", blanks named in the page, the wrong-password message goes away when a field is edited, reset link says to ask an admin when email is off
src/app/(auth)/login/sign-in-problems.ts — signInProblems(): names the blank sign-in fields so the page can say so instead of a browser pop-up
src/app/(auth)/login/sign-in-problems.test.ts — Tests for signInProblems
src/app/(auth)/login/page.tsx — Sign-in page; reads ?next, shows the signed-out, no-access or Microsoft refusal notice, and "Sign in with Microsoft" only when sign-in is on for this site

## src/app/(auth)/login/actions
src/app/(auth)/login/actions/sign-in-action.ts — Server action: checks credentials, sets session cookie

## src/app/(auth)/reset-password
src/app/(auth)/reset-password/ResetPasswordForm.tsx — New-password form with live rule checklist
src/app/(auth)/reset-password/page.tsx — Reset page; reads ?token

## src/app/(auth)/reset-password/actions
src/app/(auth)/reset-password/actions/reset-password-action.ts — Server action: sets password from emailed token
src/app/(auth)/reset-password/actions/reset-password-action.test.ts — Tests: a mismatch and a rule refusal are keyed to their boxes, an expired link is form-level

## src/app/(public)
src/app/(public)/layout.tsx — Public frame for client links and certificate checks: follows the device theme, tells browsers it handles light and dark (each page renders its own footer)
src/app/(public)/public-footer-pages.test.tsx — Tests that each client page names its own workspace, and dead links name none

## src/app/(public)/f/[publicId]
src/app/(public)/f/[publicId]/answers/route.ts — The respondent's copy of their answers, as a PDF download
src/app/(public)/f/[publicId]/email-copy/route.ts — "Email me a copy" from the confirmation page
src/app/(public)/f/[publicId]/logo/route.ts — GET the firm's logo for a public form's page
src/app/(public)/f/[publicId]/page.tsx — Public form page: state switch (404, closed, thank-you, link invalid, form), ?page= and ?review=, footer unless the form hides it
src/app/(public)/f/[publicId]/remove-file/route.ts — Remove one kept file from a draft
src/app/(public)/f/[publicId]/restart/route.ts — GET "Start again": forgets the draft this browser carries and opens the first page
src/app/(public)/f/[publicId]/step/route.ts — POST Continue or Back on a paged public form

## src/app/(public)/f/[publicId]/_components
src/app/(public)/f/[publicId]/_components/ClearNameChecks.test.tsx — Tests that a sent response removes this form's remembered names
src/app/(public)/f/[publicId]/_components/ClearNameChecks.tsx — removes a form's remembered names once the response is sent
src/app/(public)/f/[publicId]/_components/PublicFormActions.tsx — The form's buttons: the main action (Submit, Continue or Review answers), Save and continue later, and Back; no main action while a stop block shows; with script the main action marks every wrong question at once and says how many
src/app/(public)/f/[publicId]/_components/PublicFormActions.test.tsx — Test: the main action, Save and Back on a paged form, in the right order
src/app/(public)/f/[publicId]/_components/PublicFormChoiceControl.test.tsx — Tests radio and check-box choices, including locked ones
src/app/(public)/f/[publicId]/_components/PublicFormBrand.test.tsx — Test: the logo's address and alt text
src/app/(public)/f/[publicId]/_components/PublicFormBrand.tsx — The firm's logo in a public form's head
src/app/(public)/f/[publicId]/_components/public-form-brand-of.tsx — The card brand a form's frame asks for (Oakportal mark, none, or the firm's logo), shared by the form, thank-you and closed pages
src/app/(public)/f/[publicId]/_components/read-row-problem.name-check.test.ts — Tests the row message that asks for a name check
src/app/(public)/f/[publicId]/_components/PublicFormCell.test.tsx — Test: the cell's classes, with and without a rule
src/app/(public)/f/[publicId]/_components/PublicFormCell.tsx — One question's cell in the public form grid, with its width and the rule wrapper
src/app/(public)/f/[publicId]/_components/PublicFormChoiceControl.tsx — Radio and check-box choices with Other text, detail, nested picks, locked ticks and a minimum note
src/app/(public)/f/[publicId]/_components/PublicFormControl.test.tsx — Tests for PublicFormControl by answer type
src/app/(public)/f/[publicId]/_components/PublicFormControl.tsx — Picks the control for a question type, including the signature, the company name check (no check call in the staff preview) and, for short text, its answer type (email, phone, number, date, time with zone)
src/app/(public)/f/[publicId]/_components/PublicFormCopyButton.test.tsx — Tests: PublicFormCopyButton
src/app/(public)/f/[publicId]/_components/PublicFormCopyButton.tsx — Copies the resume link
src/app/(public)/f/[publicId]/_components/PublicFormDateControl.test.tsx — Tests for PublicFormDateControl
src/app/(public)/f/[publicId]/_components/PublicFormDateControl.tsx — A date question: the browser's date box with no script, the app's own date box once script runs
src/app/(public)/f/[publicId]/_components/PublicFormDropdownControl.test.tsx — Tests for PublicFormDropdownControl: a dropdown fed by a section is not browser-required while it has no choices.
src/app/(public)/f/[publicId]/_components/PublicFormDropdownControl.tsx — Dropdown answer: searchable above 7 options, or a typed value when custom options are allowed
src/app/(public)/f/[publicId]/_components/PublicFormEmailLinkForm.test.tsx — Tests: PublicFormEmailLinkForm
src/app/(public)/f/[publicId]/_components/PublicFormEmailLinkForm.tsx — "Email me this link": a plain form, so it works with script off; it posts the page the person is on
src/app/(public)/f/[publicId]/_components/PublicFormFaqBlock.test.tsx — Tests the FAQ block's markup and sanitising
src/app/(public)/f/[publicId]/_components/PublicFormFaqBlock.tsx — An imported FAQ block: questions that open to their answers
src/app/(public)/f/[publicId]/_components/PublicFormFaqTools.state.test.tsx — Tests: PublicFormFaqTools search box
src/app/(public)/f/[publicId]/_components/PublicFormFaqTools.test.tsx — Tests: PublicFormFaqTools
src/app/(public)/f/[publicId]/_components/PublicFormFaqTools.tsx — The tools above a FAQ block: a search box (when on), expand all and collapse all
src/app/(public)/f/[publicId]/_components/PublicFormFieldRow.tsx — One question as a head (label, tip, hint) and a body (control, one message line), so questions side by side line up; an info block that stops progress sits in its stop frame
src/app/(public)/f/[publicId]/_components/PublicFormFileControl.tsx — File answer: kept files with Remove, the file box for the question's types and size, and its upload button
src/app/(public)/f/[publicId]/_components/PublicFormGroupCard.test.tsx — Tests: PublicFormGroupCard
src/app/(public)/f/[publicId]/_components/PublicFormGroupCard.tsx — The card that holds the questions after a heading
src/app/(public)/f/[publicId]/_components/PublicFormGroups.test.tsx — Tests: PublicFormGroups
src/app/(public)/f/[publicId]/_components/PublicFormGroups.tsx — Lays out a page's fields: a heading starts a card and the questions after it sit in that card
src/app/(public)/f/[publicId]/_components/PublicFormHeading.test.tsx — Tests: PublicFormHeading
src/app/(public)/f/[publicId]/_components/PublicFormHeading.tsx — A heading that starts a card
src/app/(public)/f/[publicId]/_components/PublicFormHint.test.tsx — Tests: PublicFormHint
src/app/(public)/f/[publicId]/_components/PublicFormHint.tsx — The subtext of a question, shown under its label
src/app/(public)/f/[publicId]/_components/PublicFormInfoImage.test.tsx — Tests: PublicFormInfoImage
src/app/(public)/f/[publicId]/_components/PublicFormInfoImage.tsx — An image block
src/app/(public)/f/[publicId]/_components/PublicFormInfoLink.test.tsx — Tests: PublicFormInfoLink
src/app/(public)/f/[publicId]/_components/PublicFormInfoLink.tsx — A link block
src/app/(public)/f/[publicId]/_components/PublicFormInfoText.test.tsx — Tests: PublicFormInfoText
src/app/(public)/f/[publicId]/_components/PublicFormInfoText.tsx — An information block: plain text (line breaks kept) or sanitised html
src/app/(public)/f/[publicId]/_components/PublicFormNameCheckControl.mounted.test.tsx — Tests the name check control once the page has loaded
src/app/(public)/f/[publicId]/_components/PublicFormNotice.tsx — Notice sentence for a code; saved, uploaded, resumed and entries kept show as good news
src/app/(public)/f/[publicId]/_components/PublicFormProgress.test.tsx — Test: the progress text, bar and heading
src/app/(public)/f/[publicId]/_components/PublicFormProgress.tsx — Page X of Y with the progress bar and the page heading
src/app/(public)/f/[publicId]/_components/PublicFormRepeat.test.tsx — Tests for PublicFormRepeat: a repeating section on the public form: its heading, one card per entry.
src/app/(public)/f/[publicId]/_components/PublicFormRepeat.tsx — A repeating section on the public form: its heading, one card per entry, the running total and the add button (plain buttons posting to the entries route, so it works with no script)
src/app/(public)/f/[publicId]/_components/PublicFormRepeatEntry.test.tsx — Tests for PublicFormRepeatEntry: one entry of a repeating section: its numbered heading with Remove.
src/app/(public)/f/[publicId]/_components/PublicFormRepeatEntry.tsx — One entry of a repeating section: its numbered heading with Remove, then each question in a PublicFormCell (its width and new-row setting) under the entry's own control names (name#1)
src/app/(public)/f/[publicId]/_components/PublicFormRepeatTotal.test.tsx — Tests for PublicFormRepeatTotal: the running total of a repeating section.
src/app/(public)/f/[publicId]/_components/PublicFormRepeatTotal.tsx — The running total of a repeating section, with the "should add up to" line; right with no script, recomputed as the person types
src/app/(public)/f/[publicId]/_components/PublicFormRestart.tsx — The "We kept your answers" line with its Start again link
src/app/(public)/f/[publicId]/_components/PublicFormResumeLink.test.tsx — Tests: PublicFormResumeLink
src/app/(public)/f/[publicId]/_components/PublicFormResumeLink.tsx — Saved-draft card: the link in a read-only box, Copy button, real expiry day and an email-me-the-link form (it carries the page key)
src/app/(public)/f/[publicId]/_components/PublicFormReview.test.tsx — Test: the review's headings, Edit links and blank answers
src/app/(public)/f/[publicId]/_components/PublicFormReview.tsx — The review step: every page's answers with an Edit link back to that page
src/app/(public)/f/[publicId]/_components/PublicFormRules.tsx — Runs the show or hide rules on the public form as the person answers (also from answers saved on other pages): questions, each entry of a repeating section, and the choices of a section-sourced dropdown; takes Continue away while a stop block shows
src/app/(public)/f/[publicId]/_components/PublicFormStopBlock.test.tsx — Test: the stop block's alert role and note
src/app/(public)/f/[publicId]/_components/PublicFormStopBlock.tsx — The amber frame around an info block that stops the person going on
src/app/(public)/f/[publicId]/_components/public-cell-class.test.ts — Test: each width, new row and an unknown width
src/app/(public)/f/[publicId]/_components/public-cell-class.ts — Class names for a question's width and new-row choice in the public grid
src/app/(public)/f/[publicId]/_components/PublicFormStateCard.tsx — Closed and invalid-link cards; a closed form shows its own logo choice
src/app/(public)/f/[publicId]/_components/PublicFormStateCard.test.tsx — Test: the closed card shows the Oakportal mark, the firm logo or none; a dead link keeps the mark
src/app/(public)/f/[publicId]/_components/PublicFormStaticBlock.tsx — A paragraph, HTML, heading, image, link, FAQ or page break block
src/app/(public)/f/[publicId]/_components/PublicFormTextControl.tsx — Single-line and long text answers (browser limit = server limit), with the browser attributes from the question's rules; an ID number gets its own box
src/app/(public)/f/[publicId]/_components/PublicFormThanks.tsx — Thank-you card, with the form's own logo choice
src/app/(public)/f/[publicId]/_components/PublicFormThanks.test.tsx — Test: the thank-you card shows the Oakportal mark, the firm logo or none

src/app/(public)/f/[publicId]/_components/PublicFormNameCheckControl.tsx — Company name box with a "Check name" button; the box works with no script
src/app/(public)/f/[publicId]/_components/PublicFormNameCheckControl.test.tsx — Tests the control with no script: a plain box, no button, a live region
src/app/(public)/f/[publicId]/_components/PublicFormNameCheckControl.uncontrolled.test.tsx — Tests that the name box is not controlled, so early typing is kept
src/app/(public)/f/[publicId]/_components/PublicFormNameCheckMarks.tsx — hidden "seen" and proof fields of a name question
src/app/(public)/f/[publicId]/_components/PublicFormNameCheckResult.tsx — The result under the box: outcome, reasons, matching companies, register date
src/app/(public)/f/[publicId]/_components/request-name-check.ts — Asks the check route about one name; never rejects
src/app/(public)/f/[publicId]/_components/request-name-check.wait.test.ts — Tests that a slow name check gives up and hands on the proof
src/app/(public)/f/[publicId]/_components/restore-name-check.test.ts — Tests bringing back a name check after the page is drawn again
src/app/(public)/f/[publicId]/_components/restore-name-check.ts — brings back the tab's last check after a redraw
src/app/(public)/f/[publicId]/_components/request-name-check.test.ts — Tests the request helper: answer, refused answer, network failure, bad JSON
src/app/(public)/f/[publicId]/_components/PublicFormControl.name-check.test.tsx — Tests that the control gets the name-check route, and none in the staff preview
src/app/(public)/f/[publicId]/_components/PublicFormFieldRow.name-check.test.tsx — Tests that the row passes preview down: no check address in the staff preview
src/app/(public)/f/[publicId]/_components/filter-combo-options.ts — Filters a long dropdown's choices by every typed word and keeps the first 50, with a count of the rest
src/app/(public)/f/[publicId]/_components/PublicIdNumberInput.tsx — The ID number box: autofill off, clears its message on typing, checks the letter on leaving
src/app/(public)/f/[publicId]/_components/id-box-note.ts — What an ID box says when the person leaves it (check-letter reason or nothing)
src/app/(public)/f/[publicId]/_components/id-box-note.test.ts — Tests for idBoxNote
src/app/(public)/f/[publicId]/_components/announce-typed-date.ts — Tells the page's rules and date bounds that the app's date box changed, after it has redrawn
src/app/(public)/f/[publicId]/_components/pub-row-types.ts — The small shapes the check-all-questions code reads (control, row, form)
src/app/(public)/f/[publicId]/_components/read-row-problem.ts — Says what is wrong with one question of the page, or null
src/app/(public)/f/[publicId]/_components/first-usable-control.ts — Finds the control of a question that takes the mark and the focus
src/app/(public)/f/[publicId]/_components/mark-row.ts — Marks one question wrong with its message
src/app/(public)/f/[publicId]/_components/missing-count-text.test.ts — Tests the count line for questions that need attention
src/app/(public)/f/[publicId]/_components/clear-row-mark.ts — Takes the mark and message off one question
src/app/(public)/f/[publicId]/_components/mark-missing-fields.ts — Checks every shown question at once and marks each wrong one
src/app/(public)/f/[publicId]/_components/unmark-changed-row.ts — Clears the mark of a changed question and counts those still marked
src/app/(public)/f/[publicId]/_components/missing-count-text.ts — The "N questions need an answer" line
src/app/(public)/f/[publicId]/_components/name-check-memory-prefix.ts — the start of the tab-storage keys for a form's checked names

src/app/(public)/f/[publicId]/_components/PublicFormActions.check.test.tsx — Tests that Continue or Submit marks every unanswered question at once, while Save and Back pass
src/app/(public)/f/[publicId]/_components/PublicFormDateControl.swap.test.tsx — Tests the swap from the browser's date box to the app's once script runs
src/app/(public)/f/[publicId]/_components/PublicFormDateControl.typing.test.tsx — Tests what the form is told while a date is typed, entered and left
src/app/(public)/f/[publicId]/_components/PublicFormTextControl.test.tsx — Tests that an ID number box asks the browser not to fill it in
src/app/(public)/f/[publicId]/_components/mark-missing-fields.test.ts — Tests marking every wrong question at once and unmarking a changed one
src/app/(public)/f/[publicId]/_components/mark-missing-fields.fixes.test.ts — Regression tests: choice questions, which control takes the mark, read-only and date boxes, server errors
src/app/(public)/f/[publicId]/_components/mark-missing-fields.rev2.test.ts — Regression tests: a stored ID number, a server-only message, a mark inside a hidden group

## src/app/(public)/f/[publicId]/name-check
src/app/(public)/f/[publicId]/name-check/route.ts — POST /f/<id>/name-check: the company name check for a public form

## src/app/(public)/f/[publicId]/_lib
src/app/(public)/f/[publicId]/_components/PublicFormFileControl.test.tsx — Tests for PublicFormFileControl
src/app/(public)/f/[publicId]/_components/PublicFormNotice.test.tsx — Tests for PublicFormNotice
src/app/(public)/f/[publicId]/_components/PublicFormPhoneControl.test.tsx — Tests for PublicFormPhoneControl
src/app/(public)/f/[publicId]/_components/PublicFormPhoneControl.tsx — A phone answer: a country code (a select, defaulted from the question) and the number
src/app/(public)/f/[publicId]/_components/PublicFormTimeZoneControl.test.tsx — Tests for PublicFormTimeZoneControl
src/app/(public)/f/[publicId]/_components/PublicFormTimeZoneControl.tsx — A time with its zone: a time box (the house clock input) and a zone select
src/app/(public)/f/[publicId]/_components/PublicFormTip.test.tsx — Tests: PublicFormTip
src/app/(public)/f/[publicId]/_components/PublicFormTip.tsx — The help text of a question as a tooltip
src/app/(public)/f/[publicId]/_components/PublicFormUploadedFile.test.tsx — Tests for PublicFormUploadedFile
src/app/(public)/f/[publicId]/_components/PublicFormUploadedFile.tsx — One kept file: its name, its size and a Remove button that works without script
src/app/(public)/f/[publicId]/_components/PublicFormView.tsx — The form: one plain POST form in the page-width card, the progress, the questions in a grid (cards under headings) or the review step, its buttons, and the saved-link card; hands each question its files, answers and today; a repeating section is drawn as its entries with add and remove buttons that post to the entries route
src/app/(public)/f/[publicId]/_components/dynamic-dropdowns.test.ts — Tests for dynamic-dropdowns: the dropdowns whose choices come from a repeating section.
src/app/(public)/f/[publicId]/_components/dynamic-dropdowns.ts — The dropdowns whose choices come from a repeating section, with only the keys that say where the choices come from
src/app/(public)/f/[publicId]/_lib/build-form-page-view.test.ts — Test: paging, skipped pages, stop pages, saved answers for rules, labels
src/app/(public)/f/[publicId]/_lib/build-form-page-view.ts — Which questions, page position, buttons, rule data and review the public form shows now (one page, a page of several, or the review)
src/app/(public)/f/[publicId]/_lib/build-review-sections.test.ts — Test: hidden questions, blanks, choices, ID masks, files
src/app/(public)/f/[publicId]/_lib/build-review-sections.ts — The review step's sections: one per visible page, with each question's answer as plain text
src/app/(public)/f/[publicId]/_lib/form-page-state.ts — Types for the public form page state, including paging, the review sections, the logo and footer choice every page carries, the saved-link card and the ID number state of each entry of a section
src/app/(public)/f/[publicId]/_lib/format-review-value.test.ts — Test: choices, dates, files, ID masks, blanks
src/app/(public)/f/[publicId]/_lib/format-review-value.ts — One answer as plain text for the review step (a dropdown fed from a section shows the person's name)
src/app/(public)/f/[publicId]/_lib/known-answer-of.ts — One earlier answer as a rules question reads it: a choice with Other text gives its pick, a list its picks, an ID or time gives nothing
src/app/(public)/f/[publicId]/_lib/known-answer-of.test.ts — Tests for known-answer-of.
src/app/(public)/f/[publicId]/_lib/review-entries-of.ts — The review step lines for a repeating section: one line per entry ("Director 1") with its questions as "Label: text"
src/app/(public)/f/[publicId]/_lib/leave-off-page-hidden.test.ts — Test: hidden questions and repeating sections left off the page
src/app/(public)/f/[publicId]/_lib/leave-off-page-hidden.ts — The fields that stay on a page: leaves off a question or repeating section hidden by an answer on another page
src/app/(public)/f/[publicId]/_lib/load-form-frame.test.ts — Tests: the firm, product or no logo, and the footer switch
src/app/(public)/f/[publicId]/_lib/load-form-frame.ts — Reads the logo and footer choice that frames every page of a public form (form, thank-you, closed)
src/app/(public)/f/[publicId]/_lib/load-form-page-state.ts — Decides what the public form page shows (the current page, or the review step, of a paged form), with defaults and preselected choices on a fresh page, the saved-link card after saving or emailing it, and a section-sourced dropdown's choices from the draft
src/app/(public)/f/[publicId]/_lib/load-page-draft.ts — Loads the draft named in the query
src/app/(public)/f/[publicId]/_lib/load-page-link.ts — Validates the personal contact link in the query and names its id
src/app/(public)/f/[publicId]/_lib/shows-resume-card.test.ts — Tests: showsResumeCard
src/app/(public)/f/[publicId]/_lib/shows-resume-card.ts — Whether the page shows the saved-link card: straight after saving, and again after any try at emailing the link, even one refused for the limit
src/app/(public)/f/[publicId]/entries/route.ts — POST route: add or remove one entry of a repeating section, keeping every answer, counted against the page-step limit, and send the person back to the page

## src/app/(public)/f/[publicId]/save-draft
src/app/(public)/f/[publicId]/save-draft/route.ts — POST save and continue later

## src/app/(public)/f/[publicId]/submit
src/app/(public)/f/[publicId]/submit/route.ts — POST submit

## src/app/(public)/f/[publicId]/upload
src/app/(public)/f/[publicId]/upload/route.ts — POST upload one file answer

## src/app/(public)/r/[token]
src/app/(public)/r/[token]/page.tsx — Document-request link page: the upload view, or a plain state card when the link is closed, expired or unknown

## src/app/(public)/r/[token]/_components
src/app/(public)/r/[token]/_components/PublicNotice.tsx — notice line
src/app/(public)/r/[token]/_components/PublicRequestItemCard.tsx — one item and its upload form
src/app/(public)/r/[token]/_components/PublicRequestView.tsx — checklist layout
src/app/(public)/r/[token]/_components/PublicStateCard.tsx — inactive and cancelled states
src/app/(public)/r/[token]/_components/PublicThanksCard.tsx — all-received state

## src/app/(public)/r/[token]/upload
src/app/(public)/r/[token]/upload/route.ts — POST upload, 303 back to the page

## src/app/(public)/s/[token]
src/app/(public)/s/[token]/page.tsx — Signing link page: the signer's documents and steps, or a plain card when the link is not active; ?auto=1 shows the saved-signature confirm screen to a hand-off session
src/app/(public)/s/[token]/page.test.tsx — Tests that the signing page says when the saved signature asked for cannot be read
src/app/(public)/s/[token]/save/route.ts — Saves a signer's answers as drafts while they work, with the checks of signing and its own limit
src/app/(public)/s/[token]/status/route.ts — The finish screen's light status: a change stamp and whether to stop polling, naming nobody
src/app/(public)/s/[token]/files/route.ts — Every file the signer is listed for, in one zip; a failure goes back to the page
src/app/(public)/s/[token]/files/[artifactId]/route.ts — One finished file the signer is listed for; anything else is 404

## src/app/(public)/s/[token]/_components
src/app/(public)/s/[token]/_components/CodePanel.tsx — Two plain forms: ask for a code by email, then type the code
src/app/(public)/s/[token]/_components/AutoSignPanel.tsx — The confirm screen for signing with the saved signature: documents, box counts, consent wording, the pictures (saved, or initials already drawn) and one button
src/app/(public)/s/[token]/_components/AutoSignPanel.test.tsx — Tests the confirm screen wording, pictures, counts and form
src/app/(public)/s/[token]/_components/ConsentPanel.tsx — The step before signing: the documents, what agreeing means, I agree to continue, and Decline.
src/app/(public)/s/[token]/_components/ConsentPanel.test.tsx — Tests that I agree stays off until the page is ready.
src/app/(public)/s/[token]/_components/FinishedPanel.tsx — finished-state card with what this signer may be promised; certificate link only when completed.
src/app/(public)/s/[token]/_components/FinishedPanel.test.tsx — Tests the certificate button link the centring rule is written for
src/app/(public)/s/[token]/_components/FieldPreviewText.tsx — The typed answer drawn inside its box, laid out as the signed PDF will be.
src/app/(public)/s/[token]/_components/SignPanel.tsx — The signing screen's server part: plain data for the signing surface; passes a staff signer's saved pictures on
src/app/(public)/s/[token]/_components/SignerHeader.tsx — Signing page header; names nothing for a code-protected link and asks for the code only on the code page.
src/app/(public)/s/[token]/_components/SigningNoticeBanner.tsx — Component: signing notice banner
src/app/(public)/s/[token]/_components/SigningPageView.tsx — Chooses the one panel the signer needs right now, the finish screen after signing; the saved-signature confirm screen for a hand-off session
src/app/(public)/s/[token]/_components/ClearSavedAnswers.tsx — Clears kept answers when signing is finished
src/app/(public)/s/[token]/_components/SignPanel.test.tsx — Tests the field focused after a refusal, the sender line, the file addresses and the other signatures' data.
src/app/(public)/s/[token]/_components/SigningPageView.test.tsx — Tests the finished pages, the finish screen, consent, the JavaScript and session-ended notices and Check again.
src/app/(public)/s/[token]/_components/DeclineDialog.tsx — Decline as a dialog: what it means for everyone, then the reason posted to the decline route.
src/app/(public)/s/[token]/_components/DeclineDialog.test.tsx — Tests the decline form, its wording and the three-character rule.
src/app/(public)/s/[token]/_components/DocumentViewer.tsx — One document: its pages, the thumbnails, loading and error states, and jumping to a field.
src/app/(public)/s/[token]/_components/DocumentViewer.test.tsx — Tests the loading and error states and that each page gets only its own boxes.
src/app/(public)/s/[token]/_components/DocumentViewer.jump.test.tsx — Tests that one jump lands once, and again when asked again.
src/app/(public)/s/[token]/_components/DrawPad.tsx — Pad to draw a signature or initials, with undo and clear.
src/app/(public)/s/[token]/_components/DrawPad.test.tsx — Tests that a tap gives nothing, a stroke gives a picture and undo removes it.
src/app/(public)/s/[token]/_components/FieldButton.tsx — One field as a real button on the page, showing its state and what will be printed.
src/app/(public)/s/[token]/_components/FieldButton.test.tsx — Tests each field type and state and the button's name.
src/app/(public)/s/[token]/_components/FieldCaption.tsx — The guide at the current field: name and required or not (until filled), any problem, and the count bubble beside its box that leads to the next field.
src/app/(public)/s/[token]/_components/FieldCaption.test.tsx — Tests the words, the bubble and which side it takes.
src/app/(public)/s/[token]/_components/MeasuredFieldCaption.tsx — The field guide measured once drawn, so it is placed by its real size.
src/app/(public)/s/[token]/_components/MeasuredFieldCaption.test.tsx — Tests that the measured size reaches the guide.
src/app/(public)/s/[token]/_components/RemovePictureDialog.tsx — Asks before the signer's signature or initials are removed from every box and from saved progress.
src/app/(public)/s/[token]/_components/RemovePictureDialog.test.tsx — Tests the wording and that only the confirm button removes.
src/app/(public)/s/[token]/_components/DocumentPicker.tsx — Names the open document and lists all of them with their progress to pick another.
src/app/(public)/s/[token]/_components/DocumentPicker.test.tsx — Tests the closed button, the list and picking a document.
src/app/(public)/s/[token]/_components/OtherSignature.tsx — Another signer's signature or initials on the page, read-only, with their name.
src/app/(public)/s/[token]/_components/OtherSignature.test.tsx — Tests the picture's name and that it is not a button.
src/app/(public)/s/[token]/_components/PageCanvas.tsx — Draws one page only while it is near the screen and frees it when far.
src/app/(public)/s/[token]/_components/PageCanvas.test.tsx — Tests that far pages are not drawn, the width cap and the retry.
src/app/(public)/s/[token]/_components/PageThumb.tsx — One page in the page list: small picture, number and a dot, or a tick once its fields are filled.
src/app/(public)/s/[token]/_components/PageThumb.test.tsx — Tests the thumbnail's name and current mark.
src/app/(public)/s/[token]/_components/SignatureDialog.tsx — The signature or initials dialog with Draw, Type and Upload, the current picture, Clear this box and Remove my signature. A signed-in staff signer can also use their saved picture.
src/app/(public)/s/[token]/_components/SignatureDialog.test.tsx — Tests the labels, the current signature panel, the notes for several boxes, Clear this box, the disabled button and the button row the phone layout uses.
src/app/(public)/s/[token]/_components/SigningDocuments.tsx — The signer's documents with the document picker, zoom and per-document progress.
src/app/(public)/s/[token]/_components/SigningDocuments.test.tsx — Tests the picker, hidden documents and the stacked preview.
src/app/(public)/s/[token]/_components/SigningHeader.tsx — Sticky header: title, sender, save status, progress, the one primary action and the menu.
src/app/(public)/s/[token]/_components/SigningHeader.test.tsx — Tests the texts, progress, the signed or done word, the primary button's id and busy state.
src/app/(public)/s/[token]/_components/SigningMenu.tsx — The header menu: download the original, finish later and decline.
src/app/(public)/s/[token]/_components/SigningMenu.test.tsx — Tests the menu entries and that long file names are cut with the full name on hover.
src/app/(public)/s/[token]/_components/SigningPageSheet.tsx — One page sheet: canvas, other signatures, field buttons and the current field's guide right after its button.
src/app/(public)/s/[token]/_components/SigningPageSheet.test.tsx — Tests that boxes show before the page is drawn, and when the current field has a guide.
src/app/(public)/s/[token]/_components/use-shown-size.ts — The size on screen of a page sheet or the field guide, for placing the guide.
src/app/(public)/s/[token]/_components/use-shown-size.test.ts — Tests for `use-shown-size`.
src/app/(public)/s/[token]/_components/SigningProblems.tsx — The refused answers listed under the header, each with a Show button.
src/app/(public)/s/[token]/_components/SigningProblems.test.tsx — Tests the list and Show.
src/app/(public)/s/[token]/_components/SigningSurface.tsx — The signing screen's state: header, documents, dialogs, saved progress and the one form that posts the answers; passes a staff signer's saved pictures to the signature dialog
src/app/(public)/s/[token]/_components/SigningSurface.test.tsx — Tests the posted inputs, the submit guards for unsigned boxes and the preview.
src/app/(public)/s/[token]/_components/SigningSurface.flow.test.tsx — Tests the path from a box through its dialog to the posted form, across documents, and signing one box at a time.
src/app/(public)/s/[token]/_components/TextFieldDialog.tsx — Dialog for a text, name, company or title box, with the length and fit limits.
src/app/(public)/s/[token]/_components/TextFieldDialog.test.tsx — Tests the prefill, the 500-character limit and the problem line.
src/app/(public)/s/[token]/_components/ThumbRail.tsx — The page list beside a document on wide screens.
src/app/(public)/s/[token]/_components/ThumbRail.test.tsx — Tests the page list.
src/app/(public)/s/[token]/_components/TypePad.tsx — Type a name or initials and see it in the script font.
src/app/(public)/s/[token]/_components/TypePad.test.tsx — Tests the initial value, stale renders, the font error, a late picture and typing marked unsaved.
src/app/(public)/s/[token]/_components/UploadPad.tsx — Choose a PNG or JPEG picture of a signature and preview it.
src/app/(public)/s/[token]/_components/UploadPad.test.tsx — Tests the error and success paths.
src/app/(public)/s/[token]/_components/ViewerToolbar.tsx — Zoom out, fit width, zoom in and Open PDF.
src/app/(public)/s/[token]/_components/ViewerToolbar.test.tsx — Tests the zoom buttons and the link.
src/app/(public)/s/[token]/_components/use-keepalive.ts — Pings the link every five minutes while the signing page is open.
src/app/(public)/s/[token]/_components/use-keepalive.test.ts — Tests the timer.
src/app/(public)/s/[token]/_components/use-leave-warning.ts — Warns before leaving with unsigned answers.
src/app/(public)/s/[token]/_components/use-leave-warning.test.ts — Tests when the warning is raised.
src/app/(public)/s/[token]/_components/use-near-screen.ts — Whether an element is on or near the screen.
src/app/(public)/s/[token]/_components/use-near-screen.test.ts — Tests the observer.
src/app/(public)/s/[token]/_components/use-online.ts — Whether the browser is online.
src/app/(public)/s/[token]/_components/use-online.test.ts — Tests the server value.
src/app/(public)/s/[token]/_components/use-pdf-pages.ts — A document's page sizes, loaded when first wanted, with retry.
src/app/(public)/s/[token]/_components/use-pdf-pages.test.ts — Tests loading, error and retry.
src/app/(public)/s/[token]/_components/use-signing-answers.ts — The signer's answers in one store, started from the saved draft, kept in this tab and restored.
src/app/(public)/s/[token]/_components/use-signing-answers.test.ts — Tests restore, save, the preview and failing storage.
src/app/(public)/s/[token]/_components/use-sticky-offsets.ts — Measures the sticky header and bar so jumps and the page list stop below them.
src/app/(public)/s/[token]/_components/use-sticky-offsets.test.ts — Tests the measured values.
src/app/(public)/s/[token]/_components/FinishLaterDialog.tsx — Finish later: saves, then says the progress is saved and until when, that it is not, or to reload
src/app/(public)/s/[token]/_components/FinishLaterDialog.test.tsx — Tests that it never says saved early, the reload case and the one announced region
src/app/(public)/s/[token]/_components/FinishPoll.tsx — Polls the status route while the finish screen can still change, and refreshes on a change
src/app/(public)/s/[token]/_components/FinishPoll.test.tsx — Tests refresh on change only, stopping, and no polling while hidden
src/app/(public)/s/[token]/_components/FinishScreen.tsx — The page after signing: the timeline, what happens next and the file downloads
src/app/(public)/s/[token]/_components/FinishScreen.test.tsx — Tests the timeline, no names of others and the download links
src/app/(public)/s/[token]/_components/SaveStatus.tsx — The quiet Saving, Saved or Not saved line in the header, announced politely
src/app/(public)/s/[token]/_components/SaveStatus.test.tsx — Tests the live region, the words and the Try again and Reload buttons
src/app/(public)/s/[token]/_components/use-draft-save.ts — Saves the answers to the server as they change, one save at a time
src/app/(public)/s/[token]/_components/use-draft-save.test.ts — Tests that a disabled page sends nothing and a signature saves at once
src/app/(public)/s/[token]/_components/use-signing-answers-draft.test.ts — Tests restore from the server draft against this tab's copy

## src/app/(public)/s/[token]/_lib
src/app/(public)/s/[token]/_lib/access-cookie-header.ts — Set-Cookie header for that cookie
src/app/(public)/s/[token]/_lib/access-cookie-name.ts — name of the per-recipient access cookie
src/app/(public)/s/[token]/_lib/allow-link-get.ts — per-token and per-IP rate limit for signing-file GETs.
src/app/(public)/s/[token]/_lib/allow-link-post.ts — per-token and per-IP POST limit for signing links.
src/app/(public)/s/[token]/_lib/client-info.ts — evidence IP and browser via `clientIp`.
src/app/(public)/s/[token]/_lib/load-link-context.ts — Load link context, the code session and the staff hand-off session
src/app/(public)/s/[token]/_lib/load-staff-signing.ts — What a hand-off session may use of the saved signature: the dialog pictures, and the confirm screen worked out against the saved progress, or why it is not shown
src/app/(public)/s/[token]/_lib/read-cookie.ts — reads one cookie from a header
src/app/(public)/s/[token]/_lib/redirect-to-link.ts — Plain 303 back to the signing page, with a notice code and any wrong field ids and reasons
src/app/(public)/s/[token]/_lib/redirect-to-link.test.ts — Tests that the address carries at most as many wrong fields as the page reads.
src/app/(public)/s/[token]/_lib/refused.ts — empty response with a status
src/app/(public)/s/[token]/_lib/signing-notice.ts — Signing notice, including the Sign now ones
src/app/(public)/s/[token]/_lib/field-problem-text.ts — Plain-words message for one field's problem, with its name and page.
src/app/(public)/s/[token]/_lib/name-unprintable.ts — Adds the letters that can't be printed to their message, read from the answer in the browser
src/app/(public)/s/[token]/_lib/name-unprintable.test.ts — Tests that the letters are found again and never go through the address
src/app/(public)/s/[token]/_lib/field-problem-text.test.ts — Tests the messages for a signature or initials box still to fill.
src/app/(public)/s/[token]/_lib/finished-text.ts — Title and sentence of a signer's finished page, promising only what is planned.
src/app/(public)/s/[token]/_lib/finished-text.test.ts — Tests the finished page wording and the decline, header and download-link pages.
src/app/(public)/s/[token]/_lib/order-signer-fields.ts — The signer's fields in reading order, with name, document and page.
src/app/(public)/s/[token]/_lib/order-signer-fields.test.ts — Tests the reading order and the numbering of same-named fields.
src/app/(public)/s/[token]/_lib/parse-field-problems.ts — Reads the wrong-field ids and reason codes from the sign page's address.
src/app/(public)/s/[token]/_lib/parse-field-problems.test.ts — Tests that only well-formed ids and known reasons are kept.
src/app/(public)/s/[token]/_lib/problem-focus-id.ts — The field to bring into view after a refused sign attempt.
src/app/(public)/s/[token]/_lib/problem-focus-id.test.ts — Tests which field gets the focus.
src/app/(public)/s/[token]/_lib/suggest-initials.ts — The suggested typed initials from a signer's name.
src/app/(public)/s/[token]/_lib/suggest-initials.test.ts — Tests the initials suggestion.
src/app/(public)/s/[token]/_lib/preview-lines.ts — The typed answer as lines placed inside its box.
src/app/(public)/s/[token]/_lib/preview-lines.test.ts — Tests the preview lines.
src/app/(public)/s/[token]/_lib/too-large.ts — The 413 response for a signing request body over the limit
src/app/(public)/s/[token]/_lib/answers-from-saved.ts — Reads the answers kept in this tab, ignoring anything unexpected.
src/app/(public)/s/[token]/_lib/answers-from-saved.test.ts — Tests for `answers-from-saved`.
src/app/(public)/s/[token]/_lib/answers-to-saved.ts — The answers, their server revision and what this tab changed, in the shape kept in this tab.
src/app/(public)/s/[token]/_lib/allow-draft-save.ts — Rate limit of draft saves, apart from the consent, sign and decline one
src/app/(public)/s/[token]/_lib/allow-status-get.ts — Rate limit of the finish screen's status polls
src/app/(public)/s/[token]/_lib/create-save-queue.ts — The autosave queue: waits, sends one save at a time, stops when the page is out of date
src/app/(public)/s/[token]/_lib/create-save-queue.test.ts — Tests the delay, single flight, revisions, the stop when stale and failures
src/app/(public)/s/[token]/_lib/draft-form-body.ts — The body of one draft save: only what changed since the last confirmed save
src/app/(public)/s/[token]/_lib/draft-form-body.test.ts — Tests which answers and pictures are sent
src/app/(public)/s/[token]/_lib/changed-keys.ts — The answers that differ from what the server last confirmed
src/app/(public)/s/[token]/_lib/saved-changes.ts — Reads which answers a tab's kept copy changed
src/app/(public)/s/[token]/_lib/done-pages.ts — The pages whose fields are filled, for the thumbnail marks
src/app/(public)/s/[token]/_lib/done-pages.test.ts — Tests required fields, and a page with only optional ones
src/app/(public)/s/[token]/_lib/read-draft-form.ts — Reads a draft save post; refuses a bad revision
src/app/(public)/s/[token]/_lib/read-draft-form.test.ts — Tests revisions and the unchanged, removed and new picture cases
src/app/(public)/s/[token]/_lib/send-draft.ts — Posts one draft save and says whether it was saved, stale, failed or needs a reload
src/app/(public)/s/[token]/_lib/send-draft.test.ts — Tests the answer for each response
src/app/(public)/s/[token]/_lib/with-draft-answers.ts — The page's starting answers with the signer's saved draft over them
src/app/(public)/s/[token]/_lib/restore-answers.ts — Lays this tab's unsaved changes over the server draft; otherwise the newer of the two. A copy from before per-box signing is applied to every box
src/app/(public)/s/[token]/_lib/restore-answers.test.ts — Tests that a removed picture stays removed, an older copy loses and only this tab's changes are laid over
src/app/(public)/s/[token]/_lib/mark-older-pictures.ts — Applies a copy's picture to every box when it was kept before boxes were signed one at a time.
src/app/(public)/s/[token]/_lib/mark-older-pictures.test.ts — Tests older copies against this page's copies, directly and through restore.
src/app/(public)/s/[token]/_lib/picture-field-ids.ts — The signature and initials box ids across all documents.
src/app/(public)/s/[token]/_lib/picture-field-ids.test.ts — Tests for `picture-field-ids`.
src/app/(public)/s/[token]/_lib/picture-kind.ts — Which picture a field type takes: signature, initials or none.
src/app/(public)/s/[token]/_lib/picture-kind.test.ts — Tests for `picture-kind`.
src/app/(public)/s/[token]/_lib/progress-noun.ts — Whether the counts say signed or done.
src/app/(public)/s/[token]/_lib/progress-noun.test.ts — Tests for `progress-noun`.
src/app/(public)/s/[token]/_lib/saved-revision.ts — The server revision noted in this tab's saved answers
src/app/(public)/s/[token]/_lib/needs-code-for-files.ts — Whether a signer who has signed must pass the code again to reach the files
src/app/(public)/s/[token]/_lib/needs-code-for-files.test.ts — Tests the four conditions
src/app/(public)/s/[token]/_lib/file-headers.ts — Attachment headers for a signer's file, keeping the name shown on screen
src/app/(public)/s/[token]/_lib/finish-stamp.ts — A short text that changes when the finish screen would
src/app/(public)/s/[token]/_lib/finish-stamp.test.ts — Tests what changes the stamp
src/app/(public)/s/[token]/_lib/finish-text.ts — The words of the finish screen: who is left and what happens next
src/app/(public)/s/[token]/_lib/finish-text.test.ts — Tests that no email is promised unless planned and a failure never blames the signer
src/app/(public)/s/[token]/_lib/poll-delay.ts — How long the finish screen waits before its next poll, or to stop
src/app/(public)/s/[token]/_lib/poll-delay.test.ts — Tests both back-off sequences and the give-up time
src/app/(public)/s/[token]/_lib/portal-cookie-name.ts — Name of the sign-now hand-off cookie
src/app/(public)/s/[token]/_lib/portal-cookie-header.ts — Set-Cookie header of the hand-off cookie
src/app/(public)/s/[token]/_lib/portal-cookie-header.test.ts — Tests the hand-off cookie attributes
src/app/(public)/s/[token]/_lib/answers-to-saved.test.ts — Tests for `answers-to-saved`.
src/app/(public)/s/[token]/_lib/build-sign-documents.ts — The session's documents as plain data with fields in reading order.
src/app/(public)/s/[token]/_lib/build-sign-documents.test.ts — Tests for `build-sign-documents`.
src/app/(public)/s/[token]/_lib/check-signature-png.ts — Checks a signature picture against the server's size rules before it is used.
src/app/(public)/s/[token]/_lib/check-signature-png.test.ts — Tests for `check-signature-png`.
src/app/(public)/s/[token]/_lib/contain-box.ts — The largest centred rectangle with the same ratio.
src/app/(public)/s/[token]/_lib/contain-box.test.ts — Tests for `contain-box`.
src/app/(public)/s/[token]/_lib/count-ink.ts — Counts the pixels that carry ink.
src/app/(public)/s/[token]/_lib/count-ink.test.ts — Tests for `count-ink`.
src/app/(public)/s/[token]/_lib/draw-strokes.ts — Draws the pad's strokes.
src/app/(public)/s/[token]/_lib/draw-strokes.test.ts — Tests for `draw-strokes`.
src/app/(public)/s/[token]/_lib/field-action-label.ts — The words on an empty field box.
src/app/(public)/s/[token]/_lib/field-action-label.test.ts — Tests for `field-action-label`.
src/app/(public)/s/[token]/_lib/field-button-name.ts — A field button's full name: action, field, state (a signed box can be changed) and place.
src/app/(public)/s/[token]/_lib/field-button-name.test.ts — Tests for `field-button-name`.
src/app/(public)/s/[token]/_lib/has-unsigned-answers.ts — Whether the answers differ from what is stored: drives saving and the leave warning.
src/app/(public)/s/[token]/_lib/has-unsigned-answers.test.ts — Tests for `has-unsigned-answers`.
src/app/(public)/s/[token]/_lib/initial-answers.ts — The answers the page starts with.
src/app/(public)/s/[token]/_lib/initial-answers.test.ts — Tests for `initial-answers`.
src/app/(public)/s/[token]/_lib/is-field-done.ts — Whether a field has its answer; a signature or initials box needs the picture applied to that box.
src/app/(public)/s/[token]/_lib/is-field-done.test.ts — Tests for `is-field-done`.
src/app/(public)/s/[token]/_lib/is-field-needed.ts — Whether the signer must act on a field.
src/app/(public)/s/[token]/_lib/is-field-needed.test.ts — Tests for `is-field-needed`.
src/app/(public)/s/[token]/_lib/knock-out-white.ts — Makes near-white pixels of an uploaded picture transparent.
src/app/(public)/s/[token]/_lib/knock-out-white.test.ts — Tests for `knock-out-white`.
src/app/(public)/s/[token]/_lib/next-needed-field.ts — The next unfilled required field in reading order, wrapping.
src/app/(public)/s/[token]/_lib/next-needed-field.test.ts — Tests for `next-needed-field`.
src/app/(public)/s/[token]/_lib/place-field-bubble.ts — Places the guide beside the current box: right, left, above, below, else the first clear gap; never over another of the signer's boxes.
src/app/(public)/s/[token]/_lib/place-field-bubble.test.ts — Tests for `place-field-bubble`.
src/app/(public)/s/[token]/_lib/other-signature-marks.ts — Other signers' boxes, pictures and words, as browser-safe data, with no stored file id.
src/app/(public)/s/[token]/_lib/other-signature-marks.test.ts — Tests for `other-signature-marks`.
src/app/(public)/s/[token]/_lib/primary-action.ts — Start, Next field or Finish signing.
src/app/(public)/s/[token]/_lib/primary-action.test.ts — Tests for `primary-action`.
src/app/(public)/s/[token]/_lib/scroll-to-field.ts — Focuses a field box and scrolls it to the middle.
src/app/(public)/s/[token]/_lib/scroll-to-field.test.ts — Tests for `scroll-to-field`.
src/app/(public)/s/[token]/_lib/session-lapsed.ts — Whether the code is being asked for again after consent.
src/app/(public)/s/[token]/_lib/session-lapsed.test.ts — Tests for `sessionLapsed`.
src/app/(public)/s/[token]/_lib/signing-model.ts — Types for the signing page's documents, fields, answers, marks, the field guide and the picture box ids.
src/app/(public)/s/[token]/_lib/signing-progress.ts — How many required fields are done.
src/app/(public)/s/[token]/_lib/signing-progress.test.ts — Tests for `signing-progress`.
src/app/(public)/s/[token]/_lib/typed-signature-image.ts — The typed name as a picture in the self-hosted script font.
src/app/(public)/s/[token]/_lib/typed-signature-image.test.ts — Tests for `typed-signature-image`.
src/app/(public)/s/[token]/_lib/upload-signature-image.ts — An uploaded PNG or JPEG fitted to the signature box as a PNG.
src/app/(public)/s/[token]/_lib/upload-signature-image.test.ts — Tests for `upload-signature-image`.
src/app/(public)/s/[token]/_lib/zoom-step.ts — The next zoom level in or out.
src/app/(public)/s/[token]/_lib/zoom-step.test.ts — Tests for `zoom-step`.

## src/app/(public)/s/[token]/code
src/app/(public)/s/[token]/code/route.ts — Sends a one-time code to the signer's email, also to one who has signed and wants the files

## src/app/(public)/s/[token]/consent
src/app/(public)/s/[token]/consent/route.ts — Records the consent; notes a hand-off session

## src/app/(public)/s/[token]/decline
src/app/(public)/s/[token]/decline/route.ts — Route handler for /s/[token]/decline

## src/app/(public)/s/[token]/documents/[docId]/file
src/app/(public)/s/[token]/documents/[docId]/file/route.ts — GET route that serves one signer document inline.

## src/app/(public)/s/[token]/signatures/[fieldId]
src/app/(public)/s/[token]/signatures/[fieldId]/route.ts — GET route that serves another signer's picture under the signing link's checks.

## src/app/(public)/s/[token]/sign
src/app/(public)/s/[token]/sign/route.ts — The signing post: answers with the signature and initials images; keeps a code session for the finish screen; notes a hand-off session

## src/app/(public)/s/[token]/verify-code
src/app/(public)/s/[token]/verify-code/route.ts — Checks the one-time code and sets the access cookie, also for a signer who has signed

## src/app/(public)/verify/[id]
src/app/(public)/verify/[id]/page.tsx — Public certificate check by ID, rate-limited; shows not-found for envelopes that are not completed

## src/app/(public)/verify/[id]/_components
src/app/(public)/verify/[id]/_components/CertificateCheckMenu.tsx — the certificate's single "…" menu that holds the PDF check
src/app/(public)/verify/[id]/_components/CertificateCheckUpload.tsx — Upload a signed PDF, with or without the certificate, to compare its fingerprint (shown inside the "…" menu), saying which file is accepted
src/app/(public)/verify/[id]/_components/CertificateDownloadButton.tsx — Disabled "Download certificate (PDF)" with where to get it: the completion email or the sender
src/app/(public)/verify/[id]/_components/CertificateLookupForm.tsx — A plain GET form
src/app/(public)/verify/[id]/_components/CertificateSummary.tsx — What the certificate states: title, completion time and masked signers, then the file fingerprints
src/app/(public)/verify/[id]/_components/CertificateFingerprints.tsx — Each signed copy's file name and SHA-256 on the certificate check page.
src/app/(public)/verify/[id]/_components/CertificateFingerprints.test.tsx — Tests the fingerprints, the copy button and the page's width rules.
src/app/(public)/verify/[id]/_components/CopyHashButton.tsx — Copies one fingerprint and says whether it worked.
src/app/(public)/verify/[id]/_components/CheckResultNotice.tsx — Says whether the uploaded PDF is a current signed copy of the envelope
src/app/(public)/verify/[id]/_components/verify-wording.test.tsx — Tests where the page says the ID is, which PDF the check accepts and where to get the certificate

## src/app/(public)/verify/[id]/_lib
src/app/(public)/verify/[id]/_lib/allow-verify-view.ts — Per-IP and per-certificate rate limit for certificate page views.

## src/app/(public)/verify/[id]/check
src/app/(public)/verify/[id]/check/route.ts — PDF hash check (50 MB cap, the largest stored file)

## src/app/(public)/verify/[id]/check/_lib
src/app/(public)/verify/[id]/check/_lib/allow-check-post.ts — Allow check post

## src/app/(public)/verify/[id]/download
src/app/(public)/verify/[id]/download/route.test.ts — Tests for the download route's rate keys, no-IP case and its one identical refusal.
src/app/(public)/verify/[id]/download/route.ts — GET route that serves the signed PDF for a signed completion link; every refused link goes to the same explaining page.

## src/app/(public)/verify/[id]/download/_lib
src/app/(public)/verify/[id]/download/_lib/allow-download-get.ts — Per-IP and per-certificate rate limit for signed-copy downloads; no shared unknown bucket.
src/app/(public)/verify/[id]/download/_lib/download-headers.ts — Headers for the signed PDF download: attachment, nosniff, no cache, no referrer.
src/app/(public)/verify/[id]/download/_lib/link-not-working.ts — The one redirect every refused download link gets.
src/app/(public)/verify/[id]/download/_lib/parse-download-query.ts — Parses the a, x and s parameters of a completion link, or null when malformed.
src/app/(public)/verify/[id]/download/_lib/plain-text.ts — Short no-store plain-text response for the download route's refusals.

## src/app/(public)/verify/link-not-working
src/app/(public)/verify/link-not-working/page.tsx — Page for a download link that does not work, saying how to get a fresh copy.

## src/app/(public)/verify/lookup
src/app/(public)/verify/lookup/route.ts — GET redirect from the lookup form

## src/app/(staff)
src/app/(staff)/documents/forms/[id]/drafts/[did]/files/[uploadId]/route.test.ts — Tests the draft file download: always an attachment, nosniff, errors map to their status
src/app/(staff)/documents/forms/[id]/drafts/[did]/files/[uploadId]/route.ts — Downloads one file a saved draft holds (forms read; always an attachment, never inline)
src/app/(staff)/documents/forms/[id]/responses/[rid]/_lib/ai-review-date-text.test.ts — Tests the review date text
src/app/(staff)/documents/forms/[id]/responses/[rid]/_lib/ai-review-date-text.ts — A stored review date as day-first Singapore time
src/app/(staff)/layout.tsx — Staff layout: loads session, workspaces, Score connection and address, the New menu entries, builds AppShell
src/app/(staff)/page.tsx — Home: greeting, the Start here card and the three cards (need a fix, for approval, due this week) with the Score strip
src/app/(staff)/page.test.tsx — Test that Home starts anew for another chosen company

## src/app/(staff)/_score/actions
src/app/(staff)/_score/actions/ask-score-action.ts — Server action for the Ask Score question: saves it and returns at once; the call to Score runs after the reply
src/app/(staff)/_score/actions/clear-ask-score-action.ts — Server action for Clear in the Ask Score window (hides the person's own questions from it)
src/app/(staff)/_score/actions/list-ask-score-action.ts — Server action that loads the person's own Ask Score questions and answers for the window
src/app/(staff)/_score/actions/hand-to-score-action.ts — Server action for the hand-to-Score button.

## src/app/(staff)/acra
src/app/(staff)/acra/page.tsx — ACRA page: 50 records a page with sortable columns; says so when Oakportal holds no ACRA data, or when a search count stopped at 2,000.
src/app/(staff)/acra/page.test.tsx — Tests the ACRA page wording with and without ACRA data, the sync states, and its paging and sorting links

## src/app/(staff)/acra/_components
src/app/(staff)/acra/_components/AcraTable.tsx — ACRA entity table with fixed column widths and a Columns chooser; a row opens the client or the Add as prospect dialog.
src/app/(staff)/acra/_components/AcraTable.test.tsx — Tests the ACRA table's column widths, server sorting and Columns chooser.
src/app/(staff)/acra/_components/use-acra-sync-watch.ts — Hook that refreshes the ACRA page every 10 seconds while a sync runs and for 30 seconds after a click, not in a hidden tab
src/app/(staff)/acra/_components/AcceptSmallerRegisterButton.test.tsx — Tests the accept button sends the refusal it was given, shows that the sync started and keeps refreshing, and shows the refusal reason
src/app/(staff)/acra/_components/AcceptSmallerRegisterButton.tsx — "Accept the smaller register" button, shown only after a sync was refused for a drop in records, to people with acra:update; accepts it and starts the sync, then refreshes the page until it shows the sync running
src/app/(staff)/acra/_components/AddAsProspectButton.tsx — Button that adds an ACRA entity as a prospect company
src/app/(staff)/acra/_components/SyncNowButton.tsx — Sync now button for people with acra:update; refreshes the page every 10 seconds (not while the tab is hidden) while a sync runs and stops when it ends; shows why a start was refused
src/app/(staff)/acra/_components/SyncNowButton.test.tsx — Tests for the Sync now button states
src/app/(staff)/acra/_components/SyncNowButton.polling.test.tsx — Tests that the page is refreshed while a sync runs and for a short while after a click, not while the tab is hidden, then stops

## src/app/(staff)/acra/_lib
src/app/(staff)/acra/_lib/describe-acra-sync.test.ts — Tests for describe-acra-sync
src/app/(staff)/acra/_lib/describe-acra-sync.ts — Text for the ACRA sync line under the page title: running since, last finished, data as of, entity count and companies updated
src/app/(staff)/acra/_lib/describe-acra-data-as-of.ts — Singapore day of the ACRA collection the data is as of, or empty
src/app/(staff)/acra/_lib/describe-acra-sync-error.ts — Last ACRA sync error in plain words for the note under the table; hidden while a sync runs; only people who can sync are told to press Sync now; a refusal for a drop shows every count and points to Accept the smaller register
src/app/(staff)/acra/_lib/describe-acra-refusal.ts — One sentence per drop behind a sync refused for a drop in records (the whole register and each dataset, down to none kept), or null; decides whether the page offers Accept the smaller register
src/app/(staff)/acra/_lib/is-acra-sync-running.ts — True while an ACRA sync's heartbeat is under 15 minutes old
src/app/(staff)/acra/_lib/format-acra-date.test.ts — Tests for format-acra-date
src/app/(staff)/acra/_lib/format-acra-date.ts — Shows an ACRA ISO date as 27 Nov 2013

src/app/(staff)/acra/_lib/acra-columns.ts — ACRA table and CSV column list
src/app/(staff)/acra/_lib/acra-columns.test.ts — Tests which ACRA columns sort on the server
src/app/(staff)/acra/_lib/acra-row.ts — The text row of one ACRA record
src/app/(staff)/acra/_lib/build-acra-row.ts — Stored ACRA record to a text row
src/app/(staff)/acra/_lib/build-acra-row.test.ts — Tests that ACRA's "na" reads as blank
src/app/(staff)/acra/_lib/acra-date-text.ts — ACRA date as "27 Nov 2013", "na" as blank
src/app/(staff)/acra/_lib/acra-list-href.ts — The ACRA list link with search, sort, page and open row
src/app/(staff)/acra/_lib/acra-list-href.test.ts — Tests for acraListHref
src/app/(staff)/acra/_lib/describe-acra-fye.ts — Calculated FYE of a record as "31 Dec"
src/app/(staff)/acra/_components/AcraTable.fye-note.test.tsx — Tests that no note shows under the calculated FYE column

## src/app/(staff)/acra/actions
src/app/(staff)/acra/actions/accept-smaller-acra-register-action.ts — Server action for Accept the smaller register: accepts the refusal the person saw for the next sync, then starts that sync (none when accepting is refused)
src/app/(staff)/acra/actions/accept-smaller-acra-register-action.test.ts — Tests the accept action accepts before it starts the sync, starts none when accepting is refused, and returns a permission error as a message
src/app/(staff)/acra/actions/sync-acra-now-action.ts — Server action for Sync now: takes the user's ctx and calls startAcraSync; returns at once
src/app/(staff)/acra/actions/add-acra-as-prospect-action.ts — Server action: creates a prospect company from an ACRA entity (entity type mapped by lib/companies)

## src/app/(staff)/actions
src/app/(staff)/actions/search-palette-action.ts — Server action behind the search palette: clients and people matching the typed text, checked against the person's permissions
src/app/(staff)/actions/sign-out-action.ts — Server action: signs out (passing the client ip) and redirects to login
src/app/(staff)/actions/switch-workspace-action.ts — Server action: switches the active workspace (passes whether the session was opened with Microsoft, so switchWorkspace holds it to workspaces with Microsoft sign-in on)

## src/app/(staff)/communication
src/app/(staff)/communication/page.tsx — Communication page: matched emails and the always-shown calls, meetings and notes log, each paged 50 at a time; the setup link is for people who may change connectors.
src/app/(staff)/communication/page.test.tsx — Tests that the Communication setup link needs the right to change connectors

## src/app/(staff)/communication/_components
src/app/(staff)/communication/_components/CommunicationFilters.tsx — GET form with channel and direction filters, and a company filter when allowed
src/app/(staff)/communication/_components/LogCommunicationButton.tsx — Visible Log a call or note button with its dialog; small by default, normal size in a page head.
src/app/(staff)/communication/_components/LogCommunicationButton.test.tsx — Tests the button's default small size, the normal size, and that it hides with no company.
src/app/(staff)/communication/_components/LogCommunicationForm.tsx — Form to log a call, meeting, note or email
src/app/(staff)/communication/_components/CommunicationLogCard.tsx — Calls, meetings and notes card for a company or contact page; says when only the newest are shown
src/app/(staff)/communication/_components/CommunicationRowActions.tsx — Open, Edit and Remove for one logged call, meeting or note; Remove shows an "Entry removed" toast
src/app/(staff)/communication/_components/CommunicationSubLine.test.tsx — Tests that the edit note sits on its own line under the summary
src/app/(staff)/communication/_components/CommunicationSubLine.tsx — The lines under a logged entry's subject: channel, direction and summary, then "Edited by …" on its own line
src/app/(staff)/communication/_components/EditCommunicationForm.tsx — form to change a logged call, meeting or note
src/app/(staff)/communication/_components/LoggedCommunicationTable.tsx — calls, meetings and notes table with Logged by, When and row actions
src/app/(staff)/communication/_components/OutlookMark.tsx — the "From mailbox" mark and the Open in Outlook link under an email's subject (https links only)
src/app/(staff)/communication/_components/SyncMailboxButton.tsx — Sync now (no icon, like ACRA's): reads the shared mailbox and shows the outcome; disabled with a reason when the mailbox is not set up
src/app/(staff)/communication/_components/SyncMailboxButton.test.tsx — Tests that Sync now carries no icon.

## src/app/(staff)/communication/_lib
src/app/(staff)/communication/_lib/communication-columns.tsx — Table columns: emails (From, Received) and the log (Logged by, When)
src/app/(staff)/communication/_lib/communication-filter-items.test.ts — Tests for communicationFilterItems and communicationHref
src/app/(staff)/communication/_lib/communication-filter-items.ts — One chip per calls, meetings and notes filter that is on
src/app/(staff)/communication/_lib/communication-href.ts — The communication page address for these filters, with the calls card open
src/app/(staff)/communication/_lib/parse-communication-filters.test.ts — Tests for parse-communication-filters
src/app/(staff)/communication/_lib/parse-communication-filters.ts — Reads company, channel and direction filters from the URL
src/app/(staff)/communication/_lib/to-communication-rows.test.ts — Tests for to-communication-rows
src/app/(staff)/communication/_lib/to-communication-rows.ts — Turns communications into display rows with Singapore dates
src/app/(staff)/communication/_lib/with-singapore-offset.test.ts — Tests for with-singapore-offset
src/app/(staff)/communication/_lib/with-singapore-offset.ts — Adds the Singapore offset to a datetime-local value
src/app/(staff)/communication/_lib/mailbox-status-text.ts — the line under Matched emails: last sync time and outcome, with the note of emails left out

src/app/(staff)/communication/_lib/communication-sort-value.ts — The sort keys and values of the communication tables
src/app/(staff)/communication/_lib/load-communication-page.ts — One page of a communication list, sorted across all pages
src/app/(staff)/communication/_lib/load-matched-emails.ts — One page of matched emails as table rows
src/app/(staff)/communication/_lib/communication-pager-href.ts — A Communication pager's base link, keeping the other table's page
src/app/(staff)/communication/_lib/communication-pager-href.test.ts — Tests for communicationPagerHref
src/app/(staff)/communication/_components/CommunicationLogCard.test.tsx — Tests the card says when there are more entries than it shows

## src/app/(staff)/communication/actions
src/app/(staff)/communication/actions/form-to-log-input.test.ts — Tests for form-to-log-input
src/app/(staff)/communication/actions/form-to-log-input.ts — Reads the log-communication form into service input
src/app/(staff)/communication/actions/log-communication-action.ts — Server action: logs a communication for the signed-in person
src/app/(staff)/communication/actions/remove-communication-action.ts — removes a logged call, meeting or note
src/app/(staff)/communication/actions/update-communication-action.ts — saves changes to a logged call, meeting or note
src/app/(staff)/communication/actions/sync-mailbox-action.ts — Sync now action: syncMailbox for the person's workspace

## src/app/(staff)/companies
src/app/(staff)/companies/page.tsx — Companies list page with the sticky Relationships side card and the BizFile header action

## src/app/(staff)/companies/[id]
src/app/(staff)/companies/[id]/page.tsx — Client page; reads `?more=1` for the Profile and Billing extras and `?show=` for the Tasks tab; the head's Back returns where the person came from; stage and owner are menus only with companies:update.
src/app/(staff)/companies/[id]/page.test.tsx — Test that each tab, page and filter of a client is told apart for the Score strip

## src/app/(staff)/companies/[id]/_components
src/app/(staff)/companies/[id]/_components/ActivityTab.tsx — Activity tab: call log card, latest envelope and audit rows; one empty wording. The envelope's Back returns here
src/app/(staff)/companies/[id]/_components/ActivityTab.test.tsx — Tests that the latest envelope opens with the Activity tab as the way back
src/app/(staff)/companies/[id]/_components/AddOfficerButton.tsx — Button that opens the add-officer form
src/app/(staff)/companies/[id]/_components/AddOfficerForm.tsx — Form to add an officer
src/app/(staff)/companies/[id]/_components/AddShareholderButton.tsx — Button that opens the add-shareholder form
src/app/(staff)/companies/[id]/_components/AddShareholderForm.tsx — Form to add a shareholder
src/app/(staff)/companies/[id]/_components/AddressesCard.tsx — Card listing company addresses
src/app/(staff)/companies/[id]/_components/AuditRowsTable.tsx — Company audit table with its kind chips; absolute When and Through by kind.
src/app/(staff)/companies/[id]/_components/AuditRowsTable.test.tsx — Tests that the audit table draws its own kind chips
src/app/(staff)/companies/[id]/_components/AuditorCard.tsx — Card showing the company auditor
src/app/(staff)/companies/[id]/_components/ChargesCard.tsx — Card listing registered charges
src/app/(staff)/companies/[id]/_components/CompanyHead.test.tsx — Tests the head: title with the UEN, crumb, the five facts, Not yet incorporated pill, and that stage and owner are plain text without the right to update
src/app/(staff)/companies/[id]/_components/CompanyHead.tsx — Client head: crumb, avatar, title "Name (UEN: …)", Edit, New task and a "…" menu, then the row of five facts (stage, ACRA entity status, owner, risk, SharePoint folder), then the tabs; a "Not yet incorporated" pill when the incorporation date is in the future.
src/app/(staff)/companies/[id]/_components/CompanyFact.tsx — One labelled fact in the client head (label above value, optional hover text)
src/app/(staff)/companies/[id]/_components/CompanyFacts.test.tsx — Tests a fact's label, value and hover text, and the group of facts
src/app/(staff)/companies/[id]/_components/CompanyFacts.tsx — The group of facts under the client head's title
src/app/(staff)/companies/[id]/_components/CompanyHeadMenuItems.test.tsx — Tests the "…" menu items: Sentroweb check says it comes after launch
src/app/(staff)/companies/[id]/_components/CompanyHeadMenuItems.tsx — The items of the "…" menu: Hand to Score and the way to the Sentroweb check
src/app/(staff)/companies/[id]/_components/CompanyMoreMenu.test.tsx — Tests the "…" button is closed and hides its items
src/app/(staff)/companies/[id]/_components/CompanyMoreMenu.tsx — The client head's "…" menu button around its items
src/app/(staff)/companies/[id]/_components/OwnerFact.test.tsx — Tests the owner fact: name or Unassigned, plain text without the right to change, menu with it
src/app/(staff)/companies/[id]/_components/OwnerFact.tsx — Relationship owner fact; a menu that saves the owner at once (toast) for a person who may change it
src/app/(staff)/companies/[id]/_components/RiskFact.test.tsx — Tests the risk fact wording and its link to the Screening tab
src/app/(staff)/companies/[id]/_components/RiskFact.tsx — Risk assessment fact: the rating with a chevron link to the Screening tab
src/app/(staff)/companies/[id]/_components/SharePointFact.test.tsx — Tests the folder fact: opens only an https address while SharePoint is on; Not linked goes to Documents
src/app/(staff)/companies/[id]/_components/SharePointFact.tsx — SharePoint folder fact: folder name (opens the folder in a new tab when allowed) or Not linked, chevron to Documents
src/app/(staff)/companies/[id]/_components/StageFact.test.tsx — Tests the stage fact: menu with the right to change, plain text without, never a form
src/app/(staff)/companies/[id]/_components/StageFact.tsx — Client stage fact: a menu of the stages; a pick opens the confirmation that names both stages
src/app/(staff)/companies/[id]/_components/acra-entity-status-text.test.ts — Tests the ACRA entity status wording and fallbacks
src/app/(staff)/companies/[id]/_components/acra-entity-status-text.ts — Text of the ACRA entity status fact: ACRA's status, else the company's from its BizFile, else Not available; with the source tooltip
src/app/(staff)/companies/[id]/_components/acra-first-date-text.test.ts — Tests and property tests for acraFirstDateText
src/app/(staff)/companies/[id]/_components/acra-first-date-text.ts — ACRA's compliance date as the source of truth: ACRA's date, "NIL" when it has none, or our text when there is no ACRA record
src/app/(staff)/companies/[id]/_components/use-stage-change.test.ts — Tests the stage hook's first render: labels, no pending change
src/app/(staff)/companies/[id]/_components/use-stage-change.ts — Stage change behind the stage fact: pick, confirm (with the stage it expects), toast with Undo
src/app/(staff)/companies/[id]/_components/TasksList.test.tsx — Tests the tasks table: empty wordings, Overdue, Unassigned, Ad hoc task, pipeline kept on done tasks
src/app/(staff)/companies/[id]/_components/TasksList.tsx — The company's tasks as a table (cards on a phone), each row opening its task
src/app/(staff)/companies/[id]/_components/TasksShowChips.test.tsx — Tests the Open, Done, All chips and which is pressed
src/app/(staff)/companies/[id]/_components/TasksShowChips.tsx — Open, Done, All chips of the Tasks tab; replace ?show= in the address
src/app/(staff)/companies/[id]/_components/TasksTab.test.tsx — Tests the Tasks tab: rows, no read right, New task only with create right, which tasks each filter asks for, paging
src/app/(staff)/companies/[id]/_components/TasksTab.tsx — Tasks tab of the client page: the company's tasks, filter, New task, 50 a page
src/app/(staff)/companies/[id]/_components/load-company-tasks.test.ts — Tests Open, Done (latest first) and All (open before completed even past 50 rows), and the no-read-right case
src/app/(staff)/companies/[id]/_components/load-company-tasks.ts — Loads one page of 50 of the Tasks tab's tasks: open; done latest first; all as open, then completed, then cancelled
src/app/(staff)/companies/[id]/_components/load-head-controls.test.ts — Tests that without companies:update there are no menus and no members are loaded
src/app/(staff)/companies/[id]/_components/load-head-controls.ts — Whether the person may change stage and owner, and the owner options (loaded only then)
src/app/(staff)/companies/[id]/_components/owner-toast-text.test.ts — Tests the owner toast: new owner, cleared, nothing when unchanged, no (you)
src/app/(staff)/companies/[id]/_components/owner-toast-text.ts — The toast after the owner menu (nothing when the owner is unchanged)
src/app/(staff)/companies/[id]/_components/stage-move-form.test.ts — Tests the stage form carries the expected stage, also for Undo
src/app/(staff)/companies/[id]/_components/stage-move-form.ts — The form the stage action reads (company, new stage, the stage the person expects)
src/app/(staff)/companies/[id]/_components/stage-undo-text.test.ts — Tests the toast after Undo
src/app/(staff)/companies/[id]/_components/stage-undo-text.ts — The toast after a stage Undo
src/app/(staff)/companies/[id]/_components/task-show-href.test.ts — Tests the Tasks tab address for each filter
src/app/(staff)/companies/[id]/_components/task-show-href.ts — The Tasks tab address for a filter (?show= left out for open)
src/app/(staff)/companies/[id]/_components/TabBody.test.tsx — Tests the Tasks tab is picked for ?tab=tasks
src/app/(staff)/companies/[id]/_components/task-show.test.ts — Tests reading ?show= on the Tasks tab
src/app/(staff)/companies/[id]/_components/task-show.ts — Reads ?show= (open, done, all) on the Tasks tab; anything else is open
src/app/(staff)/companies/[id]/_components/CompanyTabs.tsx — the mockup's .tabs row of links for the client page; it wraps on a narrow screen
src/app/(staff)/companies/[id]/_components/ComplianceCard.tsx — Card with registrations and compliance dates; ACRA's filing dates or NIL, and ACRA's data date
src/app/(staff)/companies/[id]/_components/ComplianceCard.test.tsx — Tests ACRA's dates, NIL and the Last AGM row on the compliance card
src/app/(staff)/companies/[id]/_components/load-task-window.ts — Reads a window of a company's tasks that starts part-way down a page
src/app/(staff)/companies/[id]/_components/ContactsTab.tsx — Contacts tab: one row per person (the row opens the contact) with Role, mailto and tel links, and an Unlink on each row.
src/app/(staff)/companies/[id]/_components/ContactsTab.test.tsx — Tests that a contact row opens the contact
src/app/(staff)/companies/[id]/_components/DocumentsTab.tsx — Documents tab, newest first; subtitle reads "N documents · vault and generated" ("N+" when a list was cut), the drop hint says "this company's vault"; passes the folder, whether SharePoint is set up and whether the person may edit the company to the folder card.
src/app/(staff)/companies/[id]/_components/DocumentsTab.test.tsx — Test: the SharePoint folder counts (Corporate secretarial counts only its category, Generated its own, the first row is Treasury)
src/app/(staff)/companies/[id]/_components/EndOfficerButton.tsx — Button that opens the end-officer form
src/app/(staff)/companies/[id]/_components/EndOfficerForm.tsx — Form to end an officer appointment
src/app/(staff)/companies/[id]/_components/FieldErrorText.tsx — Inline text for a field error
src/app/(staff)/companies/[id]/_components/FormMessage.tsx — Success or error line under a form
src/app/(staff)/companies/[id]/_components/FormerNamesCard.tsx — Card listing former company names
src/app/(staff)/companies/[id]/_components/IdentityCard.test.tsx — Tests the Not yet incorporated pill beside the status
src/app/(staff)/companies/[id]/_components/IdentityCard.tsx — Card with UEN, entity type and status (with a "Not yet incorporated" pill for a future incorporation date)
src/app/(staff)/companies/[id]/_components/KindFilterChips.tsx — Filter chips for the audit history kinds
src/app/(staff)/companies/[id]/_components/LinkContactButton.tsx — Contacts card: the Link contact button (dialog).
src/app/(staff)/companies/[id]/_components/LinkContactForm.tsx — Form to search and link a contact to the company
src/app/(staff)/companies/[id]/_components/PersonNameLink.tsx — The name of an officer or shareholder, which opens their contact where there is one to open
src/app/(staff)/companies/[id]/_components/PersonNameLink.test.tsx — Tests that names lead to the contact in both cards, and stay plain text without one
src/app/(staff)/companies/[id]/_components/OfficersCard.tsx — Card listing officers
src/app/(staff)/companies/[id]/_components/OverviewStats.tsx — Overview figures; the first tile is the next filing, or the overdue one in red, with the short filing label and period. Open tasks opens the Tasks tab; Open envelopes counts those out for signing, with the completed count under it.
src/app/(staff)/companies/[id]/_components/OverviewStats.test.tsx — Tests the overdue filing tile, the Open envelope label and counts, the Tasks tab link and the open billing total
src/app/(staff)/companies/[id]/_components/OverviewTab.tsx — Overview tab: the figures, then the card grid (profile, share capital, people, tasks, compliance, services, billing, documents, activity)
src/app/(staff)/companies/[id]/_components/OverviewTab.test.tsx — Tests the card order, the wide-card classes and that a card without permission leaves the grid whole
src/app/(staff)/companies/[id]/_components/ProfileTab.tsx — Profile tab; the register cards show only with `?more=1`.
src/app/(staff)/companies/[id]/_components/RemoveShareholderButton.tsx — Button that opens the remove-shareholder form
src/app/(staff)/companies/[id]/_components/RemoveShareholderForm.tsx — Form to remove a shareholder
src/app/(staff)/companies/[id]/_components/ScreeningTab.test.tsx — Tests for ScreeningTab
src/app/(staff)/companies/[id]/_components/ScreeningTab.tsx — Screening tab: the company, its officers and its shareholders with their own results and reports, Run check, and the risk rating
src/app/(staff)/companies/[id]/_components/SetRiskForm.tsx — Risk rating form hosted in the screening card More menu.
src/app/(staff)/companies/[id]/_components/ShareCapitalCard.tsx — Card showing share capital
src/app/(staff)/companies/[id]/_components/ShareCapitalCard.test.tsx — Tests the share capital card shows Edit only to a person who may update the company
src/app/(staff)/companies/[id]/_components/ShareCapitalEditButton.tsx — The share capital card's Edit action: opens the paid-up capital dialog
src/app/(staff)/companies/[id]/_components/ShareCapitalEditForm.tsx — The dialog form: paid-up capital in dollars and issued shares, both or neither
src/app/(staff)/companies/[id]/_components/DirectorFeesCard.tsx — Directors' fees card on the Profile tab: one total per financial year, with Add, Edit and Remove
src/app/(staff)/companies/[id]/_components/DirectorFeesCard.test.tsx — Test: totals show to readers, actions only with companies:update
src/app/(staff)/companies/[id]/_components/DirectorFeesButton.tsx — Add fees or Edit: opens the dialog for one year's total
src/app/(staff)/companies/[id]/_components/DirectorFeesForm.tsx — The dialog form: year end, total and currency
src/app/(staff)/companies/[id]/_components/RemoveDirectorFeesButton.tsx — Remove on a year's row; opens a confirmation
src/app/(staff)/companies/[id]/_components/RemoveDirectorFeesForm.tsx — Confirms removing one year's directors' fees
src/app/(staff)/companies/[id]/_components/ShareholdersCard.tsx — Card listing shareholders
src/app/(staff)/companies/[id]/_components/SigningTab.tsx — Signing tab; paged; envelope rows and the New envelope button bring the person back to this tab
src/app/(staff)/companies/[id]/_components/SigningTab.test.tsx — Tests that New envelope and envelope rows carry the way back
src/app/(staff)/companies/[id]/_components/SummaryProfileCard.tsx — Overview card of the company profile: address, incorporated, First FYE and the primary and secondary activity
src/app/(staff)/companies/[id]/_components/SummaryProfileCard.test.tsx — Tests First FYE after Incorporated, the primary and secondary activity lines and that paid-up capital moved out
src/app/(staff)/companies/[id]/_components/SummaryShareCapitalCard.tsx — Overview Share capital card: paid-up capital, issued shares and share classes, with a link to the Profile tab
src/app/(staff)/companies/[id]/_components/SummaryShareCapitalCard.test.tsx — Tests the share capital figures, the more-classes line and the empty state
src/app/(staff)/companies/[id]/_components/first-fye-text.ts — First financial year end as a date: the stored first period's end, else derived from the year end, else Not recorded
src/app/(staff)/companies/[id]/_components/first-fye-text.test.ts — Tests the stored, derived and not-recorded first year end
src/app/(staff)/companies/[id]/_components/load-stored-financial-periods.ts — Reads a company's stored financial periods (start and end) for the overview
src/app/(staff)/companies/[id]/_components/open-billing-summary.ts — Open billing count and total in cents, shared by the overview tile and the Billing card
src/app/(staff)/companies/[id]/_components/open-billing-summary.test.ts — Tests that only open items count
src/app/(staff)/companies/[id]/_components/overview-document-rows.ts — Merges generated documents and vault files into newest-first rows for the overview Documents card
src/app/(staff)/companies/[id]/_components/overview-document-rows.test.ts — Tests the order, the cut, the links and empty sources
src/app/(staff)/companies/[id]/_components/share-capital-summary.ts — Issued shares and one line per share class and currency, treasury shares left out, counts added as BigInt
src/app/(staff)/companies/[id]/_components/share-capital-summary.test.ts — Tests the sums, the classes, treasury shares and large counts
src/app/(staff)/companies/[id]/_components/TabBody.tsx — Picks the tab body; passes showMore, the company name and the Tasks tab's ?show=.
src/app/(staff)/companies/[id]/_components/UnlinkContactButton.tsx — "Unlink <name> (<role>)" item of the contacts More menu.
src/app/(staff)/companies/[id]/_components/audit-kind-filter.test.ts — Tests for audit-kind-filter
src/app/(staff)/companies/[id]/_components/audit-kind-filter.ts — Reads the audit kind filter from the URL
src/app/(staff)/companies/[id]/_components/audit-kind-options.ts — Options for the audit kind filter
src/app/(staff)/companies/[id]/_components/audit-row-input.ts — Type of one audit row read for display
src/app/(staff)/companies/[id]/_components/company-tabs.test.ts — Tests for company-tabs
src/app/(staff)/companies/[id]/_components/company-tabs.ts — The client page tabs (Tasks after Company profile) and tab name check
src/app/(staff)/companies/[id]/_components/company-verification-text.test.ts — Tests for the ACRA and BizFile verification text
src/app/(staff)/companies/[id]/_components/company-verification-text.ts — Tooltip and profile subtitle saying whether ACRA or BizFile backs the company (ACRA's own status, dates), or Not verified or Not checked; the tooltip says Oakportal holds no ACRA data yet while that copy is empty
src/app/(staff)/companies/[id]/_components/company-view.ts — Type of the company record the client page renders
src/app/(staff)/companies/[id]/_components/form-error-text.ts — Message text from a form result
src/app/(staff)/companies/[id]/_components/form-errors.ts — Field errors from a form result
src/app/(staff)/companies/[id]/_components/load-company.ts — Loads context and company for the client page; 404 for unknown ids
src/app/(staff)/companies/[id]/_components/option-lists.ts — Option lists for the client page forms
src/app/(staff)/companies/[id]/_components/pick-registered-address.ts — Picks the current registered address
src/app/(staff)/companies/[id]/_components/shares-text.ts — Share count as text
src/app/(staff)/companies/[id]/_components/stage-change-notes.ts — What each stage means, for the stage change confirmation
src/app/(staff)/companies/[id]/_components/stage-steps.ts — Lifecycle stages in order
src/app/(staff)/companies/[id]/_components/to-audit-row-view.test.ts — Tests for to-audit-row-view
src/app/(staff)/companies/[id]/_components/to-audit-row-view.ts — Audit row view; optional absolute time and kind.
src/app/(staff)/companies/[id]/_components/to-options.ts — Turns enum values into select options
src/app/(staff)/companies/[id]/_components/with-blank-option.ts — Adds a blank option to a select list
src/app/(staff)/companies/[id]/_components/CompanyNewTask.tsx — Company header "New task": opens the Create task dialog in place with this company filled in

## src/app/(staff)/companies/[id]/_components/documents
src/app/(staff)/companies/[id]/_components/documents/CopyLinkButton.tsx — copies a request link
src/app/(staff)/companies/[id]/_components/documents/DocumentDropZone.tsx — Documents drop strip; hint names the company vault.
src/app/(staff)/companies/[id]/_components/documents/to-generated-rows.ts — generated documents as rows of the Documents table (category Generated)
src/app/(staff)/companies/[id]/_components/cadence-label.ts — the Services tab cadence word (Annually)
src/app/(staff)/companies/[id]/_components/documents/RequestBlock.tsx — one request and its actions
src/app/(staff)/companies/[id]/_components/documents/RequestDocumentsButton.tsx — opens the request drawer
src/app/(staff)/companies/[id]/_components/documents/RequestDocumentsForm.tsx — request form
src/app/(staff)/companies/[id]/_components/documents/RequestItemRow.tsx — one checklist line
src/app/(staff)/companies/[id]/_components/documents/RequestsCard.tsx — Component: requests card
src/app/(staff)/companies/[id]/_components/documents/SharePointFolderCard.tsx — SharePoint folder side card: linked folder's path from the clients folder, as a link with checked time and Check again, Change, Unlink and a file count per category (Treasury, Corporate secretarial, Generated unless the person may not see generated documents, Signed documents); with no folder, no counts, a sentence saying where files go and "Link a folder" (off, with the reason, when SharePoint is off or the person may not edit)
src/app/(staff)/companies/[id]/_components/documents/VaultDocumentsTable.tsx — vault table with category chips, 50 a page
src/app/(staff)/companies/[id]/_components/documents/VaultDocumentsTable.test.tsx — Tests that the vault table shows 50 documents a page
src/app/(staff)/companies/[id]/_components/documents/category-label.test.ts — tests for category label
src/app/(staff)/companies/[id]/_components/documents/category-label.ts — enum to label
src/app/(staff)/companies/[id]/_components/documents/is-category-cut.test.ts — Test that each category chip follows the cut of its own kind of document
src/app/(staff)/companies/[id]/_components/documents/is-category-cut.ts — Whether rows are missing from what a category chip shows
src/app/(staff)/companies/[id]/_components/documents/load-company-generated.ts — lists a company's generated documents by company name
src/app/(staff)/companies/[id]/_components/documents/request-item-options.ts — checklist options and default message
src/app/(staff)/companies/[id]/_components/documents/to-vault-rows.ts — vault rows for the table, status in the vault's words (Approved, Split) with its pill tone
src/app/(staff)/companies/[id]/_components/documents/to-vault-rows.test.ts — Tests that vault rows use the vault's status words
src/app/(staff)/companies/[id]/_components/documents/RequestDocumentsForm.test.tsx — Checks Request documents with no contact links to adding one and says why Send is off
src/app/(staff)/companies/[id]/_components/documents/due-date-example.test.ts — Checks the Due box example is two weeks after today
src/app/(staff)/companies/[id]/_components/documents/due-date-example.ts — The example date shown in the Request documents Due box: a real future day, two weeks ahead

## src/app/(staff)/companies/[id]/actions
src/app/(staff)/companies/[id]/actions/add-officer-action.ts — Server action: adds an officer
src/app/(staff)/companies/[id]/actions/add-shareholder-action.ts — Server action: adds a shareholder
src/app/(staff)/companies/[id]/actions/assign-company-owner-action.ts — Server action: sets the owner to a workspace member or clears it
src/app/(staff)/companies/[id]/actions/cancel-document-request-action.ts — cancel a request
src/app/(staff)/companies/[id]/actions/contact-hit.ts — Type of a contact search hit
src/app/(staff)/companies/[id]/actions/copy-request-link-action.ts — returns a request link
src/app/(staff)/companies/[id]/actions/create-agreement-action.ts — Create agreement server action for the agreements screen.
src/app/(staff)/companies/[id]/actions/create-document-request-action.ts — create and send a request
src/app/(staff)/companies/[id]/actions/create-fee-line-action.ts — server action: add a fee line via createFeeLine.
src/app/(staff)/companies/[id]/actions/end-officer-action.ts — Server action: ends an officer appointment
src/app/(staff)/companies/[id]/actions/remove-officer-end-action.ts — Remove end date action for an officer
src/app/(staff)/companies/[id]/actions/update-share-capital-action.ts — Server action: saves paid-up capital and issued shares through updateCompany (only paidUpCapital is sent)
src/app/(staff)/companies/[id]/actions/save-director-fees-action.ts — Server action: adds or changes one year's directors' fees
src/app/(staff)/companies/[id]/actions/remove-director-fees-action.ts — Server action: removes one year's directors' fees
src/app/(staff)/companies/[id]/actions/form-flag.test.ts — Tests for form-flag
src/app/(staff)/companies/[id]/actions/form-flag.ts — Reads a checkbox from form data as true or false
src/app/(staff)/companies/[id]/actions/link-contact-action.ts — Server action: links a contact to the company
src/app/(staff)/companies/[id]/actions/mark-item-received-action.ts — mark an item received
src/app/(staff)/companies/[id]/actions/remove-fee-line-action.ts — server action: remove a fee line via removeFeeLine.
src/app/(staff)/companies/[id]/actions/remove-shareholder-action.ts — Server action: removes a shareholder
src/app/(staff)/companies/[id]/actions/revalidate-company.ts — Refreshes the client page after a change
src/app/(staff)/companies/[id]/actions/send-document-request-action.ts — send a draft
src/app/(staff)/companies/[id]/actions/decide-company-screening-action.ts — Server action: decides on the possible match of a company
src/app/(staff)/companies/[id]/actions/set-company-risk-action.ts — Server action: sets the risk rating
src/app/(staff)/companies/[id]/actions/set-company-stage-action.ts — Server action: moves the company to another stage
src/app/(staff)/companies/[id]/actions/unlink-contact-action.ts — Server action: unlinks a contact
src/app/(staff)/companies/[id]/actions/update-fee-line-action.ts — server action: change a fee line via updateFeeLine.
src/app/(staff)/companies/[id]/actions/upload-vault-file-action.ts — one file into the vault
src/app/(staff)/companies/[id]/actions/confirm-financial-period-action.ts — Server action for confirming a period
src/app/(staff)/companies/[id]/actions/remove-financial-period-action.ts — Server action for removing a period
src/app/(staff)/companies/[id]/actions/set-billing-disposition-action.ts — Server action for Billing not required and Review again
src/app/(staff)/companies/[id]/actions/resend-failed-recipients-action.ts — Server action for that resend

## src/app/(staff)/companies/[id]/audit
src/app/(staff)/companies/[id]/audit/page.back.test.tsx — tests Back on the company audit history
src/app/(staff)/companies/[id]/audit/page.pages.test.tsx — tests the company audit history's pages
src/app/(staff)/companies/[id]/audit/page.tsx — Company audit page; crumb uses the short company name.

## src/app/(staff)/companies/[id]/edit
src/app/(staff)/companies/[id]/edit/page.tsx — Edit company page: three cards (Identity, Compliance, Addresses); no owner or capital

## src/app/(staff)/companies/_components
src/app/(staff)/companies/_components/ChargeRow.tsx — One charge row of the add-company form
src/app/(staff)/companies/_components/CompanyBulkArchive.tsx — archive button with a confirm dialog
src/app/(staff)/companies/_components/CompanyBulkBar.tsx — bar shown when companies are ticked
src/app/(staff)/companies/_components/CompanyBulkOwnerForm.tsx — bulk owner picker and apply button
src/app/(staff)/companies/_components/CompanyBulkStageForm.tsx — bulk stage picker and apply button
src/app/(staff)/companies/_components/CompanyForm.tsx — Add-company form; officers, shareholders, charges and issued shares open from a More menu.
src/app/(staff)/companies/_components/address-started.test.ts — Checks the address stars switch on and off with the boxes
src/app/(staff)/companies/_components/address-started.ts — Whether any address box has text, so postal code and street name are needed
src/app/(staff)/companies/_components/CompanyFormAddressCard.tsx — Form card for the registered address; its postal code and street name get a star once any address box has text
src/app/(staff)/companies/_components/CompanyFormCapitalFields.tsx — Paid-up capital and issued shares fields; shares can travel as a hidden field.
src/app/(staff)/companies/_components/CompanyFormComplianceCard.tsx — Compliance and capital card; always holds Cancel/Create; passes showShares.
src/app/(staff)/companies/_components/CompanyFormIdentityCard.tsx — Add page card for identity fields
src/app/(staff)/companies/_components/CompanyFormParties.tsx — Optional officer, shareholder and charge sections of the add-company form
src/app/(staff)/companies/_components/CompanyMoreMenu.tsx — Views popover for the Companies and Contacts lists (my companies, saved views, bulk select, type filter)
src/app/(staff)/companies/_components/CompanyOwnerChip.tsx — Chip that toggles the owner = me filter
src/app/(staff)/companies/_components/CompaniesBizfileLink.test.tsx — Its test
src/app/(staff)/companies/_components/CompaniesBizfileLink.tsx — The one BizFile action in the Companies header: From BizFile (opens on New company) or Upload BizFile
src/app/(staff)/companies/_components/CompanySavedViews.tsx — per-person saved views of the list filters
src/app/(staff)/companies/_components/CompanyStageChips.tsx — Stage filter chips with counts
src/app/(staff)/companies/_components/CompanyTable.tsx — Companies list; Company column shows the full legal name.
src/app/(staff)/companies/_components/CompanyTable.test.tsx — Tests that the Companies list gives the legal name room and lets it wrap
src/app/(staff)/companies/_components/FieldError.tsx — Error message under a form field
src/app/(staff)/companies/_components/OfficerRow.tsx — One officer row of the add-company form
src/app/(staff)/companies/_components/RelationshipsCard.tsx — Side card: people and addresses shared across clients
src/app/(staff)/companies/_components/RepeatableRows.tsx — Card of rows the person adds and removes on the add-company form
src/app/(staff)/companies/_components/ScreeningKycCard.tsx — Screening and KYC side card; says when no screening has run yet
src/app/(staff)/companies/_components/ShareholderRow.tsx — One shareholder row of the add-company form
src/app/(staff)/companies/_components/CompanyFormFyeField.tsx — Year-end select (edit page and add page) with the required radios when it changes, a reason box when it is cleared, and a hint on a new company while it is blank
src/app/(staff)/companies/_components/CompanyStatusField.tsx — Status select with a confirm line saying what will stop or resume
src/app/(staff)/companies/_components/RelationshipsSection.tsx — Collapsible section with a count, open from the start when it has 3 items or fewer
src/app/(staff)/companies/_components/SharedAddressItem.tsx — Collapsible address row with linked company bullets
src/app/(staff)/companies/_components/SharedPersonItem.tsx — Collapsible person row with bullets grouped by relationship and an Open contact link
src/app/(staff)/companies/_components/CompanyFormCapitalFields.test.tsx — Checks paid-up capital and issued shares each show their star once the other is filled in
src/app/(staff)/companies/_components/ScreeningKycCard.test.tsx — Tests None against No screening has run yet

## src/app/(staff)/companies/_lib
src/app/(staff)/companies/_lib/blank-to-null.ts — Turns blank text into null
src/app/(staff)/companies/_lib/build-companies-href.test.ts — Tests for build-companies-href
src/app/(staff)/companies/_lib/build-companies-href.ts — Builds the companies list URL from filters
src/app/(staff)/companies/_lib/build-owner-options.test.ts — Tests for build-owner-options
src/app/(staff)/companies/_lib/build-owner-options.ts — Owner choices: Unassigned plus every workspace member
src/app/(staff)/companies/_lib/bulk-done-text.test.ts — tests for the toast text
src/app/(staff)/companies/_lib/bulk-done-text.ts — toast text after a bulk change
src/app/(staff)/companies/_lib/compact-party-values.ts — Closes up skipped party rows so form values and error keys line up after an error
src/app/(staff)/companies/_lib/company-action-state.ts — Form action state type and its initial value
src/app/(staff)/companies/_lib/company-column-widths.ts — Column widths of the Companies list
src/app/(staff)/companies/_lib/company-filter-labels.test.ts — Tests for companyFilterLabels
src/app/(staff)/companies/_lib/company-filter-labels.ts — The stage and owner filters that are on, in plain words, for the empty list
src/app/(staff)/companies/_lib/company-form-card-props.ts — Props type for company form cards
src/app/(staff)/companies/_lib/company-form-defaults.ts — Blank address and capital defaults for the add page
src/app/(staff)/companies/_lib/company-form-input.ts — Types of the company form input (add page) and the edit page input (no owner or capital keys)
src/app/(staff)/companies/_lib/company-options.ts — Select options for entity type, status and year end
src/app/(staff)/companies/_lib/company-saved-view-schema.ts — zod schema for a saved companies view
src/app/(staff)/companies/_lib/company-saved-views-key.ts — browser storage key per workspace and person
src/app/(staff)/companies/_lib/company-saved-views.test.ts — tests for saved views
src/app/(staff)/companies/_lib/company-types.ts — Company page types: stage, risk, list filters, add form defaults, edit page defaults
src/app/(staff)/companies/_lib/dollars-to-cents.test.ts — Tests for dollars-to-cents
src/app/(staff)/companies/_lib/dollars-to-cents.ts — Turns a typed dollar amount into a digit string of cents
src/app/(staff)/_shared/CompanyPicker.select.test.tsx — Tests the picker selects the shown name on focus when asked to, and only then
src/app/(staff)/_shared/RefreshWhileRunning.tsx — Reloads the page data every few seconds while something runs in the background
src/app/(staff)/_shared/screening/DecideScreeningButton.tsx — "Decide" on a possible match of a contact or a company: ruled out or confirmed, with the reason
src/app/(staff)/_shared/screening/OpenMatch.tsx — Under an open possible match: what was found, Open Sentroweb and Decide
src/app/(staff)/_shared/screening/RunCheckButton.tsx — "Run check": whom to search, with what each search uses and the credits
src/app/(staff)/_shared/screening/ScreeningDialogForm.tsx — A button of the Screening card with its form in a dialog
src/app/(staff)/_shared/screening/ScreeningRow.tsx — One name on the Screening tab with its report and status, or how far its check is
src/app/(staff)/_shared/screening/actions/start-screening-run-action.ts — Server action: queues a check, which runs after the reply
src/app/(staff)/_shared/screening/match-about.ts — A hit in one line of plain words
src/app/(staff)/_shared/screening/match-about.test.ts — Tests for it
src/app/(staff)/_shared/screening/standing-text.ts — The pill and line of a name; a failed search reads "No result"
src/app/(staff)/_shared/screening/standing-text.test.ts — Tests that it never reads clear and never hides a match
src/app/(staff)/_shared/echo-form-values.test.ts — Tests for echo-form-values
src/app/(staff)/_shared/echo-form-values.ts — Copies submitted text fields so a form can redisplay them
src/app/(staff)/_shared/breakable-email.tsx — An email address that wraps only after @ or before a dot, never inside a word
src/app/(staff)/_shared/breakable-email.test.tsx — Tests for breakableEmail
src/app/(staff)/_shared/editors-warn-before-leaving.test.tsx — tests that the five editors warn about unsaved work
src/app/(staff)/companies/_lib/first-field-error.test.ts — Tests for first-field-error
src/app/(staff)/companies/_lib/first-field-error.ts — First error message among given fields
src/app/(staff)/companies/_lib/fye-option-value.test.ts — Tests for fye-option-value
src/app/(staff)/companies/_lib/fye-option-value.ts — Builds the "month-day" select value for a year end
src/app/(staff)/companies/_lib/load-if-permitted.ts — Runs a loader, or returns null when the person lacks permission
src/app/(staff)/companies/_lib/parse-fye-option-value.test.ts — Tests for parse-fye-option-value
src/app/(staff)/companies/_lib/parse-fye-option-value.ts — Parses the "month-day" select value
src/app/(staff)/companies/_lib/parse-stage-param.test.ts — Tests for parse-stage-param
src/app/(staff)/companies/_lib/parse-stage-param.ts — Reads a company stage from the lower-case URL value
src/app/(staff)/companies/_lib/party-fields.ts — Field names and limits of the repeatable party rows
src/app/(staff)/companies/_lib/party-options.ts — Select options for officer roles, ID types and shareholder types
src/app/(staff)/companies/_lib/party-row-count.ts — Counts the rows to show again from echoed form values
src/app/(staff)/companies/_lib/party-row-props.ts — Props shared by the party row components
src/app/(staff)/companies/_lib/read-bulk-company-ids.test.ts — tests for reading ticked ids
src/app/(staff)/companies/_lib/read-bulk-company-ids.ts — reads ticked company ids from a form
src/app/(staff)/companies/_lib/read-capital-input.ts — Reads the paid-up capital fields of the company form
src/app/(staff)/companies/_lib/read-company-form-extras.ts — Reads the registered address and paid-up capital fields of the company form
src/app/(staff)/companies/_lib/read-company-form-input.test.ts — Tests for read-company-form-input
src/app/(staff)/companies/_lib/read-company-form-input.ts — Turns the company form data into service input (blank optional fields become null)
src/app/(staff)/companies/_lib/read-company-list-filters.test.ts — Tests for read-company-list-filters
src/app/(staff)/companies/_lib/read-company-list-filters.ts — Reads the company list filters (q, stage, owner=me) from the URL
src/app/(staff)/companies/_lib/read-company-party-input.ts — Turns the party rows of the form into service input
src/app/(staff)/companies/_lib/read-company-saved-views.ts — reads saved views from storage, dropping bad entries
src/app/(staff)/companies/_lib/read-fye-clear-reason.test.ts — Tests for reading the year-end clear reason
src/app/(staff)/companies/_lib/read-fye-clear-reason.ts — Reads the reason typed for clearing the year end
src/app/(staff)/companies/_lib/read-party-rows.ts — Reads the filled-in rows of one repeatable section from the form
src/app/(staff)/companies/_lib/to-company-action-state.test.ts — Tests for to-company-action-state
src/app/(staff)/companies/_lib/to-company-action-state.ts — Maps a thrown error to a company form state
src/app/(staff)/companies/_lib/to-company-row-view.test.ts — tests for the row view
src/app/(staff)/companies/_lib/to-company-row-view.ts — adds the select placeholder and formatted paid-up capital to a row
src/app/(staff)/companies/_lib/to-date-input-value.test.ts — Tests for to-date-input-value
src/app/(staff)/companies/_lib/to-date-input-value.ts — Formats a date as YYYY-MM-DD in Singapore time for date inputs
src/app/(staff)/companies/_lib/write-company-saved-views.ts — writes saved views to storage

## src/app/(staff)/companies/actions
src/app/(staff)/companies/actions/bulk-archive-action.ts — form action for bulk archive
src/app/(staff)/companies/actions/bulk-assign-owner-action.ts — form action for the bulk owner change
src/app/(staff)/companies/actions/bulk-set-stage-action.ts — form action for the bulk stage change
src/app/(staff)/companies/actions/create-company-action.ts — Server action: creates a company and opens it
src/app/(staff)/companies/actions/update-company-action.ts — Server action: saves profile, registered address and a changed first year end; never touches owner or capital

## src/app/(staff)/companies/bizfile
src/app/(staff)/companies/bizfile/page.tsx — BizFile page; for the top-bar company, or the Company select in Extraction settings when none is set; ?for=new opens on New company for people who may create companies
src/app/(staff)/companies/bizfile/page.test.tsx — Tests that the screen starts fresh when the top-bar company changes

## src/app/(staff)/companies/bizfile/_components
src/app/(staff)/companies/bizfile/_components/BizfileUploadForm.tsx — BizFile drop zone; picking a file uploads and reads it. Shows the existing-company notice, the already-waiting link and the failed and not-set-up results
src/app/(staff)/companies/bizfile/_components/BizfileUploadForm.test.tsx — Tests for the exists and waiting results

## src/app/(staff)/companies/bizfile/_lib
src/app/(staff)/companies/bizfile/_lib/bizfile-upload-state.ts — What the BizFile upload form gets back from its server action
src/app/(staff)/companies/bizfile/_lib/text-form-field.ts — A trimmed text value from a submitted form, or "" when the field is missing or not text

## src/app/(staff)/companies/bizfile/actions
src/app/(staff)/companies/bizfile/actions/upload-bizfile-action.ts — Stores the BizFile in the vault (filed under the company, or under none when read as a new company), reads it, and opens the intake item
src/app/(staff)/companies/bizfile/actions/upload-bizfile-action.test.ts — Tests for the new-company branch of the upload action
src/app/(staff)/companies/bizfile/actions/review-for-existing-company-action.ts — Offers a BizFile read for a new company to the existing company with the same UEN, then opens the intake item

## src/app/(staff)/companies/new
src/app/(staff)/companies/new/page.test.tsx — Tests that a new company starts with no year end and the hint about its deadlines
src/app/(staff)/companies/new/page.tsx — Add company page, with optional officers, shareholders and charges

## src/app/(staff)/contacts
src/app/(staff)/contacts/page.tsx — Contacts list page with Review duplicates button; limited to the header company, with its chip
src/app/(staff)/contacts/page.test.tsx — Tests the contacts page passes the merge permission to the pairs in its Review duplicates dialog.

## src/app/(staff)/contacts/[id]
src/app/(staff)/contacts/[id]/page.tsx — Contact detail page with details, company links and open duplicates (merge gated on contacts:delete)

## src/app/(staff)/contacts/[id]/audit
src/app/(staff)/contacts/[id]/audit/page.tsx — Contact audit page, 50 rows a page sorted across pages; absolute When.
src/app/(staff)/contacts/[id]/audit/page.test.tsx — Tests contact history paging and where the "added to Oakportal" line goes
src/app/(staff)/contacts/_lib/shows-added-row.ts — Whether the "added to Oakportal" line belongs on this history page
src/app/(staff)/contacts/_lib/shows-added-row.test.ts — Tests for showsAddedRow

## src/app/(staff)/contacts/[id]/edit
src/app/(staff)/contacts/[id]/edit/page.tsx — Edit contact page

## src/app/(staff)/contacts/_components
src/app/(staff)/contacts/_components/AddContactDetailButton.tsx — Details card: an Add detail button (dialog) plus a Remove… menu.
src/app/(staff)/contacts/_components/AddContactDetailForm.tsx — Form (inside a dialog) to add a contact detail, general or for one company
src/app/(staff)/contacts/_components/CompanyLinksCard.tsx — Contact Companies card with short company names (full name on hover); Primary and Point of contact in the subtitle.
src/app/(staff)/contacts/_components/ContactAuditTable.tsx — Audit history table for a contact
src/app/(staff)/contacts/_components/ContactAuditTable.test.tsx — Tests which columns of a contact's history sort
src/app/(staff)/contacts/_components/ContactCards.test.tsx — Tests the contact page cards' header actions and short company names.
src/app/(staff)/contacts/_components/ContactContactFields.tsx — Email and phone fields of the contact form, then the labelled ticks for what the main email and phone are used for
src/app/(staff)/contacts/_components/ContactDetailRows.test.tsx — Tests the detail rows: the Main mark, company blocks and headings
src/app/(staff)/contacts/_components/ContactDetailRows.tsx — the contact detail rows: general ones with Main marked, then a block per company
src/app/(staff)/contacts/_components/ContactDetailValue.tsx — one detail's value, linked when it is an email or phone
src/app/(staff)/contacts/_components/ContactDetailsCard.tsx — Contact details: general rows and a block per company; Add detail and the Remove… menu in the card header.
src/app/(staff)/contacts/_components/AddContactHead.tsx — The head of Add contact: "Fill from a form submission", and where the page was filled in from
src/app/(staff)/contacts/_components/AddContactHead.test.tsx — Who is offered it, what the line says, and that the ID number shows only as its mask
src/app/(staff)/contacts/_components/ContactResponsePicker.tsx — The form submissions, newest first and searchable, to fill in Add contact from
src/app/(staff)/contacts/actions/search-contact-responses-action.ts — Server action: the form submissions for that list
src/app/(staff)/contacts/_components/ContactForm.tsx — Shared create and edit contact form
src/app/(staff)/contacts/_components/ContactForm.test.tsx — Tests the contact type hint wording.
src/app/(staff)/contacts/_components/ContactIdentityFields.tsx — ID type, ID number and nationality fields of the contact form
src/app/(staff)/contacts/_components/AddScreeningButton.tsx — "Add result" on the Screening card: what a check found, when, and a note
src/app/(staff)/contacts/_components/ContactScreeningCard.test.tsx — Tests the latest and earlier results, an open match under a later clear one, and who can add
src/app/(staff)/contacts/_components/ContactScreeningCard.tsx — Screening card of a contact: every result, who checked, what Sentroweb found and what was decided; Run check
src/app/(staff)/contacts/_components/ContactKycCard.tsx — KYC/CDD forms card, with the shared empty state
src/app/(staff)/contacts/_components/ContactKycCard.test.tsx — Tests the KYC/CDD forms card, empty and with a form.
src/app/(staff)/contacts/_components/ContactTiedValue.test.tsx — Tests the company note on a Contacts list value
src/app/(staff)/contacts/_components/ContactTiedValue.tsx — an email or phone in the Contacts list, with the company when it is kept for one
src/app/(staff)/contacts/_components/ContactTypeChips.tsx — Individual/Corporate filter chips
src/app/(staff)/contacts/_components/ContactsTable.tsx — Contacts list table with Columns chooser and row Edit
src/app/(staff)/contacts/_components/DuplicateDecisionForm.tsx — Form to rule a pair out as not a duplicate
src/app/(staff)/contacts/_components/DuplicateDecisionForm.test.tsx — Tests the wording, layout and short reason hint of the duplicate decision form.
src/app/(staff)/contacts/_components/DuplicatesCard.tsx — Card listing possible duplicates; merge button only with contacts:delete
src/app/(staff)/contacts/_components/EditContactDetailButton.test.tsx — Tests the Edit button on a detail row
src/app/(staff)/contacts/_components/EditContactDetailButton.tsx — the Edit button on a detail row, with its dialog
src/app/(staff)/contacts/_components/EditContactDetailForm.test.tsx — Tests the edit detail form
src/app/(staff)/contacts/_components/EditContactDetailForm.tsx — edits one detail's value and purpose
src/app/(staff)/contacts/_components/FieldErrors.tsx — Shows field errors under an input
src/app/(staff)/contacts/_components/LinkCompanyButton.tsx — Companies card: a Link company button (dialog) plus an Unlink… menu.
src/app/(staff)/contacts/_components/LinkCompanyForm.tsx — Form (inside a dialog) to link a contact to a company
src/app/(staff)/contacts/_components/MergeCompareDialog.tsx — Merge dialog: the two records side by side and a choice of which to keep
src/app/(staff)/contacts/_components/MergeDuplicateButton.test.ts — tests that a merge forgets the archived page
src/app/(staff)/contacts/_components/MergeDuplicateButton.tsx — Button that opens the side-by-side merge comparison for a duplicate
src/app/(staff)/contacts/_components/RemoveDetailButton.tsx — "Remove <detail>" item of the details More menu.
src/app/(staff)/contacts/_components/RevealIdNumberButton.tsx — Reveal button: asks for a reason, shows the full ID number, hides it after 30 seconds
src/app/(staff)/contacts/_components/UnlinkCompanyButton.tsx — "Unlink <company> (<role>)" item of the companies More menu.
src/app/(staff)/contacts/_components/contact-filter-labels.test.ts — Tests for contactFilterLabels
src/app/(staff)/contacts/_components/contact-filter-labels.ts — The contact type filter in plain words for the empty list
src/app/(staff)/contacts/_components/contact-form-initial.ts — Initial values for the contact form
src/app/(staff)/contacts/_components/contact-list-href.test.ts — Tests for contactListHref
src/app/(staff)/contacts/_components/contact-list-href.ts — Builds contacts list links with search and type
src/app/(staff)/contacts/_components/contact-subtitle.test.ts — Tests for contactSubtitle
src/app/(staff)/contacts/_components/contact-subtitle.ts — The contacts page subtitle: the total, or how many match the search and type
src/app/(staff)/contacts/_components/id-type-select-options.test.ts — Tests for idTypeSelectOptions
src/app/(staff)/contacts/_components/id-type-select-options.ts — Select options for ID types
src/app/(staff)/contacts/_components/identification-type-options.test.ts — Tests for identificationTypeOptions
src/app/(staff)/contacts/_components/identification-type-options.ts — ID type choices for a contact type
src/app/(staff)/contacts/_components/purpose-pills.test.ts — Tests for purposePills
src/app/(staff)/contacts/_components/purpose-pills.ts — Purposes and label of a contact detail as pill texts
src/app/(staff)/contacts/_components/ReviewDuplicatesButton.tsx — Review duplicates button on the contacts page; opens the possible duplicate pairs in a dialog (the full page stays at /contacts/duplicates)

## src/app/(staff)/contacts/_data
src/app/(staff)/contacts/_data/load-company-options.ts — Loads company choices for the link-to-company form
src/app/(staff)/contacts/_data/load-contact-or-not-found.ts — Loads one contact with details and companies, or 404s

## src/app/(staff)/contacts/actions
src/app/(staff)/contacts/actions/add-contact-detail-action.ts — Server action: add a contact detail
src/app/(staff)/contacts/actions/create-contact-action.ts — Server action: create a contact with its email and phone in one transaction
src/app/(staff)/contacts/actions/add-contact-screening-action.ts — Server action: adds a screening result to a contact
src/app/(staff)/contacts/actions/decide-contact-screening-action.ts — Server action: decides on a possible match
src/app/(staff)/contacts/actions/link-contact-action.ts — Server action: link a contact to a company
src/app/(staff)/contacts/actions/load-merge-comparison-action.ts — Server action: loads the records of a possible merge for the comparison
src/app/(staff)/contacts/actions/merge-contacts-action.ts — Server action: merge duplicate contacts
src/app/(staff)/contacts/actions/read-contact-form.test.ts — Tests for readContactForm
src/app/(staff)/contacts/actions/read-contact-form.ts — Reads the shared contact form fields
src/app/(staff)/contacts/actions/record-duplicate-decision-action.ts — Server action: record a duplicate decision
src/app/(staff)/contacts/actions/remove-contact-detail-action.ts — Server action: remove a contact detail
src/app/(staff)/contacts/actions/reveal-id-number-action.ts — Server action: reveal a full ID number (needs a reason)
src/app/(staff)/contacts/actions/to-create-input.test.ts — Tests for toCreateInput
src/app/(staff)/contacts/actions/to-create-input.ts — Turns the create form into createContact input
src/app/(staff)/contacts/actions/to-detail-inputs.test.ts — Tests for toDetailInputs
src/app/(staff)/contacts/actions/to-detail-inputs.ts — Turns the form email and phone into details for createContact
src/app/(staff)/contacts/actions/to-update-input.test.ts — Tests for toUpdateInput
src/app/(staff)/contacts/actions/to-update-input.ts — Turns the edit form into updateContact input
src/app/(staff)/contacts/actions/unlink-contact-action.ts — Server action: unlink a contact from a company
src/app/(staff)/contacts/actions/update-contact-action.ts — Server action: update a contact

## src/app/(staff)/contacts/duplicates
src/app/(staff)/contacts/duplicates/page.tsx — Review duplicates page, 50 pairs a page, with a Contacts breadcrumb
src/app/(staff)/contacts/duplicates/page.test.tsx — Tests the Review duplicates breadcrumb and that the merge permission reaches each pair.

## src/app/(staff)/contacts/duplicates/_components
src/app/(staff)/contacts/duplicates/_components/DuplicatePairRow.tsx — One possible duplicate pair with Not a duplicate, and Merge only when the person may merge
src/app/(staff)/contacts/duplicates/_components/DuplicatePairRow.test.tsx — Tests the duplicate pair row's wrapping layout, the Not a duplicate button, the short reason hint and Merge shown only when allowed.
src/app/(staff)/contacts/duplicates/_components/MergePairButton.tsx — Merge button on the duplicates list; opens the side-by-side comparison
src/app/(staff)/contacts/duplicates/_components/NotSamePersonForm.tsx — Form that rules a pair out as not a duplicate

## src/app/(staff)/contacts/duplicates/_lib
src/app/(staff)/contacts/duplicates/_lib/describe-duplicate-reasons.ts — Readable text for why two contacts look alike
src/app/(staff)/contacts/duplicates/_lib/describe-master-reason.test.ts — Tests for describeMasterReason
src/app/(staff)/contacts/duplicates/_lib/describe-master-reason.ts — Sentence on why the left record of a duplicate pair stays in a merge

## src/app/(staff)/contacts/new
src/app/(staff)/contacts/new/page.tsx — Add contact page

## src/app/(staff)/document-fonts/[file]
src/app/(staff)/document-fonts/[file]/route.ts — Serves one file of a bundled document font to signed-in staff, for the editors

## src/app/(staff)/documents/esigning
src/app/(staff)/documents/esigning/esigning-columns.test.ts — Tests that every e-signing page is two independent columns and nothing pairs cards in rows
src/app/(staff)/documents/esigning/page.tsx — E-signing list page: status tabs, a note when counts are filtered and on Needs attention, saved views, table or cards, search and paging, limited to the header company with its chip; the SharePoint filing list above the tabs when copies are waiting or stuck; New envelope and the drop strip return to this view on Cancel; says when the list cannot be loaded and offers Try again, with a second search box for the company name beside the main one
src/app/(staff)/documents/esigning/page.test.tsx — Tests that the list's ways into the wizard bring Cancel back to the same view, who a draft opens the wizard for, and what shows when the list cannot be loaded

## src/app/(staff)/documents/esigning/[id]
src/app/(staff)/documents/esigning/[id]/page.tsx — One sent envelope (a draft redirects to the wizard): Back, summary card, signers, documents, schedule, delivery rules, completion mail and audit trail; failed-mail notice from the trail; Sign now for a signer on their turn, and the prompt after sending
src/app/(staff)/documents/esigning/[id]/page.test.tsx — Tests Back, the draft redirect, which cards each status shows and the mail notice
src/app/(staff)/documents/esigning/[id]/loading.tsx — Shown while the envelope page loads

## src/app/(staff)/documents/esigning/[id]/_components
src/app/(staff)/documents/esigning/[id]/_components/AuditTrailCard.person.test.tsx — Tests that picking a person in the trail filter shows only their rows, with the right counts
src/app/(staff)/documents/esigning/[id]/_components/AuditTrailCard.tsx — The audit trail rows with their people and exact times
src/app/(staff)/documents/esigning/[id]/_components/AuditTrailCard.test.tsx — Tests the trail wording, the person filter and counts, and the time tooltip
src/app/(staff)/documents/esigning/[id]/_components/CopyLinkButton.tsx — Fetches one signer's link and copies it, naming the signer; shows it selected when the browser refuses
src/app/(staff)/documents/esigning/[id]/_components/CopyRecipientsCard.test.tsx — tests the card's columns, empty state, subtitle and one-line email
src/app/(staff)/documents/esigning/[id]/_components/CopyRecipientsCard.tsx — the "Copies (CC)" card, shown only when someone is copied
src/app/(staff)/documents/esigning/[id]/_components/DeliveryRulesCard.tsx — Delivery, signing order, expiry setting, fields and where files are saved (from the clients folder)
src/app/(staff)/documents/esigning/[id]/_components/DeliveryRulesCard.test.tsx — Tests the order and expiry words and Save to
src/app/(staff)/documents/esigning/[id]/_components/EmailFailedNotice.tsx — lists signers whose email failed, may have gone, or never left because email is not set up here
src/app/(staff)/documents/esigning/[id]/_components/EsigningMessage.tsx — The outcome line under a form: a short success note or the error
src/app/(staff)/documents/esigning/[id]/_components/FixRecipientEmailForm.tsx — Fix email dialog opened from the signer menu: says what will happen, then what did, with a copy button when needed
src/app/(staff)/documents/esigning/[id]/_components/SendReminderButton.tsx — header Send reminder button: previews who is emailed and skipped, then sends
src/app/(staff)/documents/esigning/[id]/_components/SignersCard.tsx — Signers one line each with actions in the row, every column always shown; Copy all links for shared links
src/app/(staff)/documents/esigning/[id]/_components/SignNowButtons.tsx — Sign with my saved signature, Sign now (the signing page opens in a new tab) and Later (stacked on a phone), with the save-a-signature and initials notes; refreshes the page when the sender returns
src/app/(staff)/documents/esigning/[id]/_components/SignNowNotice.tsx — The envelope page card for a signer whose turn it is
src/app/(staff)/documents/esigning/[id]/_components/SignNowNotice.test.tsx — Tests that card
src/app/(staff)/documents/esigning/[id]/_components/SignNowPrompt.tsx — The "You are a signer. Sign now?" dialog after sending
src/app/(staff)/documents/esigning/[id]/_components/SignNowPrompt.test.tsx — Tests that dialog
src/app/(staff)/documents/esigning/[id]/_components/SignersCard.test.tsx — Tests the signer rows, that CC people are left out, the waiting words, mail problems, who gets actions, and the table's layout rules
src/app/(staff)/documents/esigning/[id]/_components/EnvelopeMoreMenu.test.tsx — Tests the preview entry
src/app/(staff)/documents/esigning/[id]/_components/CopyLinkButton.test.tsx — Tests that the copy button names the signer
src/app/(staff)/documents/esigning/[id]/_components/FixRecipientEmailForm.test.tsx — Tests for what the fix-email dialog says before and after
src/app/(staff)/documents/esigning/[id]/_components/VoidEnvelopeForm.tsx — reason is optional, behind a toggle
src/app/(staff)/documents/esigning/[id]/_components/EnvelopeMoreMenu.tsx — The header "…": Preview as the signer
src/app/(staff)/documents/esigning/[id]/_components/AuditTrailPanel.tsx — The audit trail list with the person filter, the count and Show draft changes
src/app/(staff)/documents/esigning/[id]/_components/ClosedNotice.tsx — why a voided, declined or expired envelope is closed: who, when, reason
src/app/(staff)/documents/esigning/[id]/_components/ClosedNotice.test.tsx — the wording for voided, declined and expired
src/app/(staff)/documents/esigning/[id]/_components/CopyAsDraftButton.tsx — Copy as new draft, for closed and completed envelopes
src/app/(staff)/documents/esigning/[id]/_components/CompletionPoll.tsx — Refreshes the page while the files or their email results are on the way, for a bounded time
src/app/(staff)/documents/esigning/[id]/_components/RetryCompletionButton.tsx — "Try again" for a failed completion run, with a confirmation
src/app/(staff)/documents/esigning/[id]/_components/SendReminderButton.test.tsx — Test that the reminder button previews before it sends
src/app/(staff)/documents/esigning/[id]/_components/SendReminderButton.preview.test.tsx — Tests the reminder preview lists and its error when the call fails
src/app/(staff)/documents/esigning/[id]/_components/EnvelopeDocuments.tsx — The documents of an envelope as tabs, and the pages of the chosen one in the page itself

## src/app/(staff)/documents/esigning/[id]/_lib
src/app/(staff)/documents/esigning/[id]/_lib/envelope-event-label.test.ts — Tests for envelope event label
src/app/(staff)/documents/esigning/[id]/_lib/envelope-event-label.ts — Wording for the audit trail, with mail sent, failed, possibly sent and not emailed (email not set up) told apart, completion emails (with or without download links, or no sender to mail), decline notices (and why one was not sent) and links only given to staff; names signer events that came through Oakportal
src/app/(staff)/documents/esigning/[id]/_lib/envelope-types.ts — Envelope types
src/app/(staff)/documents/esigning/[id]/_lib/code-without-email.ts — What the page of a sent envelope says when its signers need a one-time code and email is not set up
src/app/(staff)/documents/esigning/[id]/_lib/code-without-email.test.ts — Tests who is named, and when nothing is said
src/app/(staff)/documents/esigning/[id]/_lib/copy-signer-link.ts — Fetches and copies one signer's link; says copied only when the clipboard accepted it
src/app/(staff)/documents/esigning/[id]/_lib/copy-signer-link.test.ts — Tests for copying and the refused-clipboard fallback
src/app/(staff)/documents/esigning/[id]/_lib/fix-email-effect-text.ts — What the fix-email dialog says before confirming
src/app/(staff)/documents/esigning/[id]/_lib/fix-email-effect-text.test.ts — Tests for that wording
src/app/(staff)/documents/esigning/[id]/_lib/delivery-text.ts — How an envelope goes out, in words: by email, by manual link, or as links staff send themselves
src/app/(staff)/documents/esigning/[id]/_lib/without-email-ids.ts — Signers of an envelope set to go by email whom no email could reach, though the trail has no row about it
src/app/(staff)/documents/esigning/[id]/_lib/shown-delivery-method.ts — Delivery method the page words: a mail that stays in the local outbox is a link to hand over
src/app/(staff)/documents/esigning/[id]/_lib/shown-delivery-method.test.ts — Tests for the worded delivery method
src/app/(staff)/documents/esigning/[id]/_lib/signer-link-outcome-text.ts — The line and copy offer after delivering one signer link; says emailed only when it went out
src/app/(staff)/documents/esigning/[id]/_lib/signer-rows.test.ts — tests that CC people are never signer rows
src/app/(staff)/documents/esigning/[id]/_lib/signer-link-outcome-text.test.ts — Tests for the outcome wording
src/app/(staff)/documents/esigning/[id]/_lib/signing-link-row-state.ts — What can be done with one signer's link: copy it, wait for named signers, or recover
src/app/(staff)/documents/esigning/[id]/_lib/signing-link-row-state.test.ts — Tests for the signer link states
src/app/(staff)/documents/esigning/[id]/_lib/esigning-action-state.ts — What an e-signing form or button gets back from its server action: error, or message with optional copy offer and warning
src/app/(staff)/documents/esigning/[id]/_lib/recipient-detail-text.ts — The note under a signer: locked, declined, or who is waited for
src/app/(staff)/documents/esigning/[id]/_lib/revalidate-envelope.ts — Refreshes the list and the envelope page after a change
src/app/(staff)/documents/esigning/[id]/_lib/signing-order-label.ts — Everyone at once, One by one, In groups
src/app/(staff)/documents/esigning/[id]/_lib/save-to-text.ts — saveToText(): the "Save to" line from the filing rows (filed, closed by hand, waiting, need a person, and where: one folder named, or a count for each)
src/app/(staff)/documents/esigning/[id]/_lib/save-to-text.test.ts — before completion, files still being made, completed with no filings, the real state, closed by hand, several folders, the linked folder's name and a year that is not a year
src/app/(staff)/documents/esigning/[id]/_lib/completion-mail-pending.ts — Whether results of recent completion emails may still be on their way
src/app/(staff)/documents/esigning/[id]/_lib/copy-rows.test.ts — tests that only CC people are returned, in order, with the no-email wording
src/app/(staff)/documents/esigning/[id]/_lib/copy-rows.ts — the CC people of an envelope as name and email rows
src/app/(staff)/documents/esigning/[id]/_lib/completion-mail-pending.test.ts — Tests when the page waits for email results, and that old envelopes never do
src/app/(staff)/documents/esigning/[id]/_lib/filing-folder-of-row.ts — The folder of one SharePoint filing, in words, under the clients folder
src/app/(staff)/documents/esigning/[id]/_lib/filing-folder-of-row.test.ts — Tests the folder wording
src/app/(staff)/documents/esigning/[id]/_lib/filing-folder-counts.ts — How many signed copies each folder holds, or is meant for
src/app/(staff)/documents/esigning/[id]/_lib/planned-completion-copies.ts — The completion mails an envelope is set to send, from the page's view of it
src/app/(staff)/documents/esigning/[id]/_lib/schedule-refreshes.ts — Calls a refresh after each of a list of delays, then says so; cancelling says nothing
src/app/(staff)/documents/esigning/[id]/_lib/schedule-refreshes.test.ts — Tests the delays, the stop and cancelling
src/app/(staff)/documents/esigning/[id]/_lib/envelope-tabs.invariants.test.ts — Tests: the tabs of an envelope's documents
src/app/(staff)/documents/esigning/[id]/_lib/envelope-tabs.ts — The tabs of an envelope's documents, each with how it stands: how many of the people who sign it have, "Signed", or "To read"

## src/app/(staff)/documents/esigning/[id]/actions
src/app/(staff)/documents/esigning/[id]/actions/discard-draft-action.ts — Discards a never-sent draft, then returns to the `next` address in the portal or the e-signing list
src/app/(staff)/documents/esigning/[id]/actions/discard-draft-action.test.ts — Tests where discarding a draft returns to
src/app/(staff)/documents/esigning/[id]/actions/fix-recipient-email-action.ts — Corrects a signer's email, delivers their link and says what happened
src/app/(staff)/documents/esigning/[id]/actions/fix-recipient-email-action.test.ts — Tests for the fix-email outcome returned to the dialog
src/app/(staff)/documents/esigning/[id]/actions/send-new-link-action.ts — Sends or makes a new link for a signer whose link is unavailable
src/app/(staff)/documents/esigning/[id]/actions/send-new-link-action.test.ts — Tests the outcome of a new link for one signer
src/app/(staff)/documents/esigning/[id]/actions/get-recipient-link-action.ts — The signing link of one signer, for the Copy button
src/app/(staff)/documents/esigning/[id]/actions/remind-signers-action.ts — emails every waiting signer their link again; names those skipped, failed, or not emailed because email is not set up here
src/app/(staff)/documents/esigning/[id]/actions/resend-recipient-action.ts — Sends a waiting signer their link again, and says when nothing was emailed
src/app/(staff)/documents/esigning/[id]/actions/void-envelope-action.ts — empty reason becomes "Voided by staff"
src/app/(staff)/documents/esigning/[id]/actions/unlock-recipient-action.ts — server action behind Unlock signer
src/app/(staff)/documents/esigning/[id]/actions/copy-envelope-action.ts — copies a closed envelope into a new draft and opens the wizard
src/app/(staff)/documents/esigning/[id]/actions/retry-completion-action.ts — Makes a completed envelope's signed files again, then refreshes the page
src/app/(staff)/documents/esigning/[id]/actions/preview-reminders-action.ts — The lines of the reminder dialog: who is emailed and who is skipped
src/app/(staff)/documents/esigning/[id]/actions/preview-row-reminder-action.ts — The lines of the list's Remind dialog: who is emailed, who is not and why, and whose link can be copied

## src/app/(staff)/documents/esigning/[id]/artifacts/[artifactId]/file
src/app/(staff)/documents/esigning/[id]/artifacts/[artifactId]/file/route.ts — Downloads an issued artifact, or opens it inline with ?inline=1

## src/app/(staff)/documents/esigning/[id]/documents/[docId]/file
src/app/(staff)/documents/esigning/[id]/documents/[docId]/file/route.ts — The original PDF of an envelope document, inline or saved with ?download=1

## src/app/(staff)/documents/esigning/_components
src/app/(staff)/documents/esigning/_components/EsigningCards.tsx — Card view of envelopes: the title is the link, reference and signers, match line, signature progress, stage date, last activity and the row's button
src/app/(staff)/documents/esigning/_components/EnvelopeMatchLine.tsx — The line under a card's title saying what the search matched
src/app/(staff)/documents/esigning/_components/EnvelopeMatchLine.test.tsx — Tests the table and cards together: the search match, one line per cell, the same pill, count and button, drafts opening the wizard, hidden columns, the 1366 px width and the card column widths
src/app/(staff)/documents/esigning/_components/EsigningDropStrip.tsx — drop strip above the tabs; dropped or chosen PDFs open New envelope, which adds them all; with no usable PDF it says why, one line per file
src/app/(staff)/documents/esigning/_components/EsigningDropStrip.test.tsx — Tests that the drop strip takes several files and reports the unusable ones
src/app/(staff)/documents/esigning/_components/EsigningQueueTable.tsx — The envelope table: its columns and widths, the Columns button, a row that opens the envelope (a draft opens the wizard)
src/app/(staff)/documents/esigning/_components/EsigningMoreMenu.tsx — the list toolbar's "…": the saved views
src/app/(staff)/documents/esigning/_components/EsigningSavedViews.tsx — Saved-view chips (with their company text) and the save-this-view form for the envelope list
src/app/(staff)/documents/esigning/_components/EsigningTabs.tsx — The six tabs of the envelope list with their counts
src/app/(staff)/documents/esigning/_components/EsigningViewToggle.tsx — Switches the list between the table and the cards
src/app/(staff)/documents/esigning/_components/envelope-list-row.ts — A listed envelope with its server-written text (dates, identity line, signing summary, the row's button)
src/app/(staff)/documents/esigning/_components/envelope-columns.tsx — The columns of the e-signing table, one line each, and the hidden column that carries the row link when Envelope is hidden
src/app/(staff)/documents/esigning/_components/envelope-columns.test.tsx — Tests the column order, which sort, no second line, the hover match text and the due-soon mark
src/app/(staff)/documents/esigning/_components/ListStatusPill.tsx — The list's status pill: Sent and In progress read as one amber "In progress"
src/app/(staff)/documents/esigning/_components/ListStatusPill.test.tsx — Tests that Sent and In progress look the same and others keep their tone
src/app/(staff)/documents/esigning/_components/SignatureProgress.tsx — The signatures as "1/2 signed" (no bar), with who is still to sign in a layer
src/app/(staff)/documents/esigning/_components/SignatureProgress.test.tsx — Tests the count, bar width, button name and the no-signers text
src/app/(staff)/documents/esigning/_components/SigningList.tsx — Who is still to sign, by step or group, inside the signatures layer
src/app/(staff)/documents/esigning/_components/SigningList.test.tsx — Tests the heading, the group order and the all-signed case
src/app/(staff)/documents/esigning/_components/DocumentsButton.tsx — An icon and the document count ("3 documents" as name and hover text): a plain borderless button (hover and focus shown) that opens the envelope's documents
src/app/(staff)/documents/esigning/_components/DocumentsButton.test.tsx — Tests the button's number, name, hover text and empty cell
src/app/(staff)/documents/esigning/_components/EmptyCell.tsx — A list cell with nothing to say ("-"), which the card layouts leave out
src/app/(staff)/documents/esigning/_components/DocumentList.tsx — The files in the documents layer: links that open the original or finished file in a new tab, or the reason it cannot be opened
src/app/(staff)/documents/esigning/_components/DocumentList.test.tsx — Tests the file and finished-file links and that a blocked document has none
src/app/(staff)/documents/esigning/_components/AnchoredLayer.tsx — A button and the small layer it opens beside itself; follows the button on scroll, closes on Escape or an outside click and gives focus back
src/app/(staff)/documents/esigning/_components/AnchoredLayer.test.tsx — Tests the layer: closed button, Escape, outside click, focus return, scrolling and staying inside the page
src/app/(staff)/documents/esigning/_components/RowAction.tsx — The one button of a row: Continue, Remind or View
src/app/(staff)/documents/_lib/RowActionLink.tsx — The button at the end of a row of the documents and e-signing lists: Continue or View
src/app/(staff)/documents/_lib/LetterNotMade.tsx — In place of an agreement's letter that is not made yet: where it is made, with the way to its agreement
src/app/(staff)/documents/esigning/_components/RowAction.test.tsx — Tests each button and where it leads
src/app/(staff)/documents/esigning/_components/RemindButton.tsx — The list's Remind: preview who is emailed and whose links to copy; send only on confirm, offered only when an email would go
src/app/(staff)/documents/esigning/_components/RemindButton.test.tsx — Tests that one click never sends, Confirm does, and there is no Confirm when no email would go
src/app/(staff)/documents/esigning/_components/RemindChoices.tsx — The Remind dialog's body: who is emailed, why nobody is, and Copy link for the others
src/app/(staff)/documents/esigning/_components/RemindChoices.test.tsx — Tests the Remind dialog's lists and Copy link buttons
src/app/(staff)/documents/esigning/_components/CellLink.tsx — A link above the row link, so a cell's hover text shows
src/app/(staff)/documents/esigning/_components/CellLink.test.tsx — Tests the cell link's title and that it is out of the tab order
src/app/(staff)/documents/esigning/_components/EsigningSavedViews.test.tsx — Tests that saved views from before the Company search still open, and that saving keeps the company text
src/app/(staff)/documents/esigning/_components/ListPending.tsx — Says the list is loading after a tab, page, sort or view link
src/app/(staff)/documents/esigning/_components/ListPending.test.tsx — Tests when the loading note shows and clears
src/app/(staff)/documents/esigning/_components/ListLoadError.tsx — The list could not be loaded: what to do, and Try again
src/app/(staff)/documents/esigning/_components/ListLoadError.test.tsx — Tests the error text and Try again
src/app/(staff)/documents/esigning/_components/FocusReturnedEnvelope.tsx — focuses the row of the envelope just returned from (#row-<id>)
src/app/(staff)/documents/esigning/_components/FocusReturnedEnvelope.test.tsx — focus lands on the row named in the address

## src/app/(staff)/documents/esigning/_lib
src/app/(staff)/documents/esigning/_lib/envelope-filter-labels.test.ts — Tests for envelopeFilterLabels
src/app/(staff)/documents/esigning/_lib/envelope-filter-labels.ts — The tab and the Company search that narrow the envelope list, in plain words, for the empty list
src/app/(staff)/documents/esigning/_lib/envelope-list-href.ts — The list link for a set of params (tab, search, company, view, sort, page)
src/app/(staff)/documents/esigning/_lib/envelope-tab-labels.ts — The words on the six envelope list tabs
src/app/(staff)/documents/esigning/_lib/error-response.ts — Plain-text failure for a file route
src/app/(staff)/documents/esigning/_lib/file-response.ts — File response
src/app/(staff)/documents/esigning/_lib/first-search-value.ts — First search value
src/app/(staff)/documents/esigning/_lib/read-envelope-list-params.test.ts — Tests for read envelope list params
src/app/(staff)/documents/esigning/_lib/read-envelope-list-params.ts — Read envelope list params (tab, search, company, view, sort, page)
src/app/(staff)/documents/esigning/_lib/read-saved-views.ts — Reads the saved envelope-list views from browser storage
src/app/(staff)/documents/esigning/_lib/saved-view-schema.ts — Zod shape and limits of a saved envelope-list view (tab, search, company, view; a view saved without a company still reads)
src/app/(staff)/documents/esigning/_lib/saved-views-key.ts — Browser storage key of one person's saved views
src/app/(staff)/documents/esigning/_lib/write-saved-views.ts — Writes the saved envelope-list views to browser storage
src/app/(staff)/documents/esigning/_lib/envelope-identity-line.ts — reference, document count and first signers of an envelope
src/app/(staff)/documents/esigning/_lib/envelope-list-back-href.ts — the safe return address to the list from an envelope page
src/app/(staff)/documents/esigning/_lib/activity-text.ts — an envelope's latest event in plain words
src/app/(staff)/documents/esigning/_lib/activity-text.test.ts — tests the wording, mail in doubt, failed or only handed to staff included
src/app/(staff)/documents/esigning/_lib/signing-summary.ts — who has signed and who is still to, by step or group
src/app/(staff)/documents/esigning/_lib/signing-summary.test.ts — tests parallel, sequential and mixed orders and closed envelopes
src/app/(staff)/documents/esigning/_lib/envelope-href.ts — where a listed envelope opens: the wizard for a draft this person can edit, else the envelope page
src/app/(staff)/documents/esigning/_lib/envelope-href.test.ts — tests an editor's draft, a reader's draft and the way back
src/app/(staff)/documents/esigning/_lib/envelope-row-action.ts — which button a row has
src/app/(staff)/documents/esigning/_lib/envelope-row-action.test.ts — tests each status with and without the right
src/app/(staff)/documents/esigning/_lib/short-date.ts — "3 Dec 26" in Singapore time
src/app/(staff)/documents/esigning/_lib/short-date.test.ts — tests the short date across the Singapore day
src/app/(staff)/documents/esigning/_lib/is-list-navigation.ts — whether a link loads the list again
src/app/(staff)/documents/esigning/_lib/is-list-navigation.test.ts — tests which links count
src/app/(staff)/documents/esigning/_lib/layer-state.ts — when a layer is open: click, hover, focus, dismiss
src/app/(staff)/documents/esigning/_lib/layer-state.test.ts — tests tap, hover and Escape sequences
src/app/(staff)/documents/esigning/_lib/layer-position.ts — where a layer goes beside its button, inside the view
src/app/(staff)/documents/esigning/_lib/layer-position.test.ts — tests below, above and clamped placement
src/app/(staff)/documents/esigning/_lib/list-notes.ts — notes under the list tools: filtered counts (search and company), what Needs attention lists
src/app/(staff)/documents/esigning/_lib/returned-row-id.ts — envelope id from a "#row-<id>" hash
src/app/(staff)/documents/esigning/_lib/envelope-list-follow-up.test.ts — tests the reference, the identity line, list notes and the return address

## src/app/(staff)/documents/esigning/new
src/app/(staff)/documents/esigning/new/page.tsx — New envelope wizard page (documents, signers, fields, delivery) that also reopens a draft; starts with ?company= (none means ad hoc) or the top-bar company, and reads the document ?doc= or ?generated= names; ?back= is where Cancel returns
src/app/(staff)/documents/esigning/new/page.test.tsx — Tests the wizard's ?back= check and starting company

## src/app/(staff)/documents/esigning/new/_components
src/app/(staff)/documents/esigning/new/_components/AccessExpiryCard.tsx — Component: access expiry card
src/app/(staff)/documents/esigning/new/_components/AccessExpiryCard.test.tsx — Tests the expiry choices, including a fixed date from an older draft
src/app/(staff)/documents/esigning/new/_components/AddCcBody.tsx — The open Add to CC dialog: Contacts search, typed email, the people picked listed until Done, the Always CC toggle, Cancel and Done
src/app/(staff)/documents/esigning/new/_components/AddCcDialog.test.tsx — Tests the Add to CC dialog: wording, staging until Done, Cancel asking, refused addresses, the Always toggle and its disabled reason
src/app/(staff)/documents/esigning/new/_components/AddCcDialog.tsx — Mounts the Add to CC dialog while open, so each opening starts with empty boxes; Done hands over everyone picked
src/app/(staff)/documents/esigning/new/_components/CompletionCard.test.tsx — Tests the completion card: title, sub-line, section order, SharePoint on and off, no old wording
src/app/(staff)/documents/esigning/new/_components/ContactResults.tsx — The contact results in the Add to CC dialog: hint, loading, failure, rows with Add or Added
src/app/(staff)/documents/esigning/new/_components/ContactResults.test.tsx — Tests the contact results: each state, Added for people in CC or picked, rows that cannot be added
src/app/(staff)/documents/esigning/new/_components/DocumentFilingSection.tsx — The Document filing part of the completion card: the SharePoint toggle (display only), the destination and the vault line
src/app/(staff)/documents/esigning/new/_components/DocumentFilingSection.test.tsx — Tests the Document filing section on and off
src/app/(staff)/documents/esigning/new/_components/EmailDeliverySection.tsx — The Email delivery part of the completion card: signers and CC toggles, the CC panel and the line on what each copy holds (download links only when available)
src/app/(staff)/documents/esigning/new/_components/EmailDeliverySection.test.tsx — Tests the Email delivery section: wording, toggles, counts and when the CC panel shows
src/app/(staff)/documents/esigning/new/_components/FilingDestination.tsx — The inset box with the folder icon, the company and the folder path as crumbs
src/app/(staff)/documents/esigning/new/_components/FilingDestination.test.tsx — Tests the filing destination box
src/app/(staff)/documents/esigning/new/_components/OrDivider.tsx — A line with "or" in the middle, between the search and the email box in the Add to CC dialog
src/app/(staff)/documents/esigning/new/_components/OrDivider.test.tsx — Tests the or divider
src/app/(staff)/documents/esigning/new/_components/StagedCcList.tsx — The people picked in the Add to CC dialog, listed with a × until Done
src/app/(staff)/documents/esigning/new/_components/StagedCcList.test.tsx — Tests the picked-people list
src/app/(staff)/documents/esigning/new/_components/CcRecipients.test.tsx — Tests the CC panel and its rows: Always CC with and without permission, Remove, the switched-off warning and Done adding everyone in one change
src/app/(staff)/documents/esigning/new/_components/CcRecipients.tsx — The inset CC panel on step 4: a row per person, Add CC recipient, the dialog and the one-batch Always CC save
src/app/(staff)/documents/esigning/new/_components/CcRow.tsx — One person in CC: bold name, email under it, a × to remove, and the small Always CC switch with its tip
src/app/(staff)/documents/esigning/new/_components/CompanyChangeDialog.tsx — asks before a company change: keep the old company's documents, remove them (listed), or cancel
src/app/(staff)/documents/esigning/new/_components/DiscardDraftButton.test.tsx — Tests where Discard draft goes back to, that it is a red button, and what the confirmation says of files
src/app/(staff)/documents/esigning/new/_components/DiscardDraftButton.tsx — discards a never-sent draft after a confirmation and returns to where the person came from
src/app/(staff)/documents/esigning/new/_components/DocumentCopiesCard.test.tsx — Tests the per-document "Copy goes to" selects
src/app/(staff)/documents/esigning/new/_components/DocumentCopiesCard.tsx — step 4: who gets a copy of each document on completion, saved on each change
src/app/(staff)/documents/esigning/new/_components/EnvelopeDocRow.tsx — one document in the envelope: Up, Down, drag, preview and Remove
src/app/(staff)/documents/esigning/new/_components/EnvelopeDocsCard.test.tsx — Tests the empty wording, that removing a document asks first and the chosen tint
src/app/(staff)/documents/esigning/new/_components/EnvelopeTitleField.test.tsx — Tests the title box's words before and after a draft exists
src/app/(staff)/documents/esigning/new/_components/ManualSignerForm.test.tsx — Tests the Save to Contacts toggle on the Someone else form
src/app/(staff)/documents/esigning/new/_components/ManualSignerForm.state.test.tsx — Tests focus, the fields and toggle while and after saving, and email refusal on the Someone else form
src/app/(staff)/documents/esigning/new/_components/NewEnvelopeWizard.test.tsx — Tests the breadcrumb, Cancel and Discard draft, the envelope name as page title, the saved note, that Back saves, dropped files and steps closed while busy
src/app/(staff)/documents/esigning/new/_components/CompanyPicker.tsx — Company picker for the new-envelope wizard; emptying the box does not make the envelope ad hoc
src/app/(staff)/documents/esigning/new/_components/CompanyPicker.test.tsx — Tests for the wizard's CompanyPicker
src/app/(staff)/documents/esigning/new/_components/CompletionCard.tsx — The "When everyone has signed" card: the Email delivery and Document filing sections
src/app/(staff)/documents/esigning/new/_components/ContactSearchCard.test.tsx — Tests that nothing is listed or searched before two characters, and the matches, none and failed states
src/app/(staff)/documents/esigning/new/_components/ContactSearchCard.tsx — searches Contacts for signers to add, through the shared search hook and person row
src/app/(staff)/documents/esigning/new/_components/DeliveryMethodCard.tsx — how signers get the envelope, manual link or email; lists the emails that still go out with a manual link, or says none go to signers or people in CC
src/app/(staff)/documents/esigning/new/_components/DocumentSourcePanel.tsx — uses SourceSeg and holds its tab panel (as tall as the tab it replaces until the new one has its list): the paged document list, the SharePoint tab or the upload box
src/app/(staff)/documents/esigning/new/_components/DocumentSourcePanel.test.tsx — Tests the tab panel, the list it starts with, and that it holds the old tab's height until the new tab settles
src/app/(staff)/documents/esigning/new/_components/EnvelopeDocsCard.tsx — "In this envelope", tinted as what you have chosen: the documents in order, with move, preview and a confirmed remove
src/app/(staff)/documents/esigning/new/_components/FieldActionBar.tsx — bottom bar for the selected field below 960px (and in full screen): summary, who it belongs to, Must be ticked, Duplicate, Delete, Done
src/app/(staff)/documents/esigning/new/_components/EnvelopeTitleField.tsx — the envelope title, typed before or after the first document; on a draft it is saved on blur or Enter
src/app/(staff)/documents/esigning/new/_components/FieldBox.tsx — one placed field: drag to move, any corner to resize, keyboard focusable, marked when it overlaps
src/app/(staff)/documents/esigning/new/_components/FieldCanvas.tsx — one page with its fields: tap (6 px slop) or Enter places the armed field, a tap with nothing armed deselects; shows the selected field's toolbar
src/app/(staff)/documents/esigning/new/_components/FieldNameInput.tsx — The name box of a placed field; saves on leaving it or Enter.
src/app/(staff)/documents/esigning/new/_components/OfficerSourcesCard.test.tsx — Tests the company people loading state and Add everyone
src/app/(staff)/documents/esigning/new/_components/OfficerSourcesCard.state.test.tsx — Tests that Add everyone adds those not added yet and names who was left out
src/app/(staff)/documents/esigning/new/_components/PageDropOverlay.tsx — the full-page "Drop to upload" cue while files are dragged over the window
src/app/(staff)/documents/esigning/new/_components/PreviewLink.tsx — icon link that opens a document's PDF in a new tab
src/app/(staff)/documents/esigning/new/_components/save-draft-parts.test.ts — Tests what is saved, in which order, forced parts and which part a failure names
src/app/(staff)/documents/esigning/new/_components/save-draft-parts.ts — Saves every part of the draft that changed (title, signers, fields, delivery), for Save & Exit and each step move
src/app/(staff)/documents/esigning/new/_components/SharePointFileRow.tsx — one SharePoint PDF with its place, preview and Add or Added, for the listing and the search results
src/app/(staff)/documents/esigning/new/_components/SharePointNoFolder.test.tsx — Tests the unlinked notice with Link a folder, or who can link one
src/app/(staff)/documents/esigning/new/_components/SharePointNoFolder.tsx — the SharePoint tab for a company with no linked folder: a calm notice, and Link a folder for someone who may
src/app/(staff)/documents/esigning/new/_components/SharePointPicker.layout.test.tsx — Tests the SharePoint tab with a fake connector (path, Add and Added, scope note and counts, folder names, 5,000 note, notice, reload, search input) and writes tests/output/esigning-sharepoint-tab.html to look at
src/app/(staff)/documents/esigning/new/_components/SharePointSearchResults.test.tsx — Tests the SharePoint search loading, failure, empty and result states, Add, Added and the pager
src/app/(staff)/documents/esigning/new/_components/SharePointSearchResults.tsx — SharePoint search results: status line, failure, no match, or the matching PDFs with their folders, Add or Added, and a pager
src/app/(staff)/documents/esigning/new/_components/SignerEditForm.test.tsx — Tests the signer edit form: Name and Email only, the toggle, Open contact, refusals and saving
src/app/(staff)/documents/esigning/new/_components/SignerEditForm.tsx — edits a signer's name and email in place, with a toggle that saves them to the contact
src/app/(staff)/documents/esigning/new/_components/SignerPersonRow.test.tsx — Tests the compact person row: posts and email, Add, Added, and no email box
src/app/(staff)/documents/esigning/new/_components/SignerPersonRow.tsx — one person from Contacts, the company's people or the pinned list: name, posts, email and Add on one row
src/app/(staff)/documents/esigning/new/_components/SignerPersonRow.state.test.tsx — Tests that a person row says why someone was not added, until they are
src/app/(staff)/documents/esigning/new/_components/SignerRow.test.tsx — Tests what a signer row shows and its Up, Down, Edit and Remove buttons
src/app/(staff)/documents/esigning/new/_components/signers-step-layout.test.tsx — Tests step 2's avatar, stacked order control, Pinned beside the tinted Signers, row message colours and the Someone else form's layout, also in the narrow column
src/app/(staff)/documents/esigning/new/_components/use-always-cc.test.ts — Tests a tick, a refusal, a failed call, that two saves never overlap, and the one-after-another batch
src/app/(staff)/documents/esigning/new/_components/use-always-cc.ts — Holds the workspace Always CC list and changes it one person at a time, or a batch in order
src/app/(staff)/documents/esigning/new/_components/use-contact-search.ts — Searches Contacts from two characters, after a short wait; with a company, the email tied to it comes first
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls-steps.test.tsx — Tests moving between steps: the stepper to any reachable step, the saves on the way and what is refused
src/app/(staff)/documents/esigning/new/_components/WizardNav.test.tsx — Tests the button order, the missing Back on step 1, the reason beside Back, Discard draft beside Save & Exit and the sending state
src/app/(staff)/documents/esigning/new/_components/must-tick-toggle.test.tsx — Tests that Must be ticked shows for a checkbox only.
src/app/(staff)/documents/esigning/new/_components/FullScreenFields.tsx — the page filling the screen for placing fields: zoom, page buttons, tools and selected-field actions; Escape clears before it closes
src/app/(staff)/documents/esigning/new/_components/FullScreenTools.tsx — field type (or none) and signer lists with field counts for the full screen page, and who still needs a signature
src/app/(staff)/documents/esigning/new/_components/FieldToolbar.tsx — small bar attached to the selected field: summary and Delete, placed above or below inside the page
src/app/(staff)/documents/esigning/new/_components/FieldToolsCard.tsx — the Place fields card: Undo, Redo and Stop, Auto-place signature block with what it sends and its result line, field types, who the next field is for with each signer's field count and the keyboard shortcuts (overlap and problem lines are in FieldToolsNotes); says to choose a default AI connector when several are on and none is
src/app/(staff)/documents/esigning/new/_components/FieldToolsNotes.tsx — the step 3 lines that come and go, in their own card after the field tools: overlap lines and server problems
src/app/(staff)/documents/esigning/new/_components/ManualSignerForm.tsx — the "Someone else" form: name, role and email, with the Save to Contacts toggle
src/app/(staff)/documents/esigning/new/_components/MailOffNote.tsx — Says before sending that email is not set up and the links are sent by hand
src/app/(staff)/documents/esigning/new/_components/NewEnvelopeWizard.tsx — five-step wizard titled with the envelope name, with a stepper to any reachable step, one floating bar (Back, Discard draft, Save & Exit, Next, saved note) and a leave warning for unsaved work; adds the PDFs dropped on the e-signing list; other steps are closed while busy; the breadcrumb and Cancel return to the page the person came from (?back=), else E-signing
src/app/(staff)/documents/esigning/new/_components/OfficerSourcesCard.tsx — the company's people, one row a person, to add as signers, one or everyone, with loading and failed states
src/app/(staff)/documents/esigning/new/_components/PageThumbs.tsx — the column of page thumbnails, keeping the current page in view
src/app/(staff)/documents/esigning/new/_components/PdfPageCanvas.tsx — draws one PDF page at the width of its box, with its loading and error lines
src/app/(staff)/documents/esigning/new/_components/PickerDocumentList.tsx — the documents given, each with preview and Add or Added, with the parent's empty-list words; a generated document not yet finalised links to it
src/app/(staff)/documents/esigning/new/_components/PinToggle.test.tsx — Tests Pin and Unpin, their names, and the reason when someone cannot be pinned
src/app/(staff)/documents/esigning/new/_components/PinToggle.tsx — the Pin or Unpin button beside a person, with the reason when they cannot be pinned
src/app/(staff)/documents/esigning/new/_components/PinnedCard.test.tsx — Tests the pinned card: header with pin icon, count and (i), loading, failed, empty, a person with a plus and a More menu, and the check mark
src/app/(staff)/documents/esigning/new/_components/PartedSigners.tsx — The line over the signers that one of them is two people now, with "The signers are right"
src/app/(staff)/documents/esigning/new/actions/confirm-signers-action.ts — "The signers are right" on step 2
src/app/(staff)/documents/esigning/new/_components/PinnedCard.tsx — step 2: the compact Pinned signers card (pin icon, count, an (i) saying what pinned signers are), one PinnedRow each
src/app/(staff)/documents/esigning/new/_components/PinnedRow.tsx — one pinned person: name over email, a plus to add (a check mark once added) and a More menu holding Unpin
src/app/(staff)/documents/esigning/new/_components/PinnedRow.test.tsx — Tests the row's name, email, plus, check mark and More menu markup
src/app/(staff)/documents/esigning/new/_components/PinnedRow.state.test.tsx — Tests Unpin from the menu (once, none while saving) and a refused add's message
src/app/(staff)/documents/esigning/new/_components/ProblemsList.tsx — what stops an envelope being sent (each linking to its fix), overlapping fields, then what else to check
src/app/(staff)/documents/esigning/new/_components/ProblemsList.test.tsx — Tests the warnings, the Fix links and the overlap lines
src/app/(staff)/documents/esigning/new/_components/StepReview.test.tsx — Tests that the review step shows the send warnings and who gets what
src/app/(staff)/documents/esigning/new/_components/RemindersCard.tsx — two independent reminder settings: every so many days, and once before the link expires; not shown on a manual link
src/app/(staff)/documents/esigning/new/_components/RemindersCard.test.tsx — Tests the day choices, the never-expires reason and that a manual link hides the card
src/app/(staff)/documents/esigning/new/_components/ReviewPreviews.tsx — step 5: one same-size preview per document
src/app/(staff)/documents/esigning/new/_components/ReviewSignersCard.tsx — step 5: one row per signer with the field count, and Ready or what is missing
src/app/(staff)/documents/esigning/new/_components/ReviewSummaryCard.tsx — The settings the envelope will be sent with, in one place for a last check
src/app/(staff)/documents/esigning/new/_components/ReviewSummaryCard.test.tsx — Tests the expiry and reminder lines on the review step
src/app/(staff)/documents/esigning/new/_components/SelectedFieldCard.tsx — the selected field: signer, type, name, must tick, duplicate, copy to all pages and delete
src/app/(staff)/documents/esigning/new/_components/SelfSignerButton.tsx — "I'm signing this document" on step 2: adds the signed-in person as a signer
src/app/(staff)/documents/esigning/new/_components/SelfSignerButton.test.tsx — Tests when that button shows
src/app/(staff)/documents/esigning/new/_components/SignerChip.tsx — Component: signer chip
src/app/(staff)/documents/esigning/new/_components/SignerList.tsx — the signers in order, each as a signer row with its Pin button
src/app/(staff)/documents/esigning/new/_components/SignerOrderControl.tsx — Component: signer order control
src/app/(staff)/documents/esigning/new/_components/SignerRow.tsx — one signer: name, role, email or how to add a missing one (noting an email kept for another company), order, pin, edit and remove
src/app/(staff)/documents/esigning/new/_components/StepDelivery.tsx — Step 4: how signers get the envelope, access and expiry, reminders, who gets each document copy, and the completion card with the CC list
src/app/(staff)/documents/esigning/new/_components/StepDocuments.tsx — step 1 in two columns (no signature-rule hint; the check on sending stays): the documents in the envelope and Add documents, beside the company and the title; drop anywhere and the company question
src/app/(staff)/documents/esigning/new/_components/StepDocuments.test.tsx — Tests the two columns of step 1, upload progress and the failed files list
src/app/(staff)/documents/esigning/new/_components/signature-rule-callers.test.tsx — Tests what the documents step, the fields card and the full screen tools say about missing signatures
src/app/(staff)/documents/esigning/new/_components/UploadFailures.tsx — one line per file that could not be added, with its reason
src/app/(staff)/documents/esigning/new/_components/UploadFailures.test.tsx — Tests the failed-file lines
src/app/(staff)/documents/esigning/new/_components/StepFields.tsx — Step 3: place signature and other fields on each document, for each signer; document tabs joined to the page, the document card and field tools on the right, keys, Undo and the full screen page
src/app/(staff)/documents/esigning/new/_components/StepReview.tsx — Step 5: page previews, signer rows, who gets what, and problems that link to where they are fixed
src/app/(staff)/documents/esigning/new/_components/StepFields.test.tsx — Tests the document tabs (whole and identical names, missing-signature warning), the right column, the busy state and the title field, and that overlap and problem lines sit outside the field tools card
src/app/(staff)/documents/esigning/new/_components/StepSigners.tsx — step 2 in two columns: signers, company people and Contacts, beside Pinned and Someone else directly under it; removing a signer with fields asks first; "I'm signing this document"
src/app/(staff)/documents/esigning/new/_components/StepSigners.flags.test.tsx — Tests that the Signers step passes the contact and pin permissions on
src/app/(staff)/documents/esigning/new/_components/StepSigners.saved.test.tsx — Tests the signer rows' Pin reasons and that an edit lands on the current signers and reloads officers and pins
src/app/(staff)/documents/esigning/new/_components/ToggleRow.tsx — A setting row with a toggle pill, a bold label and a line of detail
src/app/(staff)/documents/esigning/new/_components/ToggleRow.test.tsx — Test: the setting row keeps its height and draws no line above the field buttons
src/app/(staff)/documents/esigning/new/_components/UploadDropZone.tsx — choose or drop PDFs to add to the envelope; says the type and size limit and what removing does
src/app/(staff)/documents/esigning/new/_components/UploadDropZone.test.tsx — Tests the two hint lines, and that every dropped or chosen file is passed on
src/app/(staff)/documents/esigning/new/_components/WizardNav.tsx — the wizard's floating bar on all five steps: Back with why Next is off, saved note, Discard draft, Save & Exit and the primary button (short words on a phone)
src/app/(staff)/documents/esigning/new/_components/add-picked-from-panel.ts — Adds a document chosen in the panel
src/app/(staff)/documents/esigning/new/_components/colour-var.ts — turns a signer colour into the --c custom property
src/app/(staff)/documents/esigning/new/_components/load-pdf-document.ts — Load pdf document
src/app/(staff)/documents/esigning/new/_components/render-pdf-page.ts — Render pdf page
src/app/(staff)/documents/esigning/new/_components/save-signers-step.ts — Saves the signers and CC copies of step 2
src/app/(staff)/documents/esigning/new/_components/use-delete-field.ts — deletes the selected field with an Undo toast
src/app/(staff)/documents/esigning/new/_components/use-field-keys.ts — the keys of step 3: undo, redo, duplicate, nudge, delete, disarm and deselect
src/app/(staff)/documents/esigning/new/_components/use-full-screen-lock.ts — locks body scroll and hides Ask Score while the full screen page is open
src/app/(staff)/documents/esigning/new/_components/use-page-file-drop.test.ts — Tests which drops anywhere on the page are taken
src/app/(staff)/documents/esigning/new/_components/use-page-file-drop.ts — takes files dropped anywhere on the page, so the browser never opens them
src/app/(staff)/documents/esigning/new/_components/use-pinned-signers.test.ts — Tests loading, pinning, unpinning, refusals, double presses and reloading in place
src/app/(staff)/documents/esigning/new/_components/use-pinned-signers.ts — the workspace's pinned signers on step 2, with the company's emails, pin and unpin
src/app/(staff)/documents/esigning/new/_components/use-report-pending.ts — tells the wizard while something is typed in a form but not added yet
src/app/(staff)/documents/esigning/new/_components/use-save-and-exit.test.ts — Tests that Save & Exit saves every changed part, then leaves, and stays on a failure
src/app/(staff)/documents/esigning/new/_components/use-save-and-exit.ts — Save & Exit: saves title, signers, fields and delivery where changed, or a draft for a picked company, then leaves; a failure stays on the page; never to the draft's own page
src/app/(staff)/documents/esigning/new/_components/use-sharepoint-search.test.ts — Tests that typing waits and a page change does not search again
src/app/(staff)/documents/esigning/new/_components/use-sharepoint-search.ts — searches the chosen SharePoint folder as the person types and pages the matches held, ignoring late answers
src/app/(staff)/documents/esigning/new/_components/use-signer-email-companies.test.ts — Tests when that is asked
src/app/(staff)/documents/esigning/new/_components/use-signer-email-companies.ts — the other company each signer's email is kept for, for the signer rows
src/app/(staff)/documents/esigning/new/_components/use-step-delivery.ts — who gets each document (step 4) and the send from step 5, which cannot run twice; the envelope page is opened with sent=1
src/app/(staff)/documents/esigning/new/_components/use-step-documents.ts — step 1 changes: add, remove, re-order and move documents, upload progress and the company question
src/app/(staff)/documents/esigning/new/_components/use-step-fields.ts — step 3 field changes, checks, auto-place (saves first; no edits while it runs; returns the result line), undo and redo, and save
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls-company.test.tsx — Tests the company question, cleared ids, taking on a document's company and the typed title
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls-saving.test.tsx — Tests titles typed during uploads, refused and unsent saves, page resets and unsaved warnings
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls.ts — Composes the step hooks over one wizard state; tracks unsaved work, the last save time and typed-but-not-added forms, saves on every move between steps (a refused part opens the step that holds it), queues title saves (nothing moves on or is sent while one is refused), and frees the buttons with a message when an action cannot be sent
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls.test.tsx — Tests the resume address, a title save, several uploads, leaving during them, failure lines and the stepper while busy
src/app/(staff)/documents/esigning/new/_components/wizard-controls.ts — controls type: state, problems, warnings, saved and unsaved flags, the Always CC list, field undo and redo and the step actions
src/app/(staff)/documents/esigning/new/_components/SourceSeg.tsx — source tab list: vault, generated, SharePoint (disabled with its reason while SharePoint is off), upload; arrow keys, Home and End
src/app/(staff)/documents/esigning/new/_components/SourceSeg.test.tsx — Tests the SharePoint tab's disabled state and the tab list's keyboard behaviour
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls-title.test.tsx — a title save has its own flag and shows its error
src/app/(staff)/documents/esigning/new/_components/DraftSavedNote.tsx — the saved note on the floating bar: saving, Draft saved with the Singapore time, not saved yet or Not saved
src/app/(staff)/documents/esigning/new/_components/EnvelopeDocRow.test.tsx — Tests the Up and Down buttons, their arrow icons, labels and disabled ends
src/app/(staff)/documents/esigning/new/_components/DraftSavedNote.test.tsx — tests for DraftSavedNote
src/app/(staff)/documents/esigning/new/_components/wizard-store.ts — the shared state the step hooks read and write (types only)
src/app/(staff)/documents/esigning/new/_components/PageThumb.tsx — one page thumbnail drawn from the PDF when near view, with its fields marked; press retries a failed one
src/app/(staff)/documents/esigning/new/_components/PageThumb.test.tsx — Tests the thumbnail's label, current mark and field marks
src/app/(staff)/documents/esigning/new/_components/PlacingNote.tsx — says which field the next click places, and for whom, with Stop
src/app/(staff)/documents/esigning/new/_components/PlacingNote.test.tsx — Tests the placing note
src/app/(staff)/documents/esigning/new/_components/PreviewPage.tsx — one page with its fields, fitted whole inside a box of fixed shape
src/app/(staff)/documents/esigning/new/_components/PreviewPage.test.tsx — Tests that a preview shows one page's fields, read only
src/app/(staff)/documents/esigning/new/_components/ReviewPreview.tsx — step 5: one document's preview with page turning, a larger view and Edit fields
src/app/(staff)/documents/esigning/new/_components/ReviewPreview.test.tsx — Tests a preview's page, counts, copy rule and buttons
src/app/(staff)/documents/esigning/new/_components/StepFields.notice.test.tsx — Tests that undo and redo, by button or key, clear the auto-place result line
src/app/(staff)/documents/esigning/new/_components/StepFields.signer.test.tsx — Tests that choosing a signer never changes a placed field, and that nothing is placed once disarmed
src/app/(staff)/documents/esigning/new/_components/StepDelivery.test.tsx — Tests that step 4 holds the per-document copies and the CC panel with Add CC recipient and Remove
src/app/(staff)/documents/esigning/new/_components/FieldToolsCard.test.tsx — Tests each signer's field count, and Auto-place above the tools with its result
src/app/(staff)/documents/esigning/new/_components/FieldToolsNotes.test.tsx — Tests the overlap and problem lines, and that no empty card is drawn
src/app/(staff)/documents/esigning/new/_components/UndoRedoButtons.tsx — the Undo, Redo and Stop buttons of step 3
src/app/(staff)/documents/esigning/new/_components/UndoRedoButtons.test.tsx — Tests when Undo, Redo and Stop are on
src/app/(staff)/documents/esigning/new/_components/FieldViewCard.tsx — the right column's card for the current document: name, Full screen and zoom
src/app/(staff)/documents/esigning/new/_components/FieldViewCard.test.tsx — Tests the document card's controls
src/app/(staff)/documents/esigning/new/_components/KeyboardShortcuts.tsx — the closed list of step 3's keyboard shortcuts
src/app/(staff)/documents/esigning/new/_components/KeyboardShortcuts.test.tsx — Tests that the shortcuts are listed and closed by default
src/app/(staff)/documents/esigning/new/_components/SignatureBlocksCard.test.tsx — Tests that the card names each block's person, document and page, and that a choice places a field on each of its lines
src/app/(staff)/documents/esigning/new/_components/SignatureBlocksCard.tsx — "Who signs here?" on step 3: the signature blocks no signer matches, each with a choice of signer that places its fields
src/app/(staff)/documents/esigning/new/_lib/documents-without-signature.ts — the documents that have no signature field of a current signer
src/app/(staff)/documents/esigning/new/_lib/document-hashes.ts — The fingerprint of each document as the page got it, sent along with a save or a send
src/app/(staff)/documents/esigning/new/_lib/documents-without-signature.test.ts — Tests which documents count as missing a signature
src/app/(staff)/documents/esigning/new/_lib/signing-tabs.ts — The tabs of Place fields: orange until the document has a signature field, then green; one to read needs none
src/app/(staff)/documents/esigning/new/_lib/signing-tabs.test.ts — Tests when a document's tab is orange, green or neither
src/app/(staff)/documents/esigning/new/_components/WizardColumns.test.tsx — Tests the main stack before the side stack, one row, side cards stacked with nothing between, no placeholder
src/app/(staff)/documents/esigning/new/_components/WizardColumns.tsx — A wizard step's two independent columns: the main stack and the side stack, never rows of paired cards
src/app/(staff)/documents/esigning/new/_components/ZoomControls.tsx — zoom out, zoom in and fit width, for both views of step 3
src/app/(staff)/documents/esigning/new/_components/ZoomControls.test.tsx — Tests the zoom buttons at fit and at both ends
src/app/(staff)/documents/esigning/new/_components/use-field-history.ts — the field undo history of step 3; one step per finished edit
src/app/(staff)/documents/esigning/new/_components/use-field-history.test.ts — Tests undo, redo, a drag as one step and reset
src/app/(staff)/documents/esigning/new/_components/use-near-view.ts — true once an element has come near the screen
src/app/(staff)/documents/esigning/new/_components/use-officer-people.test.ts — Tests loading the company's people and reloading them after a contact changed
src/app/(staff)/documents/esigning/new/_components/use-officer-people.ts — loads the company's people for step 2, and reloads them after a contact changed
src/app/(staff)/documents/esigning/new/_components/use-same-signers.ts — the question "Same person?" on step 2: a yes makes two signers one, Undo makes them two again
src/app/(staff)/documents/esigning/new/_components/use-near-view.test.ts — Tests use near view
src/app/(staff)/documents/esigning/new/_components/use-wizard-controls-send.test.tsx — Tests sending once, a failed send, undo and redo (also after Auto-place), and that Auto-place saves the fields first, through the wizard controls

## src/app/(staff)/documents/esigning/new/_data
src/app/(staff)/documents/esigning/new/_data/load-document-companies.ts — the company of each vault or generated document in an envelope
src/app/(staff)/documents/esigning/new/_data/load-document-pickers.test.ts — Tests the always-CC addresses, whether an AI connector is set up, the completion copy, download links, linked folder names and library, and who may save signers, link folders, pin and set Always CC
src/app/(staff)/documents/esigning/new/_data/load-document-pickers.ts — the companies, always-CC addresses and linked folders the wizard starts with, whether the person may change that list or be mailed a completion copy, whether download links are available, whether an AI connector is set up, what else they may do, and who is signed in; whether several AI connectors need a default
src/app/(staff)/documents/esigning/new/_data/load-envelope-view.ts — fills sourceId, address, contactId, officerId and each document's company from getEnvelope
src/app/(staff)/documents/esigning/new/_data/load-prefill-company.ts — the company named in ?company= (readable, live; default or UUID id) so the wizard opens with it filled in
src/app/(staff)/documents/esigning/new/_data/load-placed-fields.ts — The boxes the server has just put on a document's signature blocks, for the wizard to add to the ones it shows
src/app/(staff)/documents/esigning/new/_data/load-signature-blocks.ts — The signature blocks that wait for a signer, as the wizard shows them

## src/app/(staff)/documents/esigning/new/_lib
src/app/(staff)/documents/esigning/new/_lib/access-code.ts — whether signers need a one-time code
src/app/(staff)/documents/esigning/new/_lib/add-manual-signer.test.ts — Tests adding Someone else: refusal first, then the save, then the add
src/app/(staff)/documents/esigning/new/_lib/add-manual-signer.ts — adds "Someone else" as a signer: refusal first, then the Contacts save, then the add
src/app/(staff)/documents/esigning/new/_lib/add-signer.test.ts — Tests for add signer
src/app/(staff)/documents/esigning/new/_lib/add-signer.ts — adds a signer unless that person is already listed
src/app/(staff)/documents/esigning/new/_lib/apply-saved-recipient-ids.test.ts — Tests for apply saved recipient ids
src/app/(staff)/documents/esigning/new/_lib/apply-saved-recipient-ids.ts — writes saved ids back into state
src/app/(staff)/documents/esigning/new/_lib/can-open-step.ts — which steps may be opened
src/app/(staff)/documents/esigning/new/_lib/clamp-rect.ts — keeps a box on the page at minimum size
src/app/(staff)/documents/esigning/new/_lib/default-title.test.ts — Tests for default title
src/app/(staff)/documents/esigning/new/_lib/default-title.ts — envelope title from the first document
src/app/(staff)/documents/esigning/new/_lib/default-wording.ts — default email subject and message
src/app/(staff)/documents/esigning/new/_lib/delivery-inputs.test.ts — regression test that the delivery payload passes the service schema
src/app/(staff)/documents/esigning/new/_lib/delivery-inputs.ts — delivery as the service takes it: expiry as days, or the fixed date of an older draft
src/app/(staff)/documents/esigning/new/_lib/documents-of-other-companies.test.ts — Tests which documents count as another company's
src/app/(staff)/documents/esigning/new/_lib/documents-of-other-companies.ts — the envelope documents that belong to a company other than the one given
src/app/(staff)/documents/esigning/new/_lib/envelope-file-url.ts — URL of a document's original PDF
src/app/(staff)/documents/esigning/new/_lib/envelope-view-data.ts — envelope view types the wizard reads
src/app/(staff)/documents/esigning/new/_lib/field-inputs.ts — fields as the save takes them
src/app/(staff)/documents/esigning/new/_lib/field-kind-of.ts — stored field type to the four wizard kinds
src/app/(staff)/documents/esigning/new/_lib/field-key-action.test.ts — Tests for field key action
src/app/(staff)/documents/esigning/new/_lib/field-key-action.ts — what a key press does on step 3
src/app/(staff)/documents/esigning/new/_lib/field-preset-for.test.ts — Tests for field preset for
src/app/(staff)/documents/esigning/new/_lib/field-preset-for.ts — preset for a field kind
src/app/(staff)/documents/esigning/new/_lib/find-same-signer.test.ts — Tests how a person already in the signer list is recognised, shared names included
src/app/(staff)/documents/esigning/new/_lib/find-same-signer.ts — the signer already listed for a person: by contact, officer record or email, never by name
src/app/(staff)/documents/generate/_components/DraftWorkflowDesk.test.tsx — Tests the names of the tabs, and that a half-made envelope is gone on with and no second one is offered
src/app/(staff)/documents/esigning/new/_lib/first-open-step.test.ts — Tests which step a saved draft reopens on
src/app/(staff)/documents/esigning/new/_lib/generated-blocked-reason.test.ts — Tests for generated blocked reason
src/app/(staff)/documents/esigning/new/_lib/generated-blocked-reason.ts — Why a generated document cannot be added yet (not finalised)
src/app/(staff)/documents/esigning/new/_lib/field-presets.ts — six field tools with mockup sizes
src/app/(staff)/documents/esigning/new/_lib/field-summary.test.ts — Tests for field summary
src/app/(staff)/documents/esigning/new/_lib/field-summary.ts — "Signature for <signer>" text
src/app/(staff)/documents/esigning/new/_lib/field-rect.ts — box as page fractions
src/app/(staff)/documents/esigning/new/_lib/find-prefill.test.ts — Tests for find prefill
src/app/(staff)/documents/esigning/new/_lib/find-prefill.ts — finds the ?doc= or ?generated= document
src/app/(staff)/documents/esigning/new/_lib/first-open-step.ts — the step a saved draft reopens on: the first still needing work
src/app/(staff)/documents/esigning/new/_lib/guard-action.ts — runs a wizard action and reports a throw, passing Next's redirects on
src/app/(staff)/documents/esigning/new/_lib/is-own-email.ts — whether an email is the signed-in person's own
src/app/(staff)/documents/esigning/new/_lib/move-document.test.ts — Tests moving a document in the order
src/app/(staff)/documents/esigning/new/_lib/move-document.ts — the documents with one moved to another position
src/app/(staff)/documents/esigning/new/_lib/move-signer.test.ts — Tests moving a signer earlier or later
src/app/(staff)/documents/esigning/new/_lib/move-signer.ts — moves a signer one place earlier or later
src/app/(staff)/documents/esigning/new/_lib/not-saved-note.test.ts — Tests what is said when the Contacts save failed
src/app/(staff)/documents/esigning/new/_lib/not-saved-note.ts — what to say when the person was added but not saved to Contacts
src/app/(staff)/documents/esigning/new/_lib/prefill-blocked-reason.test.ts — Tests for prefill blocked reason
src/app/(staff)/documents/esigning/new/_lib/prefill-blocked-reason.ts — Why the document named in the link cannot start an envelope yet
src/app/(staff)/documents/esigning/new/_lib/initial-wizard-state.ts — blank wizard with the defaults (manual link, link only, no expiry, no reminders) and the always-CC addresses
src/app/(staff)/documents/esigning/new/_lib/save-signer-edit.test.ts — Tests saving an edited signer to Contacts
src/app/(staff)/documents/esigning/new/_lib/save-signer-edit.ts — saves an edited signer to Contacts: updates the linked contact, or creates or finds one
src/app/(staff)/documents/esigning/new/_lib/sharepoint-file-url.ts — the preview address of a SharePoint PDF
src/app/(staff)/documents/esigning/new/_lib/should-take-drop.test.ts — Tests which page drags are taken as uploads
src/app/(staff)/documents/esigning/new/_lib/should-take-drop.ts — whether a page drag is a file upload nothing else handled
src/app/(staff)/documents/esigning/new/_lib/signer-contact-result.test.ts — Tests what is said after saving a signer to Contacts
src/app/(staff)/documents/esigning/new/_lib/signer-contact-result.ts — what to say after saving a signer to Contacts
src/app/(staff)/documents/esigning/new/_lib/signer-edit-context.ts — what the signer edit form needs from step 2
src/app/(staff)/documents/esigning/new/_lib/signer-email-problem.test.ts — Tests which typed signer emails are refused, and the longest one taken
src/app/(staff)/documents/esigning/new/_lib/signer-email-problem.ts — why a typed signer email is not taken: too long for Contacts, or not an address the server accepts
src/app/(staff)/documents/esigning/new/_lib/split-new-signers.test.ts — Tests adding several people at once, shared names and emails
src/app/(staff)/documents/esigning/new/_lib/split-new-signers.ts — several people at once: who can be added, and a line for each left out
src/app/(staff)/documents/esigning/new/_lib/unsaved-parts.test.ts — Tests what counts as unsaved in the wizard
src/app/(staff)/documents/esigning/new/_lib/unsaved-parts.ts — which parts of the wizard differ from what the server last had
src/app/(staff)/documents/esigning/new/_lib/why-not-signer.ts — why a person cannot be added as a signer, in words for the screen
src/app/(staff)/documents/esigning/new/_lib/with-default-wording.test.ts — Tests the blank subject and message are filled and typed wording is kept
src/app/(staff)/documents/esigning/new/_lib/with-default-wording.ts — Fills a blank subject and message before a move to delivery or review saves them
src/app/(staff)/documents/esigning/new/_lib/wizard-nav-for.test.ts — Tests each step's Back, primary button and reason
src/app/(staff)/documents/esigning/new/_lib/wizard-nav-for.ts — the Back target, primary button words (full and phone) and why-not reason for each step
src/app/(staff)/documents/esigning/new/_lib/wizard-resume-href.test.ts — Tests for wizardResumeHref
src/app/(staff)/documents/esigning/new/_lib/wizard-resume-href.ts — the address that reopens a draft, keeping ?back=
src/app/(staff)/documents/esigning/new/_lib/esigning-list-href.ts — where the wizard returns when it was not opened from another page
src/app/(staff)/documents/esigning/new/_lib/initials-of.test.ts — Tests for initials of
src/app/(staff)/documents/esigning/new/_lib/initials-of.ts — initials, skipping honorifics
src/app/(staff)/documents/esigning/new/_lib/local-id.ts — temporary id for unsaved signers
src/app/(staff)/documents/esigning/new/_lib/move-rect.test.ts — Tests for move rect
src/app/(staff)/documents/esigning/new/_lib/move-rect.ts — moves a box, keeps it on the page
src/app/(staff)/documents/esigning/new/_lib/order-choice.ts — stored signing order to the wizard word
src/app/(staff)/documents/esigning/new/_lib/payload-inputs.ts — recipients as the saves take them
src/app/(staff)/documents/esigning/new/_lib/picked-document.ts — a document picked on step 1
src/app/(staff)/documents/esigning/new/_lib/picker-types.ts — step 1 picker types and what the wizard loads with them; the signed-in person
src/app/(staff)/documents/esigning/new/_lib/place-field.ts — new field for a click
src/app/(staff)/documents/esigning/new/_lib/place-rect.test.ts — Tests for place rect
src/app/(staff)/documents/esigning/new/_lib/place-rect.ts — centres a new box on a click
src/app/(staff)/documents/esigning/new/_lib/remove-field.ts — removes a field
src/app/(staff)/documents/esigning/new/_lib/restore-deleted-field.test.ts — Tests for restore deleted field
src/app/(staff)/documents/esigning/new/_lib/restore-deleted-field.ts — the Undo after Delete, from the current state: skipped when the step, document or signer is gone
src/app/(staff)/documents/esigning/new/_lib/restore-field.test.ts — Tests for restore field
src/app/(staff)/documents/esigning/new/_lib/restore-field.ts — puts a deleted field back (Undo)
src/app/(staff)/documents/esigning/new/_lib/remove-signer.ts — removes a signer and their fields
src/app/(staff)/documents/esigning/new/_lib/merge-same-signers.ts — two signers who are one person become one, who signs for both
src/app/(staff)/documents/esigning/new/_lib/merge-same-signers.test.ts — property test of merging two signers and of its Undo
src/app/(staff)/documents/esigning/new/_lib/part-same-signers.ts — Undo of merge-same-signers, on the signers and fields as they are by now
src/app/(staff)/documents/esigning/new/_lib/without-block-fields.ts — the fields without those on the lines of one signature block
src/app/(staff)/documents/esigning/new/_lib/without-block-fields.test.ts — Tests whose fields go when somebody else is chosen for a block
src/app/(staff)/documents/esigning/new/_lib/replace-field.ts — changes one field
src/app/(staff)/documents/esigning/new/_lib/resize-rect.test.ts — Tests for resize rect
src/app/(staff)/documents/esigning/new/_lib/resize-rect.ts — resizes a field by dragging one corner
src/app/(staff)/documents/esigning/new/_lib/set-signer-group.ts — sets a signer's group
src/app/(staff)/documents/esigning/new/_lib/signature-gaps.test.ts — Tests for signature gaps
src/app/(staff)/documents/esigning/new/_lib/signature-gaps.ts — a sentence for each signer and each document still without a signature field
src/app/(staff)/documents/esigning/new/_lib/source-tab-for-key.ts — the tab an arrow, Home or End key moves to in the source tab list
src/app/(staff)/documents/esigning/new/_lib/source-tab-for-key.test.ts — Tests the tab list's key handling
src/app/(staff)/documents/esigning/new/_lib/upload-files-in-turn.ts — adds several PDFs one after the other to the same draft until told to stop, reporting progress and returning a line per failure
src/app/(staff)/documents/esigning/new/_lib/upload-files-in-turn.test.ts — Tests that one bad file does not stop the others or lose the draft, and that stopping sends no more
src/app/(staff)/documents/esigning/new/_lib/signer-colour.test.ts — Tests for signer colour
src/app/(staff)/documents/esigning/new/_lib/signer-colour.ts — signer colour by position
src/app/(staff)/documents/esigning/new/_lib/signer-colours.ts — the mockup's six signer colours
src/app/(staff)/documents/esigning/new/_lib/signer-from-recipient.ts — saved signer as the wizard keeps it
src/app/(staff)/documents/esigning/new/_lib/signer-source-types.ts — a picker signer, with the posts and officer records of one person
src/app/(staff)/documents/esigning/new/_lib/signing-order-input.ts — signing order as the service takes it
src/app/(staff)/documents/esigning/new/_lib/source-label.ts — how a document's source reads
src/app/(staff)/documents/esigning/new/_lib/strip-extension.ts — file name without extension
src/app/(staff)/documents/esigning/new/_lib/toolbar-placement.test.ts — Tests for toolbar placement
src/app/(staff)/documents/esigning/new/_lib/toolbar-placement.ts — above/below/inside placement of the field toolbar with its left edge clamped to the page
src/app/(staff)/documents/esigning/new/_lib/step-zoom.test.ts — Tests for step zoom
src/app/(staff)/documents/esigning/new/_lib/step-zoom.ts — one step of zoom, between half the fitted width and 3x
src/app/(staff)/documents/esigning/new/_lib/to-fraction.test.ts — Tests for to fraction
src/app/(staff)/documents/esigning/new/_lib/to-fraction.ts — pixels to a page fraction
src/app/(staff)/documents/esigning/new/_lib/to-wizard-fields.ts — stored fields to wizard fields
src/app/(staff)/documents/esigning/new/_lib/to-wizard-fields.test.ts — Tests that a field's name and required choice survive resume and new placement.
src/app/(staff)/documents/esigning/new/_lib/change-field-kind.ts — What changes when a placed field gets another type.
src/app/(staff)/documents/esigning/new/_lib/change-field-kind.test.ts — Tests that a new type is required and drops the old default name.
src/app/(staff)/documents/esigning/new/_lib/to-wizard-state.ts — resumes a saved envelope into wizard state
src/app/(staff)/documents/esigning/new/_lib/zoom-reducer.test.ts — Tests for zoom reducer
src/app/(staff)/documents/esigning/new/_lib/zoom-reducer.ts — zoom in, out or back to fit width
src/app/(staff)/documents/esigning/new/_lib/changed-field.ts — which field an undo or redo changed, so the view can go to it
src/app/(staff)/documents/esigning/new/_lib/changed-field.test.ts — Tests changed field
src/app/(staff)/documents/esigning/new/_lib/copy-field-to-all-pages.ts — the copies that put one field on every other page of its document
src/app/(staff)/documents/esigning/new/_lib/copy-field-to-all-pages.test.ts — Tests copy field to all pages
src/app/(staff)/documents/esigning/new/_lib/duplicate-field.ts — a copy of a placed field in the nearest spot clear of the other fields
src/app/(staff)/documents/esigning/new/_lib/duplicate-field.test.ts — Tests duplicate field
src/app/(staff)/documents/esigning/new/_lib/field-edits.ts — the edits of step 3: place, change, duplicate, copy to all pages and nudge
src/app/(staff)/documents/esigning/new/_lib/field-edits.test.ts — Tests field edits
src/app/(staff)/documents/esigning/new/_lib/fit-page-width.ts — how wide to draw a page so all of it fits a preview box
src/app/(staff)/documents/esigning/new/_lib/fit-page-width.test.ts — Tests fit page width
src/app/(staff)/documents/esigning/new/_lib/focus-when-shown.ts — scrolls to and focuses an element once the next step has drawn it
src/app/(staff)/documents/esigning/new/_lib/focus-when-shown.test.ts — Tests focus when shown
src/app/(staff)/documents/esigning/new/_lib/overlap-notes.ts — one line for each page where fields overlap
src/app/(staff)/documents/esigning/new/_lib/overlap-notes.test.ts — Tests overlap notes
src/app/(staff)/documents/esigning/new/_lib/overlapping-fields.ts — the placed fields that overlap another on their page
src/app/(staff)/documents/esigning/new/_lib/overlapping-fields.test.ts — Tests overlapping fields
src/app/(staff)/documents/esigning/new/_lib/page-marks.ts — where each page has fields, in the signer's colour, for the thumbnails
src/app/(staff)/documents/esigning/new/_lib/page-marks.test.ts — Tests page marks
src/app/(staff)/documents/esigning/new/_lib/problem-target.ts — which step and place fixes a problem that stops sending
src/app/(staff)/documents/esigning/new/_lib/send-verdict.ts — What the last step says of an envelope with nothing to fix: ready, or worth a look first
src/app/(staff)/documents/esigning/new/_lib/problem-target.test.ts — Tests problem target
src/app/(staff)/documents/esigning/new/_lib/record-field-edit.ts — adds one field edit to the history and drops the redo list
src/app/(staff)/documents/esigning/new/_lib/record-field-edit.test.ts — Tests record field edit
src/app/(staff)/documents/esigning/new/_lib/redo-field-edit.ts — steps one undone field edit forward again
src/app/(staff)/documents/esigning/new/_lib/redo-field-edit.test.ts — Tests redo field edit
src/app/(staff)/documents/esigning/new/_lib/signer-field-summary.ts — how many fields a signer has and whether one is a signature
src/app/(staff)/documents/esigning/new/_lib/signer-field-summary.test.ts — Tests signer field summary
src/app/(staff)/documents/esigning/new/_lib/signer-readiness.ts — what a signer still lacks before sending
src/app/(staff)/documents/esigning/new/_lib/signer-readiness.test.ts — Tests signer readiness
src/app/(staff)/documents/esigning/new/_lib/undo-field-edit.ts — steps one field edit back
src/app/(staff)/documents/esigning/new/_lib/undo-field-edit.test.ts — Tests undo field edit
src/app/(staff)/documents/esigning/new/_lib/field-history.ts — the undo and redo lists of step 3: type, empty value and limit
src/app/(staff)/documents/esigning/new/_lib/wizard-schemas.ts — zod schemas for action inputs
src/app/(staff)/documents/esigning/new/_lib/title-saver.ts — saves a draft's title one at a time, answering whether the last one given was stored
src/app/(staff)/documents/esigning/new/_lib/title-saver.test.ts — overlapping and failed title saves, and the saved note afterwards
src/app/(staff)/documents/esigning/new/_lib/wizard-types.ts — wizard state shapes
src/app/(staff)/documents/esigning/new/_lib/cc-email-problem.ts — what is wrong with a CC address, typed or from a contact, or null
src/app/(staff)/documents/esigning/new/_lib/cc-email-problem.test.ts — tests for ccEmailProblem
src/app/(staff)/documents/esigning/new/_lib/draft-save-status.ts — where the new envelope draft stands: none, saving, saved, changed since the last save, or refused
src/app/(staff)/documents/esigning/new/_lib/draft-save-status.test.ts — Tests the five states of the saved note
src/app/(staff)/documents/esigning/new/_lib/current-problems.ts — The wizard problem list, with the email rules following the settings on screen
src/app/(staff)/documents/esigning/new/_lib/current-problems.test.ts — Tests for the problem list following the settings on screen
src/app/(staff)/documents/esigning/new/_lib/free-field-rect.test.ts — Tests picking a clear spot on the page
src/app/(staff)/documents/esigning/new/_lib/free-field-rect.ts — The first offered spot that is on the page and clear of every field there, with a small gap
src/app/(staff)/documents/esigning/new/_lib/keep-field-keys.test.ts — Tests that unchanged fields keep their keys and order after a reload from the server
src/app/(staff)/documents/esigning/new/_lib/keep-field-keys.ts — Gives fields that did not change their old keys and order when the saved list comes back
src/app/(staff)/documents/esigning/new/_lib/link-mode-emails.ts — The emails that still go out when staff share links, the sender's own copy included when they have an address
src/app/(staff)/documents/esigning/new/_lib/link-mode-emails.test.ts — Tests for the emails listed for shared links
src/app/(staff)/documents/esigning/new/_lib/rects-overlap.test.ts — Tests when two boxes overlap
src/app/(staff)/documents/esigning/new/_lib/rects-overlap.ts — Whether two boxes on a page cover some of the same ground; touching edges do not count
src/app/(staff)/documents/esigning/new/_lib/signature-block-fields.ts — The fields a signature block gets once a person has said who signs it, one on each of its lines (WizardSignatureBlock)

## src/app/(staff)/documents/esigning/new/actions
src/app/(staff)/documents/esigning/new/actions/add-document-action.ts — server action: adds a vault or generated document, starting the draft with the typed title if needed
src/app/(staff)/documents/esigning/new/actions/auto-place-action.ts — auto-places signature fields (AI, else the standard placement), returns the fields and the result line
src/app/(staff)/documents/esigning/new/actions/contact-signer-source.ts — a contact as a signer, with the company's email when there is one
src/app/(staff)/documents/esigning/new/actions/discard-fresh-draft.ts — Takes back a draft created by a refused first document
src/app/(staff)/documents/esigning/new/actions/discard-fresh-draft.test.ts — Tests for discard fresh draft
src/app/(staff)/documents/esigning/new/actions/ensure-draft.ts — creates the draft with default delivery
src/app/(staff)/documents/esigning/new/actions/list-pinned-signers-action.ts — server action: the pinned signers, shaped as picker people
src/app/(staff)/documents/esigning/new/actions/list-signer-email-companies-action.ts — server action: which signers have an email kept for another company
src/app/(staff)/documents/esigning/new/actions/load-signer-sources-action.test.ts — Tests that a person added while the officers are being read does not break the list
src/app/(staff)/documents/esigning/new/actions/load-signer-sources-action.ts — The people the signer picker offers: current officers of the company, one row a person (without their contact's email for someone without contacts read), and contacts matching the search text from two characters
src/app/(staff)/documents/esigning/new/actions/officer-person-source.test.ts — Tests merging one person's posts into one picker row
src/app/(staff)/documents/esigning/new/actions/officer-person-source.ts — one person holding several posts as one picker row: posts, officer ids, contact and email
src/app/(staff)/documents/esigning/new/actions/officer-signer-source.ts — an officer as a signer: the company's email from a contact that can be read, marked when the officer is a company or the toggle starts off
src/app/(staff)/documents/esigning/new/actions/pin-signer-action.ts — server action: pins a contact as a quick signer
src/app/(staff)/documents/esigning/new/actions/officer-signer-source.test.ts — Tests an officer as a signer: company, unticked and unreadable contact
src/app/(staff)/documents/esigning/new/actions/read-upload-file.ts — reads and checks an uploaded PDF
src/app/(staff)/documents/esigning/new/actions/remove-document-action.ts — Takes a document out of a draft envelope
src/app/(staff)/documents/esigning/new/actions/save-delivery-action.ts — saves step 4 delivery and recipients
src/app/(staff)/documents/esigning/new/actions/save-fields-action.ts — saves fields, returns validation problems and warnings
src/app/(staff)/documents/esigning/new/actions/save-recipients-core.ts — writes signers and CC to the service
src/app/(staff)/documents/esigning/new/actions/save-signer-contact-action.ts — server action: saves a new signer to Contacts
src/app/(staff)/documents/esigning/new/actions/save-signers-action.ts — saves step 2 signers and CC
src/app/(staff)/documents/esigning/new/actions/save-title-draft-action.ts — server action: starts a draft from a title typed before any document
src/app/(staff)/documents/esigning/new/actions/search-sharepoint-folder-action.ts — server action: searches PDFs in the chosen SharePoint folder and below
src/app/(staff)/documents/esigning/new/actions/send-envelope-action.ts — server action: checks and sends the envelope
src/app/(staff)/documents/esigning/new/actions/send-problem.ts — a send problem as the page shows it
src/app/(staff)/documents/esigning/new/actions/set-always-cc-action.test.ts — Tests the Always CC action returns the stored list, refreshes Setup and passes a refusal on
src/app/(staff)/documents/esigning/new/actions/set-always-cc-action.ts — Puts one address on or off the workspace Always CC list from the wizard and returns the stored list
src/app/(staff)/documents/esigning/new/actions/set-document-order-action.ts — server action: saves the order of a draft's documents
src/app/(staff)/documents/esigning/new/actions/set-document-visibility-action.ts — server action saving a document's copy visibility
src/app/(staff)/documents/esigning/new/actions/unpin-signer-action.ts — server action: takes a contact off the quick signers
src/app/(staff)/documents/esigning/new/actions/update-draft-company-action.ts — server action changing a draft's company, returning the signer links it cleared
src/app/(staff)/documents/esigning/new/actions/update-signer-contact-action.ts — saves a signer's name and email to the linked contact
src/app/(staff)/documents/esigning/new/actions/upload-document-action.ts — server action: adds an uploaded PDF, starting the draft with the typed title if needed
src/app/(staff)/documents/esigning/new/actions/upload-limits.ts — 25 MB limit and allowed upload types
src/app/(staff)/documents/esigning/new/actions/validate-envelope-action.ts — Server action that lists the problems that would stop the envelope from being sent, and the warnings that would not
src/app/(staff)/documents/esigning/new/actions/validate-envelope-action.test.ts — Tests that the send check actions pass the warnings through

## src/app/(staff)/documents/esigning/new/sharepoint-file
src/app/(staff)/documents/esigning/new/sharepoint-file/route.ts — shows one SharePoint PDF inline after the same folder, PDF and size checks as adding it

## src/app/(staff)/documents/forms
src/app/(staff)/documents/forms/page.tsx — Forms list: search, sort, status tabs, a card per form with its menu (50 a page) and the new-form panel
src/app/(staff)/documents/forms/page.test.tsx — Tests forms list paging
src/app/(staff)/documents/forms/_lib/forms-list-href.ts — The forms list link with search, status and sort
src/app/(staff)/documents/forms/_lib/insert-name-at.test.ts — Tests putting a name into a file name pattern
src/app/(staff)/documents/forms/_lib/insert-name-at.ts — puts a `[name]` into a file name box at the cursor
src/app/(staff)/documents/forms/_lib/forms-list-href.test.ts — Tests for formsListHref

## src/app/(staff)/documents/forms/[id]
src/app/(staff)/documents/forms/[id]/page.back.test.tsx — Tests Back on the form page
src/app/(staff)/documents/forms/[id]/page.tsx — Form detail: overview stats, the public link card and latest responses; the filtered and paged responses list with bulk actions; saved drafts, sorted and paged; and the settings cards

## src/app/(staff)/documents/forms/[id]/_components
src/app/(staff)/documents/forms/[id]/_components/DeleteResponsesDialog.tsx — Deletes the ticked responses after a required reason
src/app/(staff)/documents/forms/[id]/_components/EditSettingsButton.tsx — Edit settings dialog
src/app/(staff)/documents/forms/[id]/_components/ExportResponsesDialog.test.tsx — Tests for ExportResponsesDialog
src/app/(staff)/documents/forms/[id]/_components/ExportResponsesDialog.tsx — Chooses what the Excel export holds
src/app/(staff)/documents/forms/[id]/_components/FormDraftsTable.tsx — Saved drafts table (order set by the page) with a row menu to extend or delete
src/app/(staff)/documents/forms/[id]/_components/FormOverviewStats.tsx — Overview stat row
src/app/(staff)/documents/forms/[id]/_components/FormPublicLinkCard.tsx — Public link card
src/app/(staff)/documents/forms/[id]/_components/FormResponsesTable.test.tsx — Tests: The dialogs post to server actions, which need the database; they are not used when rendering the table.
src/app/(staff)/documents/forms/[id]/_components/FormResponsesTable.tsx — The responses table: answer columns in the saved order, files and tags, tick boxes with bulk export and delete (no sort headers: the list is paged on the server)
src/app/(staff)/documents/forms/[id]/_components/FormSettingsForm.tsx — Edits name, description and tags
src/app/(staff)/documents/forms/[id]/_components/FormSettingsSection.tsx — Settings tab's first card: facts about the form and Edit settings for name, description and tags
src/app/(staff)/documents/forms/[id]/_components/FormSettingsSummary.tsx — Facts about the form, including how long drafts are kept
src/app/(staff)/documents/forms/[id]/_components/FormStatusButton.test.tsx — Test: Publish, Publish changes and Unarchive labels
src/app/(staff)/documents/forms/[id]/_components/FormStatusButton.tsx — Publish, Publish changes or Unarchive, with Unpublish, Archive and Delete behind a "…" menu
src/app/(staff)/documents/forms/[id]/_components/ResponseAttachmentsDialog.test.tsx — Tests for ResponseAttachmentsDialog
src/app/(staff)/documents/forms/[id]/_components/ResponseAttachmentsDialog.tsx — The files of one response, each a plain download link to the staff download route (works with script off; the dialog is only the frame)
src/app/(staff)/documents/forms/[id]/_components/ResponseTagsDialog.tsx — The tags of one response in one box, one per line or comma-separated
src/app/(staff)/documents/forms/[id]/_components/ResponsesBulkBar.tsx — The bar that appears when rows are ticked: how many, then export, delete and clear
src/app/(staff)/documents/forms/[id]/_components/ResponsesToolbar.tsx — The responses list's toolbar: the search box (a plain GET form, so it works with script off), the status chips as links, the active filters
src/app/(staff)/documents/forms/[id]/_components/TagPills.tsx — A response's tags as pills: the first few, then how many more there are
src/app/(staff)/documents/forms/[id]/_components/respondent-fallback.test.tsx — Tests name, then email, then "Unnamed respondent" in the response and draft lists

## src/app/(staff)/documents/forms/[id]/actions
src/app/(staff)/documents/forms/[id]/actions/delete-form-action.test.ts — Test: deleteFormAction
src/app/(staff)/documents/forms/[id]/actions/delete-form-action.ts — Moves an archived form to the recycle bin
src/app/(staff)/documents/forms/[id]/actions/duplicate-form-action.test.ts — Test: duplicateFormAction
src/app/(staff)/documents/forms/[id]/actions/duplicate-form-action.ts — Makes a draft copy of a form and returns its id so the page can open it
src/app/(staff)/documents/forms/[id]/actions/save-form-settings-action.test.ts — Test: saveFormSettingsAction
src/app/(staff)/documents/forms/[id]/actions/save-form-settings-action.ts — Saves the part of a form's settings that a settings card changed
src/app/(staff)/documents/forms/[id]/actions/set-field-validation-action.test.ts — Test: setFieldValidationAction
src/app/(staff)/documents/forms/[id]/actions/set-field-validation-action.ts — Sets one or more rule values of an upload question (today only its file name template) from the settings tab
src/app/(staff)/documents/forms/[id]/actions/set-form-status-action.ts — Publishes, unpublishes or archives a form
src/app/(staff)/documents/forms/[id]/actions/update-form-settings-action.ts — Saves the name, description and tags of a form from the settings tab
src/app/(staff)/documents/forms/[id]/actions/delete-responses-action.ts — Deletes the ticked responses with one reason
src/app/(staff)/documents/forms/[id]/actions/set-response-tags-action.ts — Replaces a response's tags

## src/app/(staff)/documents/forms/[id]/builder
src/app/(staff)/documents/forms/[id]/builder/page.test.tsx — Test: the builder warns about rules it cannot check, lists choice problems and links to the preview
src/app/(staff)/documents/forms/[id]/builder/page.tsx — Form builder: the question canvas with add, add repeating section, edit, reorder and show or hide rules, choice and section problems in words, the publish readiness card, Preview and the publish controls

## src/app/(staff)/documents/forms/[id]/builder/_components
src/app/(staff)/documents/forms/[id]/builder/_components/AddFieldButton.tsx — Add field dialog
src/app/(staff)/documents/forms/[id]/builder/_components/AddFieldForm.tsx — Add-question form (at the end, or below the question it was opened from), with a "Dropdown from a list" choice
src/app/(staff)/documents/forms/[id]/builder/_components/AddFieldForm.test.tsx — Tests the "Dropdown from a list" option, the list box, the retry and what is posted
src/app/(staff)/documents/forms/[id]/builder/_components/AddRepeatSectionButton.test.tsx — Tests for AddRepeatSectionButton: "Add repeating section" at the end of the builder list.
src/app/(staff)/documents/forms/[id]/builder/_components/AddRepeatSectionButton.tsx — "Add repeating section" at the end of the builder list
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderCanvas.test.tsx — Test: BuilderCanvas
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderCanvas.tsx — The question list with search, drag and keyboard reordering, a row menu and Add question below
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderFieldRow.test.tsx — Test: the row shows an imported rule and marks rules or choices that need attention
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderFieldRow.tsx — One question row with its width class and width in words, condition, mapping, section, no-choices and choices-need-attention marks; opens the editor drawer
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderFieldSearch.test.tsx — Test: BuilderFieldSearch
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderFieldSearch.tsx — Search box above the question list, with the count of matches
src/app/(staff)/documents/forms/[id]/builder/_components/BuilderResponsesPanel.tsx — subtitle, relative dates, no All responses link
src/app/(staff)/documents/forms/[id]/builder/_components/ConditionGroupCard.tsx — One group of conditions: collapsible header, all or any, remove, and its rows
src/app/(staff)/documents/forms/[id]/builder/_components/ConditionRuleRow.tsx — One condition: the question (earlier ones only), how it is checked, and the answer
src/app/(staff)/documents/forms/[id]/builder/_components/ConditionValueInput.tsx — The answer of a condition: a pick of the question's choices, or a text box
src/app/(staff)/documents/forms/[id]/builder/_components/FaqItemsEditor.test.tsx — Test: FaqItemsEditor
src/app/(staff)/documents/forms/[id]/builder/_components/FaqItemsEditor.tsx — The questions and answers of an FAQ block: add, move and remove items
src/app/(staff)/documents/forms/[id]/builder/_components/FaqSettingsFields.test.tsx — Test: FaqSettingsFields
src/app/(staff)/documents/forms/[id]/builder/_components/FaqSettingsFields.tsx — FAQ block settings: start open or closed, search box, hide behind the main header
src/app/(staff)/documents/forms/[id]/builder/_components/FieldConditionsEditor.test.tsx — Test: FieldConditionsEditor
src/app/(staff)/documents/forms/[id]/builder/_components/FieldConditionsEditor.tsx — Conditions tab: groups of conditions that show or hide the question; posts the rule only after a change
src/app/(staff)/documents/forms/[id]/builder/_components/FieldDragHandle.test.tsx — Test: FieldDragHandle
src/app/(staff)/documents/forms/[id]/builder/_components/FieldDragHandle.tsx — The grip that moves a question; Up and Down arrows do the same from the keyboard
src/app/(staff)/documents/forms/[id]/builder/_components/FieldEditDrawer.saved.test.tsx — the question drawer passes on the saved message and uses the standard X
src/app/(staff)/documents/forms/[id]/builder/_components/FieldEditDrawer.tsx — Question editor drawer (General, Setup, Conditions, Record mapping, Options and Rules tabs); a repeating section marker opens the section settings or a short note instead
src/app/(staff)/documents/forms/[id]/builder/_components/FieldEditForm.kept.test.tsx — Tests that the question form is sent by hand, so a refused save keeps what was typed
src/app/(staff)/documents/forms/[id]/builder/_components/FieldEditForm.tsx — The one form (one Save) behind every tab of the question panel, the Rules tab included; mounts the width and new-row fields; posts the setup and the rule only when changed
src/app/(staff)/documents/forms/[id]/builder/_components/FieldGeneralFields.test.tsx — Test: label limit, no rule boxes, information block label rules and choice problems in the General tab
src/app/(staff)/documents/forms/[id]/builder/_components/FieldGeneralFields.tsx — General tab: label (up to 1000 characters), required, the choice editor with its notes and problems, and the information block editor
src/app/(staff)/documents/forms/[id]/builder/_components/FieldLayoutFields.test.tsx — Test: six width radios, saved width checked, new-row toggle, nothing for a repeat marker, page note for a page break
src/app/(staff)/documents/forms/[id]/builder/_components/FieldLayoutFields.tsx — Width picker (25 to 100%) and Start on a new row of the question panel; a page break shows a note about its heading
src/app/(staff)/documents/forms/[id]/builder/_components/FieldMappingFields.tsx — Record mapping field of the question panel
src/app/(staff)/documents/forms/[id]/builder/_components/FieldPresetFields.tsx — Option list field of the question panel
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRowActions.tsx — Up, down and remove buttons; a repeating section marker removes the pair after asking
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRowMenu.test.tsx — Test: FieldRowMenu
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRowMenu.tsx — Row menu of a question: duplicate, add below, move up, move down, remove
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRulesFields.roundtrip.test.tsx — Tests for the Rules tab posts nothing that changes an imported question on a plain save
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRulesFields.test.tsx — Tests for FieldRulesFields
src/app/(staff)/documents/forms/[id]/builder/_components/FieldRulesFields.tsx — The Rules tab of a question: the answer type and the checks that fit it, the default, and the upload limits
src/app/(staff)/documents/forms/[id]/builder/_components/FieldSetupFields.test.tsx — Test: FieldSetupFields
src/app/(staff)/documents/forms/[id]/builder/_components/FieldSetupFields.tsx — Setup tab: hint, placeholder, help tooltip, hide label, read only, show on summary, answer key and type
src/app/(staff)/documents/forms/[id]/builder/_components/FormBehaviourCard.test.tsx — Test: the save-and-come-back switch sits after its words, and the days answers are kept come from the form
src/app/(staff)/documents/forms/[id]/builder/_components/FormBehaviourCard.tsx — How this form behaves card: words on the left, switch or Off pill on the right; says how many days answers are kept
src/app/(staff)/documents/forms/[id]/builder/_components/FormDropoffCard.tsx — Where people stop as a reach funnel (how many got to each question)
src/app/(staff)/documents/forms/[id]/builder/_components/InfoBlockFields.test.tsx — Test: InfoBlockFields
src/app/(staff)/documents/forms/[id]/builder/_components/InfoBlockFields.tsx — Information block editor: type, text, image, link, FAQ, and the display options
src/app/(staff)/documents/forms/[id]/builder/_components/InfoTextEditor.test.tsx — Test: InfoTextEditor toolbar
src/app/(staff)/documents/forms/[id]/builder/_components/InfoTextEditor.tsx — Small rich text box (bold, italic, lists, link) for information text and help text
src/app/(staff)/documents/forms/[id]/builder/_components/InfoTintPicker.test.tsx — Test: InfoTintPicker
src/app/(staff)/documents/forms/[id]/builder/_components/InfoTintPicker.tsx — Background pick for an information block: none or a token tint, each with its name
src/app/(staff)/documents/forms/[id]/builder/_components/PublishReadinessCard.test.tsx — Test: PublishReadinessCard
src/app/(staff)/documents/forms/[id]/builder/_components/PublishReadinessCard.tsx — Ready to publish? card: blockers and warnings, each with a link to the question
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatMarkerDrawerBody.saved.test.tsx — the repeating-section forms report a save without forgetting the other form's changes
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatMarkerDrawerBody.test.tsx — Tests for RepeatMarkerDrawerBody: settings and section rule on the start marker, wording about the section, a note on the end.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatMarkerDrawerBody.tsx — The drawer body for a repeating section marker: the settings form and the show or hide rule on the start, a short note on the end.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatMarkerRemove.test.tsx — Tests for RepeatMarkerRemove: remove for a repeating section marker: asks first.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatMarkerRemove.tsx — Remove for a repeating section marker: asks first, then removes both markers and keeps the questions inside
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatSectionForm.errors.test.tsx — Tests for RepeatSectionForm after a refused save: each message sits beside its own box and the saved total question stays a choice.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatSectionForm.test.tsx — Tests for RepeatSectionForm: the settings of a repeating section in the builder drawer: title.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatSectionForm.tsx — The settings of a repeating section in the builder drawer: title, add button and entry labels, fewest and most entries, running total
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatSectionRuleForm.test.tsx — Tests for RepeatSectionRuleForm: offers "Show this section when", keeps the title and saved rule, and warns when the rule points at a missing question.
src/app/(staff)/documents/forms/[id]/builder/_components/RepeatSectionRuleForm.tsx — The show or hide rule of a whole repeating section on its start marker, saved with the question save.
src/app/(staff)/documents/forms/[id]/builder/_components/RulesAnswerType.test.tsx — Tests for RulesAnswerType
src/app/(staff)/documents/forms/[id]/builder/_components/RulesAnswerType.tsx — The answer type of a short-text question
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDateBound.test.tsx — Tests for RulesDateBound
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDateBound.tsx — One end of a date range: a fixed limit and a count from another date, each saved only when changed
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDateFields.test.tsx — Tests for RulesDateFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDateFields.tsx — The two bounds of a date question and its defaults to today
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDefaultField.test.tsx — Tests for RulesDefaultField
src/app/(staff)/documents/forms/[id]/builder/_components/RulesDefaultField.tsx — The answer a question starts with
src/app/(staff)/documents/forms/[id]/builder/_components/RulesKeptNote.test.tsx — Tests for RulesKeptNote
src/app/(staff)/documents/forms/[id]/builder/_components/RulesKeptNote.tsx — The imported rules the Rules tab does not edit (formula bounds, offsets that depend on another answer, file types that cannot be checked), in plain words
src/app/(staff)/documents/forms/[id]/builder/_components/RulesNumberFields.test.tsx — Tests for RulesNumberFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesNumberFields.tsx — The number bounds of a number question: smallest, largest and an exact value
src/app/(staff)/documents/forms/[id]/builder/_components/RulesPhoneFields.test.tsx — Tests for RulesPhoneFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesPhoneFields.tsx — The phone defaults: whether the country code is a separate select, and which code it starts with
src/app/(staff)/documents/forms/[id]/builder/_components/RulesTextFields.test.tsx — Tests for RulesTextFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesTextFields.tsx — The length and text checks of a text question
src/app/(staff)/documents/forms/[id]/builder/_components/RulesTimeZoneFields.test.tsx — Tests for RulesTimeZoneFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesTimeZoneFields.tsx — The zone a time question starts with
src/app/(staff)/documents/forms/[id]/builder/_components/RulesUploadFields.test.tsx — Tests for RulesUploadFields
src/app/(staff)/documents/forms/[id]/builder/_components/RulesUploadFields.tsx — The upload limits of a file question: the largest file, several files, and the types taken
src/app/(staff)/documents/forms/[id]/builder/_components/SaveLaterToggle.tsx — Toggle pill for clients saving and coming back, saved at once through the form settings save
src/app/(staff)/documents/forms/[id]/builder/_components/UneditableRuleNotice.tsx — Shows a rule the editor cannot hold in words, with Remove rule (asks first)
src/app/(staff)/documents/forms/[id]/builder/_components/UploadFileNameField.test.tsx — Tests the upload question's "File name" box
src/app/(staff)/documents/forms/[id]/builder/_components/UploadFileNameField.tsx — "File name" box on an upload question's Rules tab
src/app/(staff)/documents/forms/[id]/builder/_components/button-changes.dirty.test.tsx — button-only changes in conditions and FAQ editors tell the drawer
src/app/(staff)/documents/forms/[id]/builder/_components/preset-option.ts — Option-list type for the builder

## src/app/(staff)/documents/forms/[id]/builder/_lib
src/app/(staff)/documents/forms/[id]/builder/_lib/builder-cell-class.test.ts — Test: canvas cell classes for each width, page break and new row
src/app/(staff)/documents/forms/[id]/builder/_lib/builder-cell-class.ts — Canvas cell class of a question (width, new row; a page break is full width)
src/app/(staff)/documents/forms/[id]/builder/_lib/can-edit-info-html.test.ts — Test: canEditInfoHtml
src/app/(staff)/documents/forms/[id]/builder/_lib/can-edit-info-html.ts — Whether a stored information block holds only what the text editor can show: p, br, strong, b, em, i, ul, ol, li and a (an a with an href of http, https or mailto
src/app/(staff)/documents/forms/[id]/builder/_lib/diff-field-setup.test.ts — Test: diffFieldSetup
src/app/(staff)/documents/forms/[id]/builder/_lib/diff-field-setup.ts — The values that changed between two settings, in the shape the save takes (only changed names present; changed help text always sends its on/off)
src/app/(staff)/documents/forms/[id]/builder/_lib/editable-field.ts — The question as the builder edits it, with its width, new-row flag, page-break mark, stored rules, raw rule, setup, a section marker's settings and the title of the section a question is in
src/app/(staff)/documents/forms/[id]/builder/_lib/field-setup.ts — The question settings the builder edits, as read from one FormField
src/app/(staff)/documents/forms/[id]/builder/_lib/group-fields-by-section.test.ts — test for the section grouping
src/app/(staff)/documents/forms/[id]/builder/_lib/group-fields-by-section.ts — splits questions into sections at page breaks (a repeat-group marker starts none)
src/app/(staff)/documents/forms/[id]/builder/_lib/info-type-options.test.ts — Test: INFO_TYPE_OPTIONS
src/app/(staff)/documents/forms/[id]/builder/_lib/info-type-options.ts — The kinds of information block the builder offers, in menu order
src/app/(staff)/documents/forms/[id]/builder/_lib/invalid-box-message.test.ts — Tests for invalidBoxMessage
src/app/(staff)/documents/forms/[id]/builder/_lib/invalid-box-message.ts — The plain sentence for the first box the browser calls invalid: says when a number or date is outside its limits
src/app/(staff)/documents/forms/[id]/builder/_lib/list-rule-users.test.ts — Test: listRuleUsers
src/app/(staff)/documents/forms/[id]/builder/_lib/list-rule-users.ts — The plain labels of the other questions whose show or hide rule reads key, in form order
src/app/(staff)/documents/forms/[id]/builder/_lib/load-builder-readiness.ts — The publish readiness of the stored form, as the builder side card shows it
src/app/(staff)/documents/forms/[id]/builder/_lib/match-field-search.test.ts — Test: matchFieldSearch
src/app/(staff)/documents/forms/[id]/builder/_lib/match-field-search.ts — Whether a question matches the builder's search: a case-insensitive part of its plain label, its key or its type's name
src/app/(staff)/documents/forms/[id]/builder/_lib/move-to-index.test.ts — Test: moveToIndex
src/app/(staff)/documents/forms/[id]/builder/_lib/move-to-index.ts — Moves the item at from to position to and returns a new list; the input is not changed
src/app/(staff)/documents/forms/[id]/builder/_lib/plain-text-label.test.ts — Test: plainTextLabel
src/app/(staff)/documents/forms/[id]/builder/_lib/plain-text-label.ts — A question's label as one plain line for lists and announcements: tags are dropped (an FAQ's main header is HTML) and spaces are collapsed
src/app/(staff)/documents/forms/[id]/builder/_lib/read-field-setup.test.ts — Test: readFieldSetup
src/app/(staff)/documents/forms/[id]/builder/_lib/read-field-setup.ts — Reads one stored question into the builder's settings
src/app/(staff)/documents/forms/[id]/builder/_lib/read-rules-patch.test.ts — Tests for readRulesPatch
src/app/(staff)/documents/forms/[id]/builder/_lib/read-rules-patch.ts — Reads the rules editor's posted fields and returns only what changed, in Oakcloud's key names
src/app/(staff)/documents/forms/[id]/builder/_lib/reduce-condition-model.test.ts — Test: reduceConditionModel
src/app/(staff)/documents/forms/[id]/builder/_lib/reduce-condition-model.ts — One edit the conditions editor can make
src/app/(staff)/documents/forms/[id]/builder/_lib/repeat-marker-label.test.ts — Test: repeat-group marker names
src/app/(staff)/documents/forms/[id]/builder/_lib/repeat-marker-label.ts — Plain name of a repeating section marker or a divider line
src/app/(staff)/documents/forms/[id]/builder/_lib/rule-source-choices.test.ts — Test: bare strings, object choices, none
src/app/(staff)/documents/forms/[id]/builder/_lib/rule-source-choices.ts — A choice question's choices as value and wording for a rule; none for other types
src/app/(staff)/documents/forms/[id]/builder/_lib/rules-editor-view.test.ts — Tests for rulesEditorView
src/app/(staff)/documents/forms/[id]/builder/_lib/rules-editor-view.ts — Which rule groups the Rules tab shows for a question
src/app/(staff)/documents/forms/[id]/builder/_lib/section-title-of.test.ts — Tests for section-title-of: the title of the repeating section a question is inside, or null outside any.
src/app/(staff)/documents/forms/[id]/builder/_lib/section-title-of.ts — The title of the repeating section a question is inside, or null outside any
src/app/(staff)/documents/forms/[id]/builder/_lib/to-editable-field.test.ts — Test: rules, setup, rule choices, choice problems and repeat markers reach the builder
src/app/(staff)/documents/forms/[id]/builder/_lib/to-editable-field.ts — Question view from its Json columns, with its choice wording, rule in words, setup, rule choices, choice problems, stored rules, width, new-row flag, section settings and section title
src/app/(staff)/documents/forms/[id]/builder/_lib/to-repeat-editable.test.ts — Tests for to-repeat-editable: a repeat start marker's settings and the questions inside its section.
src/app/(staff)/documents/forms/[id]/builder/_lib/to-repeat-editable.ts — A repeat start marker's settings and the questions inside its section, for the section form
src/app/(staff)/documents/forms/[id]/builder/_lib/use-field-setup.test.ts — Test: useFieldSetup
src/app/(staff)/documents/forms/[id]/builder/_lib/use-field-setup.ts — Holds one question's settings while the person edits them

## src/app/(staff)/documents/forms/[id]/builder/actions
src/app/(staff)/documents/forms/[id]/builder/actions/add-form-field-action.ts — Adds a question to the end of the form, or below one, from the builder's add panel
src/app/(staff)/documents/forms/[id]/builder/actions/add-form-field-action.test.ts — Tests that the add-question action passes the list choice on to the server
src/app/(staff)/documents/forms/[id]/builder/actions/add-repeat-section-action.ts — Server action: add a repeating section (start and end markers with one sample question)
src/app/(staff)/documents/forms/[id]/builder/actions/duplicate-form-field-action.test.ts — Test: duplicateFormFieldAction
src/app/(staff)/documents/forms/[id]/builder/actions/duplicate-form-field-action.ts — Duplicates one question and puts the copy below it
src/app/(staff)/documents/forms/[id]/builder/actions/remove-field-rule-action.ts — Removes a question's imported show or hide rule
src/app/(staff)/documents/forms/[id]/builder/actions/move-form-field-action.ts — Moves one question up or down by swapping it with its neighbour
src/app/(staff)/documents/forms/[id]/builder/actions/read-number.ts — Reads a number box from a form post: blank is null, anything that is not a number is NaN so the schema refuses it
src/app/(staff)/documents/forms/[id]/builder/actions/remove-form-field-action.ts — Removes a question from the form
src/app/(staff)/documents/forms/[id]/builder/actions/remove-repeat-section-action.test.ts — Tests for remove-repeat-section-action: server action: remove a repeating section's two markers, keeping its questions.
src/app/(staff)/documents/forms/[id]/builder/actions/remove-repeat-section-action.ts — Server action: remove a repeating section's two markers, keeping its questions
src/app/(staff)/documents/forms/[id]/builder/actions/reorder-form-fields-action.test.ts — Test: reorderFormFieldsAction
src/app/(staff)/documents/forms/[id]/builder/actions/reorder-form-fields-action.ts — Saves a new question order (drag, keyboard or menu move)
src/app/(staff)/documents/forms/[id]/builder/actions/save-form-field-action.test.ts — Test: the builder sends the rule and the setup only when the person changed them, and the layout only when posted
src/app/(staff)/documents/forms/[id]/builder/actions/save-form-field-action.ts — Saves the whole question panel at once; the rule, setup, mapping, option list and changed rules only when changed, the layout only when the panel posted it
src/app/(staff)/documents/forms/[id]/builder/actions/save-repeat-section-action.test.ts — Tests for save-repeat-section-action: server action: save the settings of a repeating section.
src/app/(staff)/documents/forms/[id]/builder/actions/save-repeat-section-action.ts — Server action: save the settings of a repeating section

## src/app/(staff)/documents/forms/[id]/drafts/[did]
src/app/(staff)/documents/forms/[id]/drafts/[did]/page.back.test.tsx — Tests Back on the saved draft page
src/app/(staff)/documents/forms/[id]/drafts/[did]/page.tsx — relative saved date, short expiry

## src/app/(staff)/documents/forms/[id]/drafts/[did]/_components
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DeleteDraft.trail.test.ts — Tests that deleting a draft takes its page out of the Back trail
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DeleteDraftButton.tsx — Delete draft button: asks for a reason first; used on the draft page
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DeleteDraftDialog.tsx — The dialog that deletes a saved draft from the drafts table: asks for a reason, then the row disappears
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftAnswersCard.test.tsx — Tests: DraftAnswersCard
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftAnswersCard.tsx — Answers so far (a drawn signature shows as its image); each entry of a repeating section is its own card
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftFilesCard.test.tsx — Tests: DraftFilesCard
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftFilesCard.tsx — The files a saved draft holds
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftProgressCard.test.tsx — Test: repeat markers and hidden questions are not progress steps
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftProgressCard.tsx — Progress by question
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftReminderButtons.tsx — Send a reminder button for a saved draft
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftRowActions.state.test.tsx — Tests: DraftRowActions menu and dialogs
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftRowActions.test.tsx — Tests: DraftRowActions
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/DraftRowActions.tsx — The per-row actions on the drafts table: extend and delete, in the row's More menu
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/ExtendDraftButton.test.tsx — Tests: ExtendDraftButton
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/ExtendDraftButton.tsx — Gives a saved draft a later last day
src/app/(staff)/documents/forms/[id]/drafts/[did]/_components/ExtendDraftDialog.tsx — The dialog that gives a saved draft a later last day
src/app/(staff)/documents/forms/[id]/drafts/[did]/_lib/is-answered-value.test.ts — Tests for is-answered-value

## src/app/(staff)/documents/forms/[id]/drafts/[did]/actions
src/app/(staff)/documents/forms/[id]/drafts/[did]/actions/delete-form-draft-action.ts — Deletes a draft with a reason; from the draft page it returns to the drafts tab
src/app/(staff)/documents/forms/[id]/drafts/[did]/actions/draft-reminder-actions.ts — emails a draft's resume link to its respondent as a reminder
src/app/(staff)/documents/forms/[id]/drafts/[did]/actions/extend-form-draft-action.ts — Gives a saved draft a later last day, with the reason kept in the audit history

## src/app/(staff)/documents/forms/[id]/drafts/[did]/_lib
src/app/(staff)/documents/forms/[id]/drafts/[did]/_lib/delete-draft-result.ts — The delete action answers null on success (or an error); the confirm helper wants an ok-or-error result
src/app/(staff)/documents/forms/[id]/drafts/[did]/_lib/is-answered-value.ts — whether a draft answer holds something (a list of blank entries does not)

## src/app/(staff)/documents/forms/[id]/responses/[rid]
src/app/(staff)/documents/forms/[id]/responses/[rid]/page.tsx — One response: answers with copy buttons, review state and tags, files, history, the AI card and the record; delete for people who may
src/app/(staff)/documents/forms/[id]/responses/[rid]/page.test.tsx — Tests that the AI setup link needs the right to change connectors

## src/app/(staff)/documents/forms/[id]/responses/[rid]/_components
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResolveAiWarningButton.test.tsx — Tests: ResolveAiWarningButton
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResolveAiWarningButton.tsx — Clears a response's AI warning
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAiCard.test.tsx — Tests for ResponseAiCard
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAiCard.tsx — Intake checks card: no intake status line; says automatic checks are off when no AI connector is set up
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAiReviewCard.test.tsx — Tests: ResponseAiReviewCard
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAiReviewCard.tsx — The stored AI review, read-only, with the resolution of the finding it shows.
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAnswersCard.test.tsx — Test: repeat markers, page numbers, and stored answers under show or hide rules
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAnswersCard.tsx — Answers card: each answer with a copy button, a drawn signature as its image, a name check with its result; each entry of a repeating section is its own card (buildRepeatEntries), with files
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAttachmentsCard.tsx — Files card: each file as a download link, with a delete button for people who may
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseDeleteButton.test.ts — Tests that deleting a response takes its page out of the Back trail

## src/app/(staff)/documents/forms/[id]/responses/[rid]/actions

## src/app/(staff)/documents/forms/[id]/responses/export
src/app/(staff)/documents/forms/[id]/responses/export/route.ts — The responses export: an .xlsx download of all responses, the current filters, or the ticked ones (ids, at most 200)

## src/app/(staff)/documents/forms/[id]/responses/[rid]/files/[uploadId]
src/app/(staff)/documents/forms/[id]/responses/[rid]/files/[uploadId]/route.test.ts — Tests for form response file download
src/app/(staff)/documents/forms/[id]/responses/[rid]/files/[uploadId]/route.ts — GET: download of a file sent with a response, always as an attachment

## src/app/(staff)/documents/forms/[id]/responses/[rid]/pdf
src/app/(staff)/documents/forms/[id]/responses/[rid]/pdf/route.ts — GET: PDF of one form response (signed-in, forms read), downloaded not prefetched
src/app/(staff)/documents/forms/_components/AnswerItemList.test.tsx — Tests for AnswerItemList: the answers of a response or draft in question order.
src/app/(staff)/documents/forms/_components/AnswerItemList.tsx — The answers of a response or draft in question order: plain questions as one list, each repeating section as its entry cards (keeps the line breaks of a row list)

## src/app/(staff)/documents/forms/_components
src/app/(staff)/documents/forms/_components/CopyLinkButton.tsx — Copies a link to the clipboard and says so on the button for a moment
src/app/(staff)/documents/forms/_components/FileNameBox.test.tsx — Tests inserting a name at the cursor in a file name box
src/app/(staff)/documents/forms/_components/FileNameBox.tsx — file name pattern box with Insert at the cursor and warnings
src/app/(staff)/documents/forms/_components/FormListCard.tsx — One form in the forms list: status, counts, completion, description, dates; the title is the link and the menu sits beside it
src/app/(staff)/documents/forms/_components/FormListCard.test.tsx — Test: the "N new" pill, the description, the created date, no completion pill for 0 responses, and the title link with the menu
src/app/(staff)/documents/forms/_components/FormStatusTabs.tsx — The All / Draft / Published / Archived switch above the forms list
src/app/(staff)/documents/forms/_components/FormTabNav.tsx — The tab row on a form page
src/app/(staff)/documents/forms/_components/FormsSideColumn.test.tsx — Test: both side cards say they cover all forms
src/app/(staff)/documents/forms/_components/FormsSideColumn.tsx — warnings and recently completed cards
src/app/(staff)/documents/forms/_components/InsertNameMenu.test.tsx — Tests the Insert menu's items
src/app/(staff)/documents/forms/_components/InsertNameMenu.tsx — "Insert" menu listing response details and answers for a file name
src/app/(staff)/documents/forms/_components/NewFormButton.tsx — creates an Untitled form and opens its builder
src/app/(staff)/documents/forms/_components/PresetListsButton.tsx — Option lists dialog: create from CSV, built-in lists, rename, replace and delete
src/app/(staff)/documents/forms/_components/RepeatEntryCards.test.tsx — Tests for RepeatEntryCards: one card per entry of a repeating section ("Director 1".
src/app/(staff)/documents/forms/_components/RepeatEntryCards.tsx — One card per entry of a repeating section ("Director 1", "Director 2") on the staff response and draft pages; a drawn signature is its picture

## src/app/(staff)/documents/_lib
src/app/(staff)/documents/_lib/pdf-workers.test.ts — Regression: every pdf.js loader in the documents pages uses the legacy worker, and the worker is installed

## src/app/(staff)/documents/forms/_lib
src/app/(staff)/documents/forms/_lib/answer-display.ts — Answer text for screen (IDs masked); a section-sourced dropdown shows the name, not the id
src/app/(staff)/documents/forms/_lib/answer-label.ts — Question label for an answer key
src/app/(staff)/documents/forms/_lib/completion-text.test.ts — test for the completion pill words
src/app/(staff)/documents/forms/_lib/completion-text.ts — Completion pill words, or "No responses yet"
src/app/(staff)/documents/forms/_lib/field-count-text.test.ts — test for the field count words
src/app/(staff)/documents/forms/_lib/field-count-text.ts — "1 field" or "12 fields"
src/app/(staff)/documents/forms/_lib/field-type-label.ts — Type labels and choice-type list
src/app/(staff)/documents/forms/_lib/file-name-questions.test.ts — Tests which questions a file name can take an answer from
src/app/(staff)/documents/forms/_lib/file-name-questions.ts — the questions a file name can take an answer from, under plain labels
src/app/(staff)/documents/forms/_lib/form-action-state.ts — Action result type for forms
src/app/(staff)/documents/forms/_lib/form-status-tone.ts — Status labels and tones
src/app/(staff)/documents/forms/_lib/format-bytes.ts — File size text
src/app/(staff)/documents/forms/_lib/mapping-select-options.ts — Record-field select options
src/app/(staff)/documents/forms/_lib/match-form-search.test.ts — test for the forms list search match
src/app/(staff)/documents/forms/_lib/match-form-search.ts — Whether a form matches the forms list search
src/app/(staff)/documents/forms/_lib/read-form-sort.test.ts — Test: readFormSort
src/app/(staff)/documents/forms/_lib/read-form-sort.ts — Reads ?sort= on the forms list: updated, created or name
src/app/(staff)/documents/forms/_lib/read-lines.ts — One choice per line
src/app/(staff)/documents/forms/_lib/read-tab.ts — Tab from the URL
src/app/(staff)/documents/forms/_lib/read-text.ts — Trimmed form text
src/app/(staff)/documents/forms/_lib/response-company-label.test.ts — test for the response company cell
src/app/(staff)/documents/forms/_lib/response-company-label.ts — Company cell of a response: linked, typed but not linked to a company, or not linked yet
src/app/(staff)/documents/forms/_lib/response-status-tone.ts — Response status tones
src/app/(staff)/documents/forms/_lib/revalidate-forms.ts — Revalidates forms paths
src/app/(staff)/documents/forms/_lib/format-expiry-date.ts — formats link expiry as "15 Dec 2026"
src/app/(staff)/documents/forms/_lib/format-updated-ago.ts — The form header's "updated 25 Nov 2026" (plain date)
src/app/(staff)/documents/forms/_lib/format-updated-ago.test.ts — Tests for the updated-ago wording
src/app/(staff)/documents/forms/_lib/answer-display.test.ts — Tests for answerDisplay
src/app/(staff)/documents/forms/_lib/format-expiry-date.test.ts — Tests for formatExpiryDate
src/app/(staff)/documents/forms/_lib/page-title.test.ts — Tests for pageTitle
src/app/(staff)/documents/forms/_lib/page-title.ts — Title of one page of form answers; never the builder's "Page break"
src/app/(staff)/documents/forms/_lib/section-label.ts — A page break's own heading, or null when it has none
src/app/(staff)/documents/forms/_lib/unknown-names.test.ts — Tests finding unknown names in a file name pattern
src/app/(staff)/documents/forms/_lib/unknown-names.ts — lists bracketed names in a file name pattern that are not known
src/app/(staff)/documents/forms/_lib/unsupported-conditions-text.test.ts — Tests for unsupportedConditionsText
src/app/(staff)/documents/forms/_lib/unsupported-conditions-text.ts — The warning for a form with rules Oakportal cannot check
src/app/(staff)/documents/forms/_lib/attention-reason.ts — The plain reasons a form needs a look, in one line
src/app/(staff)/documents/forms/_lib/review-set-text.test.ts — Tests for review-set-text
src/app/(staff)/documents/forms/_lib/review-set-text.ts — Who set the review state and when, as one line
src/app/(staff)/documents/forms/_lib/review-status-tone.ts — Pill tone for a review state: New blue, Reviewed green, Needs follow-up amber, Archived grey

## src/app/(staff)/documents/forms/actions
src/app/(staff)/documents/forms/actions/create-form-action.ts — Creates a draft form from the "New form" panel

## src/app/(staff)/documents/generate
src/app/(staff)/documents/generate/page.tsx — reads `?template=`, `?companyId=` (ignored when it is not found; without it the top bar's company starts picked), `?draft=` (an unfinished generation) and `?document=` (a made document at the last step)
src/app/(staff)/documents/generate/page.test.ts — Tests: a batch from a saved draft keeps its page when starting it deletes the draft; the company of the link or of the top bar

## src/app/(staff)/documents/generate/_components
src/app/(staff)/documents/generate/_components/GenerateWizard.tsx — The batch in three steps (documents, companies, fill in and edit), then its result with the envelopes, with its floating bar, Save & Exit and Discard
src/app/(staff)/documents/generate/_components/RequestMissingForm.tsx — Prefilled document request form (uses createDocumentRequestAction)
src/app/(staff)/documents/generate/_components/RequestMissingPanel.tsx — Request missing items button per company with empty fields
src/app/(staff)/documents/generate/_components/WizardBatchProgress.tsx — One line per document of a company with its status, a way to fill in a blank, and "Not opened yet"
src/app/(staff)/documents/generate/_components/WizardCompanyStep.tsx — Step 2: pick companies, with the picked ones and what their records fill in beside the list
src/app/(staff)/documents/generate/_components/PersonQuestion.tsx — One person picked from the company's people, found in contacts, or typed
src/app/(staff)/documents/generate/_components/FeeQuestion.tsx — One fee picked from the company's services, or another amount typed
src/app/(staff)/documents/generate/_components/WizardNav.tsx — The batch's floating bar: what keeps the documents from being made, Back and why Next is off or what it will do, saved note, Discard, Save & Exit and the primary button
src/app/(staff)/documents/generate/_components/PickRow.tsx — One line of a list to pick from: the name, what it is in small grey, what needs attention if anything does, a look at it, and Add or Added
src/app/(staff)/documents/generate/_components/SelectedCard.tsx — "Selected": what was picked in a step, in order, with how many and a button to take each out; keeps the keyboard in the list
src/app/(staff)/documents/generate/_components/EnvelopeLine.tsx — Under a company's documents: its envelope with the way there, or why there is none with the ways on
src/app/(staff)/documents/generate/_components/EnvelopeDialog.tsx — Asks which of a company's documents go in an envelope, before they are finalised
src/app/(staff)/documents/generate/_lib/before-generate-text.ts — The short count beside Back at the last step: how many documents still need something, in the overview's words and numbers, or that they are complete
src/app/(staff)/documents/generate/_lib/still-open-text.ts — What documents still need, in the words and numbers of the overview, without those that are complete
src/app/(staff)/documents/generate/_lib/company-standing.ts — How the documents of one company stand together, for the list of the companies
src/app/(staff)/documents/generate/_lib/cannot-be-made.ts — Whether a document has a problem no box of the page can mend, so that it is not complete
src/app/(staff)/documents/generate/_lib/changed-message.ts — What is not as the page showed it when an envelope is made, by document, and in who signs
src/app/(staff)/documents/generate/_lib/changed-message.test.ts — Tests that each changed document and who signs are named
src/app/(staff)/documents/generate/_lib/envelope-actions.ts — The ways on from a company whose envelope was not made: at least one that can succeed for each reason
src/app/(staff)/documents/generate/_lib/envelope-href.ts — The way to an envelope a batch made: e-signing's wizard, at the first step that needs somebody (?check=1)
src/app/(staff)/documents/generate/_lib/opening-state.ts — The batch a page starts with from its link and the top bar's company, at the first step that needs something
src/app/(staff)/documents/generate/_lib/opening-state.test.ts — Tests the step a page opens at for each kind of link
src/app/(staff)/documents/generate/_lib/read-page-seals.ts — The seals of all the page shows, read before the documents are made; none for what nobody opened or what has a blank
src/app/(staff)/documents/generate/_lib/use-batch-envelopes.ts — "Create envelope in e-signing": one draft envelope for each company, one after another, and how each went
src/app/(staff)/documents/generate/actions/make-batch-envelope-action.ts — Makes the draft envelope of one company's documents of a batch; a failure says what envelope it left and why it stopped
src/app/(staff)/documents/generate/actions/read-setup-seal-action.ts — The seal of one company's documents as the page shows them
src/app/(staff)/documents/esigning/new/_lib/check-step.ts — The step an envelope that was made ready elsewhere opens at: the first that needs somebody, else the check before it is sent
src/app/(staff)/documents/esigning/new/_lib/check-step.test.ts — Tests the step for missing signers, emails, boxes, blocks nobody signs and guessed boxes
src/app/(staff)/documents/esigning/new/_data/load-open-places.ts — What somebody has to look at in the places to sign of a draft: a block nobody signs, a signature whose place was guessed
src/app/(staff)/documents/esigning/new/_data/load-place-notes.ts — What a draft made ready elsewhere says of its places to sign: still waiting for signers, or put by guess
src/app/(staff)/documents/esigning/new/_lib/blocks-nobody-signs.ts — The signature blocks without a signer, each with its document and page, for step 2
src/app/(staff)/documents/esigning/new/_lib/blocks-nobody-signs.test.ts — Tests the words, and that a person who was added since is left out
src/app/(staff)/documents/esigning/new/_lib/auto-place-about.ts — How the signature fields are placed and what goes to the AI connector, said before it happens
src/app/(staff)/documents/esigning/new/actions/place-waiting-fields-action.ts — Places the fields of an envelope that waited for its signers, once, and returns the fields and the result line
src/app/(staff)/documents/generate/_components/WizardNav.test.tsx — Tests the batch bar: order, reasons, short labels, saved note
src/app/(staff)/documents/generate/_components/DiscardBatchDraftButton.tsx — Discard draft button of the batch bar, or in the menu of a row of the list; asks before deleting; an already gone draft counts as discarded
src/app/(staff)/documents/generate/_components/DiscardBatchDraftButton.test.tsx — Tests for DiscardBatchDraftButton
src/app/(staff)/documents/generate/_components/WizardTemplateStep.tsx — Step 1: pick templates and presets, 20 templates a page in one line each, with the chosen ones beside the list
src/app/(staff)/documents/generate/_components/WizardTemplateStep.test.tsx — Tests template paging, the one line of a template and the chosen ones beside the list
src/app/(staff)/documents/generate/_components/CompanySummaryCard.tsx — The picked companies' main details from their records, one open or several folded
src/app/(staff)/documents/generate/_components/CompanySummaryFacts.tsx — One company's main details, a line each, with "Not on record" for what is lacking
src/app/(staff)/documents/generate/_lib/page-templates.ts — One page of the wizard's templates after category and search
src/app/(staff)/documents/generate/_lib/page-templates.test.ts — Tests for pageTemplates
src/app/(staff)/documents/generate/_components/BatchResultCard.test.tsx — Tests the list of documents while they are made and after, and its one main button
src/app/(staff)/documents/generate/_components/BatchResultCard.tsx — The documents of the batch by company while they are made and after; one that failed can be tried again. Its head has the way on: their envelopes in e-signing
src/app/(staff)/documents/generate/_components/CompanySwitch.tsx — Whose documents are on the screen: a list of the companies when there are several, each with how its documents stand
src/app/(staff)/documents/generate/_components/CompanySwitch.test.tsx — Tests that each company says the words and numbers of the overview, and that one company has no list
src/app/(staff)/documents/generate/_components/FillStep.tsx — Step 3: every document of the batch before it is made, one at a time in the live editor, under an overview of them all, which leads from one to another and has the list of the companies in its line. The company on the screen is read first
src/app/(staff)/documents/generate/_components/FillStep.test.tsx — Test: a document whose section is missing is not Complete
src/app/(staff)/documents/generate/_components/PersonAnswerBoxes.tsx — What one listed person is asked: a box for each question
src/app/(staff)/documents/generate/_components/RemoveWordingDialog.tsx — Asked before a template or a company with somebody's own wording is taken out of the batch
src/app/(staff)/documents/generate/_components/SetupDesk.tsx — The screen of one document that is not made yet: the live editor (LiveDesk), where every answer goes to the batch and so to each document that asks it, unless it is given for this one alone
src/app/(staff)/documents/generate/_components/SetupAgreementCard.tsx — Which of the company's service agreements a document is for, by its whole name; nothing where there is none to choose
src/app/(staff)/documents/generate/_components/SetupAgreementCard.test.tsx — Tests that agreements to choose from have their whole names, and what is said and offered where there is none
src/app/(staff)/documents/generate/_components/MissingAgreement.tsx — In the place of a document whose company has no service agreement: what is missing, and the way to start one
src/app/(staff)/documents/generate/_components/AskWhoMayStart.tsx — Who can start an agreement, for somebody who may not
src/app/(staff)/documents/generate/_components/BatchOverview.test.tsx — The way from one document to another is always there, without tabs
src/app/(staff)/documents/generate/_components/BatchOverview.tsx — The overview at the top of step 3: a table, or a list where it is narrow, of every company and document with its state in a word and a press to its first open place; of several companies the one on the screen alone when folded, one stop of Tab when big
src/app/(staff)/documents/generate/_components/OverviewCell.tsx — One document in that overview: its state, and the press that goes to it
src/app/(staff)/documents/generate/_components/StateMark.tsx — How a document stands, in a word and a colour
src/app/(staff)/documents/generate/_components/CompanyChecks.tsx — Beside the choice of companies: which document cannot be made for which company and why; missing service agreements in one sentence, with a press for each company
src/app/(staff)/documents/generate/_components/TemplatePreview.tsx — A template before it is added: its paper with the sample company, its version and date, and Add
src/app/(staff)/documents/generate/_components/WizardStop.tsx — What keeps the documents from being made, in the bar beside Generate: the first reason as a link to its place, only named while the page says it there, and how many more there are
src/app/(staff)/documents/generate/_components/WizardStop.test.tsx — Tests that the line in the bar is whole, linked and described, and that no style cuts it
src/app/(staff)/documents/generate/_components/StopLine.tsx — The whole reason why Generate is off, over the document on a phone and in a low window, while the page does not say it at its place
src/app/(staff)/documents/generate/_components/SetupMoreQuestions.tsx — The questions with no place of their own in the text, because the answer decides what is printed or is written out as whole paragraphs. The page follows as soon as it is read again
src/app/(staff)/documents/generate/_components/SetupNotice.tsx — Something about the documents that changed without the person's doing, or stands in the way, with the one thing to do about it
src/app/(staff)/documents/generate/_components/SetupNotices.tsx — What happened to these documents that nobody on this page did, and what stands in the way with no box to say it under, each with its way out: read again, put in, leave out
src/app/(staff)/documents/generate/_components/SetupSubject.tsx — The subject line above the resolutions of one document
src/app/(staff)/documents/generate/_components/SetupWordSections.tsx — The resolutions of a document from a Word template, which has no sections of its own
src/app/(staff)/documents/generate/_components/SetupPersonAsks.tsx — What one listed person is asked, under their switch. A blank answer is told as wrong only once something was typed there
src/app/(staff)/documents/generate/_components/SetupWordPeople.test.tsx — Test: a document asks about its people only what its own template asks
src/app/(staff)/documents/generate/_components/SetupWordPeople.tsx — The lists of people of a Word template, which has no page here to show them in: a picker for each, and what each picked person is asked

## src/app/(staff)/documents/generate/_lib
src/app/(staff)/documents/generate/_lib/batch-count-text.test.ts — test for the batch count line
src/app/(staff)/documents/generate/_lib/batch-count-text.ts — The line beside Next on the two steps that pick: how much is picked, and how many documents that makes
src/app/(staff)/documents/generate/_lib/clear-wizard-sessions.ts — Forgets every kept batch on sign-out and workspace switch
src/app/(staff)/documents/generate/_lib/filter-templates.ts — filters templates by category and name
src/app/(staff)/documents/generate/_lib/group-missing-by-company.test.ts — tests for group missing by company
src/app/(staff)/documents/generate/_lib/group-missing-by-company.ts — What is missing per company across its drafts, each field once, by the question's own words
src/app/(staff)/documents/generate/_lib/missing-field.ts — A field a made draft has no value for: its key and the words the question has
src/app/(staff)/documents/generate/_lib/item-status-view.ts — pill label and tone per status
src/app/(staff)/documents/generate/_lib/master-field-keys.ts — keys the batch must fill in
src/app/(staff)/documents/generate/_lib/run-generation-batch.ts — starts the batch and renders items in order
src/app/(staff)/documents/generate/_lib/run-generation-batch.test.ts — Test: a failed request shows a message and a draft marked failed, never an endless "Generating…"
src/app/(staff)/documents/generate/_lib/use-slow-run.ts — True once Generate has run past the time limit (60 s), so the page can say it is taking longer than usual
src/app/(staff)/documents/generate/_lib/is-slow-run.ts — Whether a run has had no progress for the time limit
src/app/(staff)/documents/generate/_lib/is-slow-run.test.ts — Tests for isSlowRun
src/app/(staff)/documents/generate/_lib/summarise-rows.ts — batch summary line
src/app/(staff)/documents/generate/_lib/toggle-id.ts — adds or removes an id
src/app/(staff)/documents/generate/_lib/toggle-company.ts — Ticks or unticks a company; an unticked one takes its answers and section ticks with it
src/app/(staff)/documents/generate/_lib/use-server-values.ts — Values the server works out from what is chosen on the page, after typing pauses
src/app/(staff)/documents/generate/_lib/person-details-text.ts — The line under a picked person: their other details as they will print
src/app/(staff)/documents/generate/_lib/set-section-tick.ts — Sets or clears one tick
src/app/(staff)/documents/generate/_lib/valid-section-ticks.ts — The switches that still name a chosen company and template
src/app/(staff)/documents/generate/_lib/is-draft-gone.ts — True when the server says the saved draft is no longer there
src/app/(staff)/documents/generate/_lib/is-draft-gone.test.ts — Test: matches the words both draft services refuse with
src/app/(staff)/documents/generate/_lib/use-batch-draft.ts — Keeps a batch as a draft by itself, a moment after each change, over nothing another window saved, and says how it stands
src/app/(staff)/documents/generate/_lib/use-batch-draft.test.ts — Tests for useBatchDraft
src/app/(staff)/documents/generate/_lib/leaving-save.ts — The save of a batch whose page was just left, while it runs
src/app/(staff)/documents/generate/_lib/batch-draft-note.ts — The "Draft saved" words beside the batch buttons
src/app/(staff)/documents/generate/_lib/batch-draft-note.test.ts — Tests for batchDraftNote
src/app/(staff)/documents/generate/_lib/batch-draft-key.ts — A key for what would be saved, to tell unsaved changes
src/app/(staff)/documents/generate/_lib/batch-words-key.ts — What somebody typed or chose out of that key, without the step
src/app/(staff)/documents/generate/_lib/batch-draft-key.test.ts — Tests for batchDraftKey
src/app/(staff)/documents/generate/_lib/batch-draft-payload.ts — The fields of a batch that are saved in a draft
src/app/(staff)/documents/generate/_lib/resolve-initial-company.ts — Resolves ?companyId= to the company to tick and the company list (looked up and placed by name when not listed)
src/app/(staff)/documents/generate/_lib/resolve-initial-company.test.ts — Tests for it
src/app/(staff)/documents/generate/_lib/wizard-session-key.ts — The name earlier versions kept a batch in the browser tab under, to clear it
src/app/(staff)/documents/generate/_lib/wizard-tests.test.ts — tests for the wizard helpers
src/app/(staff)/documents/generate/_lib/wizard-types.ts — wizard state and row types
src/app/(staff)/documents/generate/_lib/missing-key-label.ts — What a field with no data is called after generating; a hidden contact detail is only "a contact detail"
src/app/(staff)/documents/generate/_lib/left-blank-text.ts — The names of the details left blank in a document, in words
src/app/(staff)/documents/generate/_lib/made-message.ts — What the line of a document that was made says: what has to be filled, what is left blank, what else there is to know
src/app/(staff)/documents/generate/_lib/made-message.test.ts — What is told of a made document, and how its details are named
src/app/(staff)/documents/generate/_lib/use-company-summaries.ts — Loads the main details of the picked companies, by company
src/app/(staff)/documents/generate/_lib/use-server-values.test.ts — Tests that a late answer for an earlier choice is never shown, and that the same is asked once
src/app/(staff)/documents/generate/_lib/answer-from-values.ts — An answer that was picked, with the values it gave the document
src/app/(staff)/documents/generate/_lib/changed-templates.ts — The templates somebody saved after this batch read them: its documents still have the text it was started with
src/app/(staff)/documents/generate/_lib/choose-templates.ts — The batch with these templates. One that is taken out takes with it what was kept for its documents alone: its ticks, its own answers, its wording and its version
src/app/(staff)/documents/generate/_lib/document-asks.ts — Whether a document asks this question now: in its text, to decide a section, or beside its text
src/app/(staff)/documents/generate/_lib/document-at.ts — One document of the batch: a template for a company
src/app/(staff)/documents/generate/_lib/document-problems.ts — What is wrong with the values one document asks, by key: what is typed in the wrong form, and what the server refuses. Under a list of people the key is the list's name; for an answer about one of them see SetupProblem
src/app/(staff)/documents/generate/_lib/code-problems.ts — The values of one document that hold a code which would print as it stands, by their place, whatever box they were typed in
src/app/(staff)/documents/generate/_lib/code-problems.invariants.test.ts — Property test: whatever box holds a code, the bar, the tab and the overview say it and lead there
src/app/(staff)/documents/generate/_lib/text-codes.ts — The codes somebody wrote in the text of a document itself
src/app/(staff)/documents/generate/_lib/keep-picked-person.ts — Changed values, where a detail typed over that of a picked person is marked as this page's own: the person stays picked, with their ID number, and no other document takes the detail over
src/app/(staff)/documents/generate/_lib/keep-settled.ts — The batch with one company's answers as the server settled them: only what somebody chose, and nobody who is gone
src/app/(staff)/documents/generate/_lib/keep-settled.invariants.test.ts — Property test: a reading adds no choice to the batch, and its defaults show where nobody chose
src/app/(staff)/documents/generate/_lib/saved-view.ts — What a saved draft remembers that the person saw of a document
src/app/(staff)/documents/generate/_lib/same-wording.ts — Whether two wordings of a document say the same, whenever they were read
src/app/(staff)/documents/generate/_lib/same-wording.test.ts — Tests for sameWording
src/app/(staff)/documents/generate/_lib/kept-wording.ts — The batch with the wording of every opened document as it is now (wordingOnly). A document that was not opened keeps the wording it came with. The same batch when nothing changed
src/app/(staff)/documents/generate/_lib/lay-wording.ts — A document read again, with what somebody wrote in it before laid over it
src/app/(staff)/documents/generate/_lib/with-answers.ts — The values of a document with the answers given on the page
src/app/(staff)/documents/generate/_lib/gone-fields-text.ts — What a saved draft says about words under a question that is gone
src/app/(staff)/documents/generate/_lib/list-tag.ts — The name the answers keep a live document's list of people under ("repeat.contacts.zz-agents" for repeat.contacts.zz_agents, see liveListName), or null for a list nobody is picked for
src/app/(staff)/documents/generate/_lib/lost-with.ts — The documents somebody wrote in that would go with these, by name ("Consent to act for ZZ Kopi Lane"), so that taking a template or a company out asks first
src/app/(staff)/documents/generate/_lib/next-with-blanks.ts — The next document with a blank after this one: the company's other documents first, then the next companies'. A company nobody opened yet counts, because its blanks are not known. Null when all the others are filled in
src/app/(staff)/documents/generate/_lib/next-with-blanks.test.ts — Tests the order Next blank goes through a batch
src/app/(staff)/documents/generate/_lib/own-answers.ts — The answers that hold for this document only, or none
src/app/(staff)/documents/generate/_lib/picked-values.ts — The people and fees that stand behind a document as it was read, with the values each gave, so that Undo can go back to them
src/app/(staff)/documents/generate/_lib/read-template-again.ts — The batch with one template at another version. Its ticks were given for sections the new text may not have, so they start again; answers stay
src/app/(staff)/documents/generate/_lib/run-batch-item.ts — Makes one draft of a started batch and says how it went. shown: the document as its page showed it, when somebody opened it there
src/app/(staff)/documents/generate/_lib/set-own-answer.ts — Gives one document an answer of its own, or with undefined takes it away, so the document follows the others again. No empty lists are left behind
src/app/(staff)/documents/generate/_lib/set-own-document.ts — The batch's answers with all of one document's own answers changed at once
src/app/(staff)/documents/generate/_lib/set-resolutions.ts — The batch's answers with another list of resolutions for one document
src/app/(staff)/documents/generate/_lib/leave-out-resolutions.ts — The batch's answers with no resolutions given for one document, not even the shared text
src/app/(staff)/documents/generate/_lib/setup-blockers.ts — All that keeps the batch from being made, in words with its place, each once for a company, over the companies whose documents were read. With several companies a line about one of them names it. The server checks everything again
src/app/(staff)/documents/generate/_lib/is-stuck-template.ts — Whether no document can be made from the text a batch was started with, while Setup has a newer one
src/app/(staff)/documents/generate/_lib/at-from-address.ts — The document an address of a batch names (?at=)
src/app/(staff)/documents/generate/_lib/batch-address.ts — The address of a saved batch at one of its documents
src/app/(staff)/documents/generate/_lib/batch-address.invariants.test.ts — Property tests: that address comes back as it was, and nothing else is a way back
src/app/(staff)/documents/generate/_lib/batch-stop.ts — One thing that keeps the batch from being made: its sentence, its few words and its place
src/app/(staff)/documents/generate/_lib/companies-shown.ts — The companies somebody saw a document of, whose pages are sent and sealed; the others were read for the overview only
src/app/(staff)/documents/generate/_lib/companies-shown.test.ts — Tests for companiesShown
src/app/(staff)/documents/generate/_lib/document-place.ts — A place in a document of the batch: a question, a list of people or its first blank
src/app/(staff)/documents/generate/_lib/document-place-of.ts — Where a press on a document of the overview goes
src/app/(staff)/documents/generate/_lib/document-state.ts — How one document stands, in a word: the one answer behind its tab, the overview and the check at the choice of companies
src/app/(staff)/documents/generate/_lib/document-state.invariants.test.ts — Property tests: overview, tabs and the line beside Generate never disagree, and each line leads to its document
src/app/(staff)/documents/generate/_lib/lost-text.ts — The sentence for a document whose own wording does not fit its text any more
src/app/(staff)/documents/generate/_lib/lost-contact-text.ts — What is said when the server did not answer
src/app/(staff)/documents/generate/_lib/printed-text.ts — What a document prints, worked out once, to compare two readings of it
src/app/(staff)/documents/generate/_lib/printed-causes.ts — Of all a document was read from, the parts that can show on its page
src/app/(staff)/documents/generate/_lib/changed-name.ts — What changed, as a sentence names it
src/app/(staff)/documents/generate/_lib/reading-changed-text.ts — What a reading that was overtaken by another answer says; it is done again
src/app/(staff)/documents/generate/_lib/lacks-agreement.ts — Whether a document waits for a service agreement its company does not have
src/app/(staff)/documents/generate/_lib/missing-agreement-text.ts — Which companies have no service agreement yet and what needs one, in two short sentences
src/app/(staff)/documents/generate/_lib/missing-agreement-text.test.ts — Tests for missingAgreementText
src/app/(staff)/documents/generate/_lib/template-attention.ts — Why a template cannot be added to the batch, for its row and its preview
src/app/(staff)/documents/generate/_lib/overview-text.ts — How all documents of the batch stand together, in one line
src/app/(staff)/documents/generate/_lib/state-counts.ts — How many documents of the batch stand how, in words: the one count behind the overview and the bar
src/app/(staff)/documents/generate/_lib/batch-state-of.ts — How any document of the batch stands, for everything on the page that says so
src/app/(staff)/documents/generate/_lib/template-version-text.ts — Which version of a template it is, and since when
src/app/(staff)/documents/generate/_lib/template-version-text.test.ts — Tests for templateVersionText
src/app/(staff)/documents/generate/_lib/use-stays-put.ts — Whether the page must not jump to the document, because somebody uses what is above it
src/app/(staff)/documents/generate/_lib/use-look-again.ts — Reads the companies without a needed service agreement again when somebody comes back to the window, one round at a time
src/app/(staff)/documents/generate/_lib/use-read-ahead.ts — Reads the companies nobody opened yet, one at a time, while nothing else is read
src/app/(staff)/documents/generate/_lib/use-told-stop.ts — What the last press of Generate was answered with, gone once the batch or the step is another
src/app/(staff)/documents/generate/_lib/setup-input.ts — What the server is asked for one company: the templates at the versions the page shows them, with every answer and the sections of each document
src/app/(staff)/documents/generate/_lib/setup-source-text.ts — Where a value of a document that is not made yet came from, in words. Null for one from a firm, a contact or a service, which reads as in a made document
src/app/(staff)/documents/generate/_lib/setup-types.ts — One document as the page holds it. made: as it comes from the answers; live: with what somebody wrote in it. lost: its wording was written in another text than the template has now, so the two could not be brought together
src/app/(staff)/documents/generate/_lib/use-create-batch.ts — Generate: starts the batch when nothing has to be looked at first (checkBatch), and makes the drafts one by one
src/app/(staff)/documents/generate/_lib/check-batch.ts — What has to be looked at before a batch is made: the companies somebody saw are read again, and the first reason is given with the moment it is settled
src/app/(staff)/documents/generate/_lib/check-batch.invariants.test.ts — Property tests: Generate goes on or gives a reason that stands, which is gone with its cause
src/app/(staff)/documents/generate/_lib/what-stops.ts — What the bar beside Generate says and whether the button is off, never without a reason
src/app/(staff)/documents/generate/_lib/with-short-names.ts — A sentence with each company by its short name, and its full stop kept
src/app/(staff)/documents/generate/_lib/with-short-names.test.ts — Tests that a short name keeps the full stop of its sentence and adds none inside one
src/app/(staff)/documents/generate/_lib/is-said-in.ts — Whether some words stand on the screen in a part of the page, not folded away or in a hidden pane
src/app/(staff)/documents/generate/_lib/use-said-in-page.ts — The same, kept up to date while the page changes
src/app/(staff)/documents/generate/_lib/next-cell.ts — Where an arrow key leads in the overview of a batch
src/app/(staff)/documents/generate/_lib/next-cell.test.ts — Tests for nextCell
src/app/(staff)/documents/generate/_lib/use-overview-open.ts — Whether the overview of a batch shows all it has: as it was left last, else always for one company, and for several where the paper has its room under it, until somebody goes to a document from it
src/app/(staff)/documents/generate/_lib/use-latest.ts — State whose newest value can be read at any moment (latest), also between two renders: an answer typed while a reply of the server comes in must not be lost
src/app/(staff)/documents/generate/_lib/use-setup-documents.ts — The documents of a batch before they are made
src/app/(staff)/documents/generate/_lib/use-setup-reader.ts — How the page of a document that is not made yet asks the server about one person or fee. A pick is remembered with the values it gave, so that Undo goes back to the person and not only to their name
src/app/(staff)/documents/generate/_lib/without-key.ts — A record without one of its entries
src/app/(staff)/documents/generate/_lib/wording-only.ts — A document somebody wrote in, as it is kept with the batch: its text, and only the values typed on its page
src/app/(staff)/documents/generate/_lib/before-it-goes.invariants.test.ts — Tests: what changed is named, a document is made only as it was shown, and blanks and unopened ones are said
src/app/(staff)/documents/generate/_lib/moved-message.ts — Why documents have to be looked at again: what somebody else changed and which documents show it, in one sentence
src/app/(staff)/documents/generate/_lib/document-at-key.ts — The name one document of a batch has in a list of them
src/app/(staff)/documents/generate/_lib/document-of-key.ts — The document such a name stands for
src/app/(staff)/documents/generate/_lib/was-opened.ts — Whether somebody opened a document: on this screen, before its draft was saved, or by words of its own
src/app/(staff)/documents/generate/_lib/with-seen.ts — The batch with a trace of each document that was on the screen, which its draft remembers
src/app/(staff)/documents/generate/_lib/document-trace.ts — A short seal of what a document prints and of what it was read from, to tell later whether it changed since it was seen
src/app/(staff)/documents/generate/_lib/is-moved-since.ts — Whether somebody else changed what a document prints since its saved trace
src/app/(staff)/documents/generate/_lib/seen-in-draft.ts — Which documents a saved draft knows as seen, with those that hold answers of their own
src/app/(staff)/documents/generate/_lib/was-opened.invariants.test.ts — Property tests: what was opened stays so through a saved draft, a shared answer opens nothing, and the trace changes only with what is printed
src/app/(staff)/documents/generate/_lib/document-view.ts — What the person at the page has seen of a document: nothing yet, all of it, an older one only they changed, or one somebody else changed since
src/app/(staff)/documents/generate/_lib/few-names.ts — The first three of a list in words, and how many more there are
src/app/(staff)/documents/generate/_lib/setup-input.invariants.test.ts — Tests: answers given back unchanged are the same answers

## src/app/(staff)/documents/generate/actions
src/app/(staff)/documents/generate/actions/generate-batch-item-action.ts — render-one-item server action
src/app/(staff)/documents/generate/actions/renew-batch-item-action.ts — Server action: takes the template of one document as it is now
src/app/(staff)/documents/generate/actions/load-request-contacts-action.ts — Server action: contacts with email for a company's request
src/app/(staff)/documents/generate/actions/start-generation-batch-action.ts — start-batch server action
src/app/(staff)/documents/generate/actions/load-company-summaries-action.ts — Server action: the main details of the picked companies
src/app/(staff)/documents/generate/actions/open-setup-documents-action.ts — The documents one company of the batch would get, as the answers are now. Makes and saves nothing
src/app/(staff)/documents/generate/actions/pick-setup-answer-action.ts — The values a picked person or fee gives the documents of a batch that is not made yet. Saves nothing
src/app/(staff)/documents/generate/actions/pick-setup-people-action.ts — One person to add to a list of a document that is not made yet. Saves nothing

## src/app/(staff)/documents/generated
src/app/(staff)/documents/generated/page.tsx — The list of documents with the person's unfinished generations among the drafts: search, status chips and the table with bulk actions, 50 a page with sorting across pages, limited to the header company (not on a batch link)
src/app/(staff)/documents/generated/page.test.tsx — Tests generated documents paging and sorting from the address

## src/app/(staff)/documents/generated/[id]
src/app/(staff)/documents/generated/[id]/page.tsx — One main action per status (Edit, Send for e-signing, Download signed PDF once signed, Unarchive); Unlock to edit; Rename, Archive, Delete and sending again in the "…" menu; comments behind `?comments=1`
src/app/(staff)/documents/generated/[id]/page.test.tsx — Tests the main action of each status and that Send for e-signing returns here

## src/app/(staff)/documents/generated/[id]/_components
src/app/(staff)/documents/generated/[id]/_components/AddCommentForm.tsx — add-comment form
src/app/(staff)/documents/generated/[id]/_components/ArchiveToggleForm.tsx — Archive or Unarchive button; the main button on an archived document
src/app/(staff)/documents/generated/[id]/_components/CommentList.tsx — comments with status
src/app/(staff)/documents/generated/[id]/_components/DeleteDocumentDialog.test.tsx — Tests the delete dialog: names the document; a blocked one links what stops it and has no Delete
src/app/(staff)/documents/generated/[id]/_components/DeleteDocumentDialog.tsx — Confirms moving a generated document to the recycle bin, with a reason, or says why it cannot be deleted
src/app/(staff)/documents/generated/[id]/_components/DocumentEditor.tsx — Text editor in document mode with sticky save row, Ctrl/Cmd+S and unsaved warning
src/app/(staff)/documents/generated/[id]/_components/DocumentEnvelopesCard.test.tsx — Tests the empty envelopes card, the documents it names and a draft that is not sent
src/app/(staff)/documents/generated/[id]/_components/DocumentEnvelopesCard.tsx — The envelopes a document is in, with every document in each, and which are not sent
src/app/(staff)/documents/generated/[id]/_components/EditorSaveBar.test.tsx — Tests the three save states of the editor save row
src/app/(staff)/documents/generated/[id]/_components/EditorSaveBar.tsx — Sticky row under the editor: unsaved, saving, saved or why a save was refused, Save, and what follows on it
src/app/(staff)/documents/generated/[id]/_components/FinaliseForm.tsx — Finalise button form; secondary where Edit is the main action
src/app/(staff)/documents/generated/[id]/_components/GeneratedMoreMenu.test.tsx — Tests Delete needs permission and an archived document has no Archive in the menu
src/app/(staff)/documents/generated/[id]/_components/GeneratedPdfPreview.tsx — client preview of PDF pages
src/app/(staff)/documents/generated/[id]/_components/ReadOnlyNotice.tsx — What a non-draft shows instead of the editor: Unlock to edit, or a line saying to unarchive it first
src/app/(staff)/documents/generated/[id]/_components/RenameDialog.tsx — Dialog that renames a generated document; Save and Cancel, Escape closes it without saving
src/app/(staff)/documents/generated/[id]/_components/RenameForm.tsx — Rename form inside the dialog: Save stays off until the name changes, Cancel closes it
src/app/(staff)/documents/generated/[id]/_components/ResolveCommentForm.tsx — resolve or reopen button
src/app/(staff)/documents/generated/[id]/_components/UnlockButton.test.tsx — Tests what Unlock to edit says, and that it is blocked while out for signing
src/app/(staff)/documents/generated/[id]/_components/UnlockButton.tsx — "Unlock to edit" button: says what unlocking does, asks the reason; blocked while out for signing
src/app/(staff)/documents/generated/[id]/_components/UnlockForm.tsx — unlock form with required reason
src/app/(staff)/documents/generated/[id]/_components/WordDocumentEditor.test.tsx — Tests the File menu, saving with the latest revision, edits made during a save and a failed save
src/app/(staff)/documents/generated/[id]/_components/DocumentEditor.test.tsx — Tests that History saves the text first, and stays when it could not
src/app/(staff)/documents/generated/[id]/_components/WordDocumentEditor.tsx — In-app Word editor for a Word draft: loads the Word file, saves it back, warns before leaving unsaved edits
src/app/(staff)/documents/generated/[id]/_components/WordDocumentEditorLoader.tsx — Loads the Word editor only in the browser and only when a Word document is opened
src/app/(staff)/documents/generated/[id]/_components/render-pdf-pages.ts — PDF pages at least 600px wide, scrolling sideways on a phone
src/app/(staff)/documents/generated/[id]/_components/GeneratedMoreMenu.tsx — Header "…" menu: rename, send a signed document again, archive, delete, finalised note, vault copy link

## src/app/(staff)/documents/generated/[id]/_lib
src/app/(staff)/documents/generated/[id]/_lib/document-detail-pairs.tsx — Details pairs: Company, Created by, Updated, Signed on, SharePoint (filed, waiting, closed or needs a person)
src/app/(staff)/documents/generated/[id]/_lib/no-pdf-text.test.ts — Tests that the empty-preview text never tells staff to regenerate a finalised or signed document
src/app/(staff)/documents/generated/[id]/_lib/no-pdf-text.ts — The empty-preview text: a draft is sent to Generate documents, a finalised or signed document never is
src/app/(staff)/documents/generated/[id]/_lib/sharepoint-filing-value.tsx — sharePointFilingValue(): "Filed to SharePoint" (a link when https), "Waiting to file", or needs a person
src/app/(staff)/documents/generated/[id]/_lib/title-changed.test.ts — Tests for telling a real rename from the same name, extra spaces or a blank
src/app/(staff)/documents/generated/[id]/_lib/title-changed.ts — True when a typed document name is not blank and really differs from the saved name
src/app/(staff)/documents/generated/[id]/_lib/save-bar-next.ts — What stands beside Save in an editor's bar on a page that goes on from there, and how that page asks the editor to save first
src/app/(staff)/documents/generated/[id]/_lib/use-finalise.tsx — Finalises a document, after a dialog that names what is still open in it

## src/app/(staff)/documents/generated/[id]/actions
src/app/(staff)/documents/generated/[id]/actions/add-document-comment-action.ts — add-comment server action
src/app/(staff)/documents/generated/[id]/actions/archive-generated-action.ts — Server action: archive a generated document
src/app/(staff)/documents/generated/[id]/actions/delete-generated-action.test.ts — Tests the one-time message and plain list address after deleting
src/app/(staff)/documents/generated/[id]/actions/delete-generated-action.ts — Server action: move a generated document to the recycle bin, then open the list
src/app/(staff)/documents/generated/[id]/actions/finalise-generated-action.ts — finalise server action
src/app/(staff)/documents/generated/[id]/actions/rename-generated-action.ts — Server action: rename a generated document
src/app/(staff)/documents/generated/[id]/actions/save-document-content-action.ts — server action that saves edited content
src/app/(staff)/documents/generated/[id]/actions/save-word-content-action.ts — Server action: save the Word file edited in the app
src/app/(staff)/documents/generated/[id]/actions/set-document-comment-status-action.ts — resolve/reopen server action
src/app/(staff)/documents/generated/[id]/actions/unarchive-generated-action.ts — Server action: unarchive a generated document
src/app/(staff)/documents/generated/[id]/actions/unlock-generated-action.ts — unlock server action

## src/app/(staff)/documents/generated/[id]/edit
src/app/(staff)/documents/generated/[id]/edit/page.test.tsx — Tests which editor or notice the edit page shows for each kind and status
src/app/(staff)/documents/generated/[id]/edit/page.tsx — The address a draft was edited at: leads to the last step of Generate documents; other statuses say how to get back to a draft

## src/app/(staff)/documents/generated/[id]/edit/_components
src/app/(staff)/documents/generated/[id]/edit/_components/LiveEditor.tsx — The screen of a draft whose fields and sections still work: ticks and questions at the left, the document at the right

## src/app/(staff)/documents/generated/[id]/edit/_lib

## src/app/(staff)/documents/generated/[id]/edit/actions
src/app/(staff)/documents/generated/[id]/edit/actions/pick-live-answer-action.ts — The values a picked person or fee gives this document
src/app/(staff)/documents/generated/[id]/edit/actions/pick-live-people-action.ts — One person of the company's records to add to a list of a live document; saves nothing
src/app/(staff)/documents/generated/[id]/edit/actions/save-live-document-action.ts — Saves the text, values and sections of a draft with live fields, and prints its PDF again. json is the document as text, because the editor's own objects cannot be sent
src/app/(staff)/documents/generated/[id]/edit/actions/give-effective-date-action.ts — Puts the effective date typed in a document into its agreement, at a press
src/app/(staff)/documents/generated/[id]/edit/actions/pick-live-sections-action.ts — Sections of the library or in own words, made for this draft and signed; saves nothing

## src/app/(staff)/documents/generated/[id]/editor-file
src/app/(staff)/documents/generated/[id]/editor-file/route.ts — GET route that gives the in-app editor the Word file (not a download, not audited)

## src/app/(staff)/documents/generated/[id]/file
src/app/(staff)/documents/generated/[id]/file/route.ts — PDF route (inline preview and download)

## src/app/(staff)/documents/generated/_components
src/app/(staff)/documents/generated/_components/BulkResultDialog.test.tsx — Tests that the bulk result lists only the documents not done, with links, and how many more were left out
src/app/(staff)/documents/generated/_components/BulkResultDialog.tsx — What a bulk action did not do, per document, with why and a link to what stops it
src/app/(staff)/documents/generated/_components/DraftBatchDetails.tsx — An unfinished batch opened in its row: its companies, documents and how far each is
src/app/(staff)/documents/generated/_components/GeneratedBulkBar.actions.test.tsx — Tests bulk action failures, the Finalise count, Send visibility and opening the wizard, and zip reasons
src/app/(staff)/documents/generated/_components/GeneratedBulkBar.test.tsx — Tests which bulk actions show for the ticked documents and permissions
src/app/(staff)/documents/generated/_components/GeneratedBulkBar.tsx — Bulk actions for ticked documents: finalise, archive, unarchive, delete, download zip, send for e-signing
src/app/(staff)/documents/generated/_components/GeneratedSelectAll.tsx — "Select all on this page" box above the generated documents table
src/app/(staff)/documents/generated/_components/GeneratedStatusChips.tsx — Component: generated status chips
src/app/(staff)/documents/generated/_components/GeneratedTable.test.tsx — Tests the Signed on column, the tick boxes and what each row opens
src/app/(staff)/documents/generated/_components/GeneratedTable.tsx — The generated documents table with tick boxes and the bulk action bar; a generation that has made nothing yet says its step, has Discard in a menu, and opens in place to its documents

## src/app/(staff)/documents/generated/_lib
src/app/(staff)/documents/generated/_lib/bulk-result-text.test.ts — Tests the one-line summary of a bulk action
src/app/(staff)/documents/generated/_lib/bulk-result-text.ts — One-line summary of a bulk action, for example "3 archived, 1 skipped: already archived"
src/app/(staff)/documents/generated/_lib/download-generated-zip.test.ts — Tests the browser side of the zip download
src/app/(staff)/documents/generated/_lib/download-generated-zip.ts — Fetches the zip of ticked documents and saves it; returns what was left out, why, and how many more
src/app/(staff)/documents/generated/_lib/generated-list-href.test.ts — tests for it
src/app/(staff)/documents/generated/_lib/generated-list-href.ts — list URL for the filters (status, search, batch)
src/app/(staff)/documents/generated/_lib/read-generated-filters.test.ts — tests for read generated filters
src/app/(staff)/documents/generated/_lib/read-generated-filters.ts — Reads ?status=, ?q= and ?batch= from the URL. Unknown values fall back to showing everything
src/app/(staff)/documents/generated/_lib/listed-row-href.ts — Where a row of the list of documents leads

## src/app/(staff)/documents/generated/actions
src/app/(staff)/documents/generated/actions/bulk-generated-action.ts — Server action: one bulk action over ticked documents, one outcome per document
src/app/(staff)/documents/generated/actions/discard-drafts-action.ts — Server action: discards the ticked drafts that have made nothing yet, one outcome per draft
src/app/(staff)/documents/generated/actions/load-draft-documents-action.ts — Server action: the documents of one of the person's unfinished batches
src/app/(staff)/documents/generated/actions/load-draft-states-action.ts — Server action: how the documents of a few of its companies stand
src/app/(staff)/documents/generated/_data/load-draft-states.ts — How each document of a saved batch stands, made and said as step 3 does
src/app/(staff)/documents/generated/_lib/states-at-once.ts — How many companies one call of load-draft-states-action reads
src/app/(staff)/documents/generated/_lib/use-draft-states.ts — The states of a batch opened in the list, a few companies at a time
src/app/(staff)/documents/generated/actions/send-generated-for-signing-action.ts — Server action: start a draft envelope from ticked documents and return its id

## src/app/(staff)/documents/generated/download
src/app/(staff)/documents/generated/download/route.test.ts — Tests the zip route: file, refusal message, no error text on failure
src/app/(staff)/documents/generated/download/route.ts — POST route: the PDFs of ticked documents as one zip

## src/app/(staff)/documents/intake
src/app/(staff)/documents/intake/page.tsx — Intake inbox: pending items from forms, BizFile, documents, email and agents, 50 a page; open one to accept or reject each change

## src/app/(staff)/documents/intake/_components
src/app/(staff)/documents/intake/_components/IntakeAgentActions.tsx — Agent items have no field rows
src/app/(staff)/documents/intake/_components/IntakeDecisionButtons.tsx — Accept and Reject for one field
src/app/(staff)/documents/intake/_components/IntakeDetail.tsx — The selected item: its kind and target-record pills, what it would change, and the decision for each change
src/app/(staff)/documents/intake/_components/IntakeDetail.test.tsx — Tests for a BizFile new company: Create company, no Now column, edit buttons, permission reason; and a field an automation filled in
src/app/(staff)/documents/intake/_components/IntakeFieldRow.tsx — One change: the label, what is on file now (struck through once accepted) and the incoming value; a new company shows only what was read, with Edit
src/app/(staff)/documents/intake/_components/IntakeFieldEdit.tsx — Edit control that corrects one detail of a new company read from a BizFile before it is created
src/app/(staff)/documents/intake/_components/IntakeLinkRecord.tsx — the item card's "…" with Link to a record: a dialog that searches companies and contacts and links by id
src/app/(staff)/documents/intake/_components/IntakeList.tsx — Pending items, newest first, with the pager
src/app/(staff)/documents/intake/_components/IntakeProposalActions.tsx — Reject all and Apply accepted changes for one intake item; for a BizFile new company Discard and Create company, then opens the company
src/app/(staff)/documents/intake/_components/IntakeSourceChips.tsx — Source filter
src/app/(staff)/documents/intake/_components/VaultReviewLink.tsx — Line on the intake inbox that says how many vault files wait for review and links to them

## src/app/(staff)/documents/intake/_lib
src/app/(staff)/documents/intake/_lib/intake-action-result.ts — What a person reads when an intake action fails
src/app/(staff)/documents/intake/_lib/intake-href.ts — The inbox address for one source (null is All), with its page and open item
src/app/(staff)/documents/intake/_lib/intake-href.test.ts — Tests for intakeHref
src/app/(staff)/documents/intake/page.test.tsx — Tests that the inbox opens with nothing selected for an empty ?item=
src/app/(staff)/documents/intake/_lib/resource-label.ts — The name of the record an intake item would change, as the detail pill shows it, including the agent billing, delete, member, setting, backup and onboarding items
src/app/(staff)/documents/intake/_lib/intake-target-label.ts — The record an intake item would change, for the second pill ("New contact", "Company profile", "New company", "New service", "Send for signing", or the resource name such as "Billing occurrence")
src/app/(staff)/documents/intake/_lib/revalidate-intake.ts — Refreshes the inbox and the company pages, which an applied change can touch

## src/app/(staff)/documents/intake/actions
src/app/(staff)/documents/intake/actions/approve-agent-action.ts — Approves an agent item that has an applier; the approving person is recorded and the change is applied
src/app/(staff)/documents/intake/actions/decide-field-action.ts — Accepts or rejects one field
src/app/(staff)/documents/intake/actions/edit-field-action.ts — server action: corrects one detail of a BizFile new company
src/app/(staff)/documents/intake/actions/link-record-action.ts — server action that links an intake item to a record.
src/app/(staff)/documents/intake/actions/reject-proposal-action.ts — Reject all, or Reject on an agent item

## src/app/(staff)/documents/vault
src/app/(staff)/documents/vault/page.tsx — passes the "…" filters menu to the queue table

## src/app/(staff)/documents/vault/[id]
src/app/(staff)/documents/vault/[id]/page.test.tsx — Tests that an approved file's page reads Approved, also in the bin, and that the e-signing link returns to the document
src/app/(staff)/documents/vault/[id]/page.tsx — "…" menu for bin, file facts in the History tab; the e-signing link returns here on Cancel

## src/app/(staff)/documents/vault/[id]/_components
src/app/(staff)/documents/vault/[id]/_components/PageImage.tsx — An image document page. The file is served by our own route, so it is not run through the image optimiser
src/app/(staff)/documents/vault/[id]/_components/VaultBinButton.tsx — move to bin or restore
src/app/(staff)/documents/vault/[id]/_components/VaultDetailTabs.test.ts — tests the remembered side tab
src/app/(staff)/documents/vault/[id]/_components/VaultDetailTabs.tsx — the four panels of the side column
src/app/(staff)/documents/vault/[id]/_components/VaultDetailsForm.tsx — Edits the name, category, sub-category, company and contact links of a document
src/app/(staff)/documents/vault/[id]/_components/VaultDuplicateCard.tsx — possible duplicate and decisions
src/app/(staff)/documents/vault/[id]/_components/VaultExtractedPanel.tsx — the Extracted tab: the mockup's six inputs and Save corrections
src/app/(staff)/documents/vault/[id]/_components/VaultFacts.tsx — The facts about the file, read-only, at the top of the File details dialog
src/app/(staff)/documents/vault/[id]/_components/VaultFormMessage.tsx — result line under a form
src/app/(staff)/documents/vault/[id]/_components/VaultHistoryList.tsx — history list, with a line when older entries were left out
src/app/(staff)/documents/vault/[id]/_components/VaultHistoryList.test.tsx — Tests the line that says older entries were left out
src/app/(staff)/documents/vault/[id]/_components/VaultLinkForm.tsx — the link-a-document form, shown in the dialog opened from the header "…"
src/app/(staff)/documents/vault/[id]/_components/VaultLinksPanel.tsx — linked documents and link form
src/app/(staff)/documents/vault/[id]/_components/VaultPageText.tsx — The text the reader found on one page. With marks on, each match of the search term is highlighted
src/app/(staff)/documents/vault/[id]/_components/VaultPdfPage.tsx — Draws one page of a loaded PDF on a canvas. A page change or unmount cancels the draw in progress
src/app/(staff)/documents/vault/[id]/_components/VaultTagChip.tsx — one tag with remove
src/app/(staff)/documents/vault/[id]/_components/VaultTagForm.tsx — adds a tag
src/app/(staff)/documents/vault/[id]/_components/VaultTagsPanel.tsx — tags and add-tag form
src/app/(staff)/documents/vault/[id]/_components/VaultThumbs.tsx — Page thumbnails. The column stays in place while the page column scrolls (see vault.css)
src/app/(staff)/documents/vault/[id]/_components/VaultUnlinkButton.tsx — removes one link
src/app/(staff)/documents/vault/[id]/_components/VaultViewer.tsx — the viewer: Hide highlights and All pages; the page text card follows the showText prop
src/app/(staff)/documents/vault/[id]/_components/VaultViewerNav.tsx — Previous and Next, with the page position in between
src/app/(staff)/documents/vault/[id]/_components/VaultMoreMenu.tsx — header "…": Find in this document, Page text, Link document, File details, then a divider and Move to bin

## src/app/(staff)/documents/vault/[id]/_lib
src/app/(staff)/documents/vault/[id]/_lib/clamp-page.ts — keeps a page number in range
src/app/(staff)/documents/vault/[id]/_lib/merge-option-list.test.ts — unit test for the picker merge
src/app/(staff)/documents/vault/[id]/_lib/merge-option-list.ts — adds current values missing from a picker
src/app/(staff)/documents/vault/[id]/_lib/split-highlight-many.test.ts — tests for splitHighlightMany
src/app/(staff)/documents/vault/[id]/_lib/split-highlight-many.ts — splits text on several terms
src/app/(staff)/documents/vault/[id]/_lib/split-highlight.test.ts — unit tests for highlight split and page clamp
src/app/(staff)/documents/vault/[id]/_lib/split-highlight.ts — splits page text around search matches
src/app/(staff)/documents/vault/[id]/_lib/use-pdf-document.ts — loads a PDF once in the browser

## src/app/(staff)/documents/vault/[id]/file
src/app/(staff)/documents/vault/[id]/file/route.ts — streams a vault file (GET)

## src/app/(staff)/documents/vault/[id]/file/_lib
src/app/(staff)/documents/vault/[id]/file/_lib/build-vault-file-headers.ts — headers for file responses
src/app/(staff)/documents/vault/[id]/file/_lib/build-vault-file-headers.test.ts — Vault header test (renamed from content-disposition.test.ts)

## src/app/(staff)/documents/vault/_components
src/app/(staff)/documents/vault/_components/VaultFilterFields.tsx — client category and company selects inside the popover
src/app/(staff)/documents/vault/_components/VaultFilterForm.tsx — search and filter chips only
src/app/(staff)/documents/vault/_components/VaultFoldersView.test.tsx — Tests the approved and pending labels in the client folders view
src/app/(staff)/documents/vault/_components/VaultFoldersView.tsx — client folders view, the open folder's documents 50 a page; the folders heading carries a "SharePoint mirroring comes after launch" tooltip
src/app/(staff)/documents/vault/_components/VaultQueueTable.tsx — takes a `more` slot after Columns
src/app/(staff)/documents/vault/_components/VaultRequestButton.tsx — drawer that picks a client and opens its Documents tab
src/app/(staff)/documents/vault/_components/VaultSearchView.tsx — Search inside: large search field and Best match card with snippets (the first 12, and how many match)
src/app/(staff)/documents/vault/_components/VaultSearchView.test.tsx — Tests that a search says how many match when only the first 12 are listed
src/app/(staff)/documents/vault/_components/VaultStatusTiles.tsx — Status tiles. Each one is a link that sets the status filter and keeps the other filters
src/app/(staff)/documents/vault/_components/VaultViewTabs.tsx — The two views of the vault: the processing queue, and search inside documents
src/app/(staff)/documents/vault/_components/VaultMoreFilters.tsx — "…" menu after Columns with the category and company filters
src/app/(staff)/documents/vault/_components/VaultNoAiNotice.tsx — a plain notice that no AI connector is set up (or a default must be chosen), so the vault reads nothing
src/app/(staff)/documents/vault/_components/VaultFolderClientPicker.tsx — the client picker that Client folders show before a client is chosen
src/app/(staff)/documents/vault/_components/VaultNoAiNotice.test.tsx — tests for VaultNoAiNotice

## src/app/(staff)/documents/vault/_components/financial
src/app/(staff)/documents/vault/_components/financial/FinancialHeaderFields.tsx — The header of a reading: who, which number, the dates, the currency and the three totals
src/app/(staff)/documents/vault/_components/financial/FinancialLineRow.tsx — One line item: description, quantity, unit price and amount
src/app/(staff)/documents/vault/_components/financial/FinancialLinesEditor.tsx — The line items table with add and remove
src/app/(staff)/documents/vault/_components/financial/FinancialModelSelect.tsx — The AI model picker
src/app/(staff)/documents/vault/_components/financial/FinancialReadButton.tsx — "Read as invoice or receipt": the AI reads the page text of the document and the details go to review
src/app/(staff)/documents/vault/_components/financial/FinancialReviewForm.tsx — The review screen for one document's financial reading: header, line items, live totals, save and approve
src/app/(staff)/documents/vault/_components/financial/FinancialSection.tsx — The financial card of a vault document: the review form (read by AI or typed by hand) and the read button
src/app/(staff)/documents/vault/_components/financial/FinancialStatusPill.tsx — The review status of a financial reading as a pill
src/app/(staff)/documents/vault/_components/financial/FinancialTotalsSummary.tsx — The totals as worked out from the lines and the three totals boxes, with any findings listed under them
src/app/(staff)/documents/vault/_components/financial/FinancialUploadOptionsPanel.tsx — AI model and "Additional context" only
src/app/(staff)/documents/vault/_components/financial/add-draft-line.ts — The draft with one more blank line at the end
src/app/(staff)/documents/vault/_components/financial/blank-to-null-text.ts — Trimmed text, or null when it is blank
src/app/(staff)/documents/vault/_components/financial/compute-live-totals.ts — Totals as the person types them, using the same check the server runs
src/app/(staff)/documents/vault/_components/financial/draft-from-view.ts — The form's starting copy: the stored reading, or an empty one with a single blank line for a document not yet read
src/app/(staff)/documents/vault/_components/financial/draft-line-ops.test.ts — Tests for review draft
src/app/(staff)/documents/vault/_components/financial/draft-to-payload.ts — The payload the save action takes
src/app/(staff)/documents/vault/_components/financial/financial-draft.ts — The review form's working copy
src/app/(staff)/documents/vault/_components/financial/financial-panel-mode.test.ts — Tests for financialPanelMode
src/app/(staff)/documents/vault/_components/financial/financial-panel-mode.ts — What the financial card of a vault document shows
src/app/(staff)/documents/vault/_components/financial/format-optional-money.ts — Money for the summary: "Not entered" when there is no amount
src/app/(staff)/documents/vault/_components/financial/mismatch-keys.ts — Keys of the lines whose entered amount differs from quantity times unit price (beyond a cent)
src/app/(staff)/documents/vault/_components/financial/new-draft-line.ts — A blank line with a key that stays the same while the person types in it
src/app/(staff)/documents/vault/_components/financial/remove-draft-line.ts — The draft without the line with this key
src/app/(staff)/documents/vault/_components/financial/update-draft-line.ts — The draft with the named fields of one line changed

## src/app/(staff)/documents/vault/_lib
src/app/(staff)/documents/vault/_lib/enum-options.ts — Select options for an enum list, with a first "Not set" choice that clears the field
src/app/(staff)/documents/vault/_lib/financial-error-result.test.ts — Tests for financialErrorResult
src/app/(staff)/documents/vault/_lib/financial-error-result.ts — A thrown error as the short message the financial screens show
src/app/(staff)/documents/vault/_lib/financial-write-message.test.ts — Tests for financialWriteMessage
src/app/(staff)/documents/vault/_lib/financial-write-message.ts — What a person reads after saving or approving: done now, or sent to a person with approval (an agent's call)
src/app/(staff)/documents/vault/_lib/form-value.ts — The trimmed text of one form field, or null when it is missing or blank
src/app/(staff)/documents/vault/_lib/form-values.ts — Every non-blank value of a multiple-select field
src/app/(staff)/documents/vault/_lib/queue-status-tone.ts — Pill colour for a queue label. Unknown labels are grey
src/app/(staff)/documents/vault/_lib/read-vault-list-params.ts — Reads the vault list filters from the URL. Unknown values fall back to the defaults
src/app/(staff)/documents/vault/_lib/revalidate-vault.ts — Refreshes the vault list and one document after a change
src/app/(staff)/documents/vault/_lib/tag-tone.test.ts — tests for tag tone
src/app/(staff)/documents/vault/_lib/tag-tone.ts — Pill colour for a tag colour. Grey is the default
src/app/(staff)/documents/vault/_lib/to-queue-row.test.ts — tests for to queue row
src/app/(staff)/documents/vault/_lib/to-queue-row.ts — One queue row, with the words and formats the screen shows
src/app/(staff)/documents/vault/_lib/to-vault-action-state.ts — Maps a thrown error to the form state. Only app errors (whose messages are written for people) are shown
src/app/(staff)/documents/vault/_lib/vault-action-state.ts — What a vault form gets back from its server action
src/app/(staff)/documents/vault/_lib/vault-event-label.test.ts — tests for vault event label
src/app/(staff)/documents/vault/_lib/vault-event-label.ts — The history line for an event type. Unknown types read as plain words
src/app/(staff)/documents/vault/_lib/vault-filter-labels.test.ts — Tests for vaultFilterLabels
src/app/(staff)/documents/vault/_lib/vault-filter-labels.ts — The status, category and company filters that are on, in plain words, for the empty list
src/app/(staff)/documents/vault/_lib/vault-href.test.ts — tests for vault href
src/app/(staff)/documents/vault/_lib/vault-href.ts — The vault list address for these filters, with the defaults left out. Overrides replace single fields
src/app/(staff)/documents/vault/_lib/save-extracted-reading.ts — Saves the Extracted tab's vendor, number, date and amount as the financial reading, only when one changed

## src/app/(staff)/documents/vault/actions
src/app/(staff)/documents/vault/actions/add-vault-tag-action.ts — server action: add vault tag
src/app/(staff)/documents/vault/actions/approve-financial-action.ts — Approves the financial details of a document
src/app/(staff)/documents/vault/actions/decide-vault-duplicate-action.ts — server action: decide vault duplicate
src/app/(staff)/documents/vault/actions/link-vault-document-action.ts — server action: link vault document
src/app/(staff)/documents/vault/actions/read-financial-action.test.ts — Tests the not-set-up and needs-a-default messages
src/app/(staff)/documents/vault/actions/read-financial-action.ts — Reads one document as an invoice, receipt or bill with the AI connector
src/app/(staff)/documents/vault/actions/remove-vault-tag-action.ts — server action: remove vault tag
src/app/(staff)/documents/vault/actions/save-financial-action.ts — Saves a person's corrections to the financial details of a document
src/app/(staff)/documents/vault/actions/set-vault-deleted-action.ts — Moves a document to the bin (form field mode "delete") or back out of it (mode "restore")
src/app/(staff)/documents/vault/actions/unlink-vault-document-action.ts — server action: unlink vault document
src/app/(staff)/documents/vault/actions/update-vault-document-action.ts — Saves the details form of a vault document. Blank company and category mean "none"
src/app/(staff)/documents/vault/actions/upload-vault-file-action.ts — Uploads one file from the upload screen. The screen sends the files one at a time, so each has its own result
src/app/(staff)/documents/vault/actions/save-extracted-action.ts — Server action for Save corrections on the Extracted tab (reading, then type and company)

## src/app/(staff)/documents/vault/upload
src/app/(staff)/documents/vault/upload/page.tsx — upload screen; the top-bar company starts chosen
src/app/(staff)/documents/vault/upload/page.test.tsx — Tests that the top-bar company starts chosen

## src/app/(staff)/documents/vault/upload/_components
src/app/(staff)/documents/vault/upload/_components/UploadChoiceChips.tsx — merge and no-AI toggle pills under the drop zone
src/app/(staff)/documents/vault/upload/_components/VaultDropZone.tsx — drop zone and file picker
src/app/(staff)/documents/vault/upload/_components/VaultFileRow.tsx — one file with progress and outcome
src/app/(staff)/documents/vault/upload/_components/VaultUploadPanel.tsx — files send on pick; opens on the given company; Reading menu on the Extraction card
src/app/(staff)/documents/vault/upload/_components/VaultUploadPanel.test.tsx — Tests that the panel opens on the given company and offers the no-AI box only with a model
src/app/(staff)/documents/vault/upload/_components/UploadReadingMenu.tsx — "…" menu on the Extraction card with the Reading select

## src/app/(staff)/documents/vault/upload/_lib
src/app/(staff)/documents/vault/upload/_lib/add-picked-file.ts — picked file row; over 25 MB fails at once
src/app/(staff)/documents/vault/upload/_lib/build-upload-form.test.ts — Tests for buildUploadForm
src/app/(staff)/documents/vault/upload/_lib/build-upload-form.ts — The form data for one upload call: the files and every option, under the names the upload action reads
src/app/(staff)/documents/vault/upload/_lib/run-upload-queue.ts — sends files one at a time
src/app/(staff)/documents/vault/upload/_lib/upload-helpers.test.ts — unit tests for picked files and progress
src/app/(staff)/documents/vault/upload/_lib/upload-options.ts — The choices made on the upload screen, sent with each file
src/app/(staff)/documents/vault/upload/_lib/upload-progress.ts — progress width per file state
src/app/(staff)/documents/vault/upload/_lib/waiting-bytes.test.ts — Tests for the waiting-files size
src/app/(staff)/documents/vault/upload/_lib/waiting-bytes.ts — Total size of the files waiting to upload (for the 28 MB merge check)

## src/app/(staff)/money/agreements/_components
src/app/(staff)/money/agreements/_components/AgreementCompanyPicker.tsx — Step one of a new agreement: pick the client (a GET form that puts the company in the address)
src/app/(staff)/money/agreements/_components/BatchWaiting.tsx — On an agreement started from Generate documents: the way back to that batch
src/app/(staff)/money/agreements/_lib/batch-back-href.ts — The way back to the batch an agreement was started from, or null for any other address
src/app/(staff)/money/agreements/_components/AgreementFilters.tsx — The agreements Filters button: status and renewing soon, as a GET form
src/app/(staff)/money/agreements/_components/no-client-chosen.ts — The message under the client box when Continue is pressed with no client

## src/app/(staff)/money/agreements/new
src/app/(staff)/money/agreements/new/page.tsx — New agreement page: choose the client, then the agreement form
src/app/(staff)/money/agreements/new/page.test.ts — Tests that a refusal still shows the way back to the documents that wait

## src/app/(staff)/money/agreements
src/app/(staff)/money/agreements/page.tsx — Money > Agreements: every service agreement, or those of the company picked in the header, with search, status and renewing-soon filters, sortable columns, pages and New agreement
src/app/(staff)/money/agreements/page.test.tsx — Checks the agreements list follows the header company, keeps its filters in links and labels cancelled agreements

## src/app/(staff)/money/agreements/[id]
src/app/(staff)/money/agreements/[id]/page.tsx — One service agreement: terms, services and fees, letter, signing and activation; breadcrumb to the company's agreements on its Billing tab
src/app/(staff)/money/agreements/[id]/page.test.tsx — Checks the breadcrumb goes to the company's agreements on its Billing tab

## src/app/(staff)/money/agreements/[id]/_components
src/app/(staff)/money/agreements/[id]/_components/ActivateAgreementButton.tsx — Activate agreement button component of the agreements screen.
src/app/(staff)/money/agreements/[id]/_components/ActivateWithoutSigningForm.tsx — Activate without signing: a dialog that asks for the reason before a draft with an unsigned letter becomes services
src/app/(staff)/money/agreements/[id]/_components/ActivateWithoutSigningForm.test.tsx — Test: the dialog says this version of the letter has not been signed
src/app/(staff)/money/agreements/[id]/_components/AgreementActivationCard.tsx — Activation card: Activate services once the letter is signed, else Activate without signing; shows the live service count
src/app/(staff)/money/agreements/[id]/_components/AgreementActivationCard.test.tsx — Checks a cancelled agreement reads Terminated or Cancelled draft, and which activation button a draft shows
src/app/(staff)/money/agreements/[id]/_components/AgreementDraftEditor.tsx — Editor for a draft agreement: the letter fields and the fee lines
src/app/(staff)/money/agreements/[id]/_components/AgreementItemsCard.tsx — Services card of an agreement: the service items and their fees
src/app/(staff)/money/agreements/[id]/_components/AgreementLetterCard.tsx — Card for the agreement letter: generate it and see the missing details
src/app/(staff)/money/agreements/[id]/_components/AgreementLetterCard.test.tsx — Regression: no letter to open before there is one
src/app/(staff)/money/agreements/[id]/_components/AgreementSigningCard.tsx — Card to send the agreement letter for signing and follow the envelope
src/app/(staff)/money/agreements/[id]/_components/AgreementSigningCard.test.tsx — Tests what the card says of shared-link and emailed signers
src/app/(staff)/money/agreements/[id]/_components/AgreementSummaryCard.tsx — Agreement card: the primary company and the agreement's key facts
src/app/(staff)/money/agreements/[id]/_components/AgreementSummaryCard.test.tsx — Regression: everybody who signs is named, representative or not
src/app/(staff)/money/agreements/[id]/_components/GenerateLetterButton.tsx — Generate letter button component of the agreements screen.
src/app/(staff)/money/agreements/[id]/_components/SendForSigningButton.tsx — Send for signing button component of the agreements screen.
src/app/(staff)/money/agreements/[id]/_components/AddJoinedButton.tsx — Puts whoever joined the company since the letter was made into it
src/app/(staff)/money/agreements/[id]/_components/TerminateAgreementForm.tsx — Cancel draft or Terminate dialog: says which services end and that billing stops; the reason is kept in the audit log
src/app/(staff)/money/agreements/[id]/_components/TerminateAgreementForm.test.tsx — Checks the wording for cancelling a draft against terminating an effective agreement

## src/app/(staff)/money/agreements/[id]/_lib
src/app/(staff)/money/agreements/[id]/_lib/draft-state-from-view.ts — Draft state from view helper for the agreements screen.
src/app/(staff)/money/agreements/[id]/_lib/signed-letter-text.ts — Which letter from Generate documents was signed for a draft agreement, when, and that it did not activate it
src/app/(staff)/money/agreements/[id]/_lib/draft-stamp.ts — What an agreement says, as Save draft stores it, in one text: another text means it was changed

## src/app/(staff)/money/agreements/[id]/actions
src/app/(staff)/money/agreements/[id]/actions/activate-agreement-action.ts — Activate agreement server action for the agreements screen.
src/app/(staff)/money/agreements/[id]/actions/activate-agreement-action.test.ts — Checks the activate action passes the typed reason to the service
src/app/(staff)/money/agreements/[id]/actions/generate-letter-action.ts — Generate letter server action for the agreements screen.
src/app/(staff)/money/agreements/[id]/actions/send-for-signing-action.ts — Send for signing server action for the agreements screen.
src/app/(staff)/money/agreements/[id]/actions/terminate-agreement-action.ts — Terminate agreement server action for the agreements screen.
src/app/(staff)/money/agreements/[id]/actions/update-agreement-draft-action.ts — Update agreement draft server action for the agreements screen.
src/app/(staff)/money/agreements/[id]/actions/update-agreement-draft-action.test.ts — Saves the people of the draft, or those ticked where they are chosen again
src/app/(staff)/money/agreements/[id]/actions/generate-letter-action.test.ts — What is empty in the letter is named in words, a field nobody knows as it was typed

## src/app/(staff)/money/agreements/_lib
src/app/(staff)/money/agreements/_lib/agreement-effective-text.ts — the one effective date text the agreement page shows (set date, else activation day, else on signing)
src/app/(staff)/money/agreements/_lib/agreement-effective-sentence.test.ts — unit tests for the effective-date sentence
src/app/(staff)/money/agreements/_lib/agreement-effective-sentence.ts — the Activation card's effective-date sentence (since, takes effect on, or from signing)
src/app/(staff)/money/agreements/_lib/agreement-effective-text.test.ts — unit tests for the agreement effective date text
src/app/(staff)/money/agreements/_lib/agreement-filter-items.ts — The removable chips for the agreements filters
src/app/(staff)/money/agreements/_lib/agreement-filters.test.ts — Tests for reading, linking and labelling the agreements filters
src/app/(staff)/money/agreements/_lib/agreement-status-options.ts — Choices of the agreements Status filter
src/app/(staff)/money/agreements/_lib/agreements-list-href.ts — The agreements list address for a search and filters
src/app/(staff)/money/agreements/_lib/parse-agreement-filters.ts — Read the agreements search and filters from the address
src/app/(staff)/money/agreements/_lib/agreement-status-view.test.ts — Tests for agreement status view (agreements).
src/app/(staff)/money/agreements/_lib/agreement-status-view.ts — Label and tone of an agreement's status (a cancelled one reads Terminated or Cancelled draft)
src/app/(staff)/money/agreements/_lib/build-draft-payload.ts — Build draft payload helper for the agreements screen.
src/app/(staff)/money/agreements/_lib/form-list.ts — Form list helper for the agreements screen.
src/app/(staff)/money/agreements/_lib/revalidate-agreement.ts — Revalidate agreement helper for the agreements screen.
src/app/(staff)/money/agreements/_lib/parse-agreement-fee-cents.test.ts — Its test (renamed)
src/app/(staff)/money/agreements/_lib/parse-agreement-fee-cents.ts — Forgiving agreement fee parser (renamed from parse-amount-cents.ts)

## src/app/(staff)/money/billing
src/app/(staff)/money/billing/page.tsx — Billing: occurrences with status tabs, search, bulk actions, the coverage banner and the accounting cards; All companies clears the top-bar company
src/app/(staff)/money/billing/page.test.tsx — Tests the All companies redirect, the empty-tab wording, the totals row per tab and the subtitle

## src/app/(staff)/money/billing/_components
src/app/(staff)/money/billing/_components/AccountingSystemCard.tsx — connectors and CSV export card
src/app/(staff)/money/billing/_components/BillingBulkBar.tsx — billed date and invoice reference for the lines it lists and totals; posts exactly those lines
src/app/(staff)/money/billing/_components/BillingCoverageBanner.tsx — banner shows short company names.
src/app/(staff)/money/billing/_components/BillingRowActions.tsx — Waive button on open rows only, empty on billed and waived rows.
src/app/(staff)/money/billing/_components/BillingRowCell.tsx — company cell whose click opens a details dialog (fee line, period, amount, status, invoice reference) with Defer, Enter quantity and Reopen
src/app/(staff)/money/billing/_components/BillingSearchForm.tsx — search box plus a "…" menu holding the company, family and date filters.
src/app/(staff)/money/billing/_components/BillingSelectionProvider.tsx — holds ticked rows for head button and table (toggle, set all, clear)
src/app/(staff)/money/billing/_components/BillingStatusTabs.tsx — status tabs with counts, in two groups: outcomes (Open, Billed, Waived, Cancelled, All) and open timings (Upcoming, Due, Overdue)
src/app/(staff)/money/billing/_components/BillingStatusTabs.test.tsx — Test: the five status tabs wrap three to a line on phone; the timing tabs stay compact
src/app/(staff)/money/billing/_components/BillingTable.tsx — billing table: a checkbox on open lines only (no select column when none is open); company cell uses `BillingRowCell`.
src/app/(staff)/money/billing/_components/BillingTable.test.tsx — Test: tick boxes only for open lines; the fee line is not cut to one line
src/app/(staff)/money/billing/_components/DeferDialog.tsx — defer dialog naming the fee line, period and amount, with its form
src/app/(staff)/money/billing/_components/DeferForm.tsx — Defer form component of the billing screen.
src/app/(staff)/money/billing/_components/MarkBilledButton.tsx — head "Mark N as billed" button; marks only ticked rows that are on the page and open, and drops other ticks
src/app/(staff)/money/billing/_components/MarkBilledButton.test.tsx — Test: the disabled Mark as billed button says to tick open lines, or that the page has none to mark (pointing to the Open tab only when another tab has open lines)
src/app/(staff)/money/billing/_components/OutsideEngagementCard.tsx — outside-the-engagement card with an Add fee or Review button per company
src/app/(staff)/money/billing/_components/QuantityDialog.tsx — Enter quantity button and dialog for one tiered occurrence.
src/app/(staff)/money/billing/_components/QuantityForm.tsx — quantity entry form.
src/app/(staff)/money/billing/_components/QuantityModal.tsx — controlled quantity dialog (QuantityDialog wraps it), optionally showing the line it is for
src/app/(staff)/money/billing/_components/ReopenButton.tsx — reopen button
src/app/(staff)/money/billing/_components/WaiveDialog.tsx — waive dialog naming the fee line, period and amount, with its form
src/app/(staff)/money/billing/_components/WaiveForm.tsx — Waive form component of the billing screen.
src/app/(staff)/money/billing/_components/BillingBulkBar.test.tsx — Test: Mark as billed posts exactly the lines it lists
src/app/(staff)/money/billing/_components/BillingBulkList.tsx — The lines about to be marked as billed, with their total
src/app/(staff)/money/billing/_components/BillingSelectAll.tsx — The box that ticks every open billing line on the page
src/app/(staff)/money/billing/_components/OccurrenceSummary.tsx — Company, service, fee line, period, date and amount of one billing line, shown in its dialogs
src/app/(staff)/money/billing/_components/billing-pieces.test.tsx — Test: select-all counts open lines only; the line summary shows fee line, period and amount; outside-the-engagement counts skip zeroes

## src/app/(staff)/money/billing/_lib
src/app/(staff)/money/billing/_lib/billing-all-companies-href.test.ts — Tests for billingAllCompaniesHref
src/app/(staff)/money/billing/_lib/billing-all-companies-href.ts — the clear-scope link when the filter says All companies and a top-bar company is set
src/app/(staff)/money/billing/_lib/billing-tab-groups.ts — the billing status tabs in two groups: outcomes, and the open timings
src/app/(staff)/money/billing/_lib/billing-tab-groups.test.ts — Test: the two tab groups cover every status once
src/app/(staff)/money/billing/_lib/billing-clear-href.ts — The billing view for this tab with no search and no filters
src/app/(staff)/money/billing/_lib/billing-columns.ts — column options and defaults
src/app/(staff)/money/billing/_lib/billing-filter-items.test.ts — Tests for billingFilterItems and billingClearHref
src/app/(staff)/money/billing/_lib/billing-filter-items.ts — One chip per billing filter that is on (company, family, expected dates)
src/app/(staff)/money/billing/_lib/billing-href.test.ts — Tests the billing filters round-trip through the URL
src/app/(staff)/money/billing/_lib/billing-href.ts — Builds the billing query string (tab, q, company, family, date range) for tabs, form and CSV export
src/app/(staff)/money/billing/_lib/billing-view-href.ts — The billing page address for these filters
src/app/(staff)/money/billing/_lib/billing-range-message.ts — The message for a billing From/To range in the address that has To before From
src/app/(staff)/money/billing/_lib/billing-selection-context.ts — selection context (ticked ids, toggle, set all, clear)
src/app/(staff)/money/billing/_lib/read-billing-filter.test.ts — Tests for readBillingFilter dates
src/app/(staff)/money/billing/_lib/read-billing-filter.ts — filters from the URL
src/app/(staff)/money/billing/_lib/to-billing-row-view.ts — row view with formatted labels (period in words) and tones
src/app/(staff)/money/billing/_lib/to-billing-row-view.test.ts — Tests that the screen row and the CSV show the same status
src/app/(staff)/money/billing/_lib/use-billing-selection.ts — selection hook

## src/app/(staff)/money/billing/actions
src/app/(staff)/money/billing/actions/defer-occurrence-action.ts — defer action
src/app/(staff)/money/billing/actions/enter-occurrence-quantity-action.ts — server action: enter a tiered occurrence quantity via enterOccurrenceQuantity.
src/app/(staff)/money/billing/actions/mark-occurrences-billed-action.ts — bulk billed action
src/app/(staff)/money/billing/actions/reopen-occurrence-action.ts — reopen action
src/app/(staff)/money/billing/actions/waive-occurrence-action.ts — waive action

## src/app/(staff)/money/billing/export
src/app/(staff)/money/billing/export/route.ts — CSV download of the current view

## src/app/(staff)/money/coa
src/app/(staff)/money/coa/page.tsx — chart of accounts with search; the head button swaps the chart for the accounting-system mappings, paged

## src/app/(staff)/money/coa/_components
src/app/(staff)/money/coa/_components/AccountForm.tsx — Account form component of the chart of accounts screen.
src/app/(staff)/money/coa/_components/AccountReadOnlyView.tsx — Read-only view of one account, with an explicit Edit button
src/app/(staff)/money/coa/_components/AccountRowActions.tsx — read-only view opened by a row click (Edit is an explicit button), or a plain edit pen on a heading row
src/app/(staff)/money/coa/_components/AccountTree.tsx — child rows are clickable; headings have a rename pen; a lone posting account is a plain row; counts are the real number under a heading
src/app/(staff)/money/coa/_components/AddAccountButton.tsx — Add account button component of the chart of accounts screen.
src/app/(staff)/money/coa/_components/AddMappingButton.tsx — Add mapping button component of the chart of accounts screen.
src/app/(staff)/money/coa/_components/MappingForm.tsx — Mapping form: searchable account picker, company, system and a required accounting-system code, with errors beside the fields
src/app/(staff)/money/coa/_components/MappingRowActions.tsx — Mapping row actions component of the chart of accounts screen.
src/app/(staff)/money/coa/_components/MappingsPanel.tsx — Mappings table (sortable, paged) with Add mapping
src/app/(staff)/money/coa/_components/MappingsPanel.test.tsx — Tests that mappings sort whole, then page
src/app/(staff)/money/coa/page.test.tsx — Tests that the page hands the mappings panel its page and sort
src/app/(staff)/money/coa/_components/AccountPicker.test.tsx — Test: the account picker is a combobox posting the chosen id
src/app/(staff)/money/coa/_components/AccountPicker.tsx — Type-ahead account picker for the mapping form

## src/app/(staff)/money/coa/_lib
src/app/(staff)/money/coa/_lib/account-type-tone.ts — Account type tone helper for the chart of accounts screen.
src/app/(staff)/money/coa/_lib/account-view-pairs.test.ts — Tests for accountViewPairs
src/app/(staff)/money/coa/_lib/account-view-pairs.ts — The read-only facts of one account as label and value pairs
src/app/(staff)/money/coa/_lib/flatten-account-tree.ts — Flatten account tree helper for the chart of accounts screen.
src/app/(staff)/money/coa/_lib/group-accounts.test.ts — Tests for group accounts (chart of accounts).
src/app/(staff)/money/coa/_lib/group-accounts.ts — Group accounts helper for the chart of accounts screen.
src/app/(staff)/money/coa/_lib/read-account-form.ts — Read account form helper for the chart of accounts screen.
src/app/(staff)/money/coa/_lib/read-mapping-form.ts — Read mapping form helper for the chart of accounts screen.
src/app/(staff)/money/coa/_lib/account-picker-label.test.ts — Test: the account picker label tells same-code accounts apart
src/app/(staff)/money/coa/_lib/account-picker-label.ts — An account as the mapping picker lists it (code, name, scope)
src/app/(staff)/money/coa/_lib/filter-accounts-by-search.test.ts — Test: the chart search keeps parents above and accounts under a match
src/app/(staff)/money/coa/_lib/filter-accounts-by-search.ts — The accounts matching a search on code or name, with the parents above and the accounts under them
src/app/(staff)/money/coa/_lib/mapping-sort-keys.ts — The mappings table columns that sort it
src/app/(staff)/money/coa/_lib/match-account-options.test.ts — Test: the account picker narrows as you type
src/app/(staff)/money/coa/_lib/match-account-options.ts — The account choices whose label holds every typed word

## src/app/(staff)/money/coa/actions
src/app/(staff)/money/coa/actions/archive-account-action.ts — Archive account server action for the chart of accounts screen.
src/app/(staff)/money/coa/actions/create-account-action.ts — Create account server action for the chart of accounts screen.
src/app/(staff)/money/coa/actions/create-mapping-action.ts — Create mapping server action for the chart of accounts screen.
src/app/(staff)/money/coa/actions/delete-mapping-action.ts — Delete mapping server action for the chart of accounts screen.
src/app/(staff)/money/coa/actions/update-account-action.ts — Update account server action for the chart of accounts screen.
src/app/(staff)/money/coa/actions/update-mapping-action.ts — Update mapping server action for the chart of accounts screen.

## src/app/(staff)/money/fx
src/app/(staff)/money/fx/page.tsx — Exchange rates: freshness banner, source card, search, all/latest view and filters in the table toolbar, table sorted and paged across all rates
src/app/(staff)/money/fx/page.test.tsx — Test: Filters sits on the table toolbar; the sync note is not repeated above the no-MAS banner

## src/app/(staff)/money/fx/_components
src/app/(staff)/money/fx/_components/AddRateButton.tsx — Add rate button component of the exchange rates screen.
src/app/(staff)/money/fx/_components/DefaultSourceCard.tsx — Card showing the default exchange-rate source; fixed, says so, display only; "Not in use" shown once, on the pill
src/app/(staff)/money/fx/_components/DefaultSourceCard.test.tsx — Test: "Not in use" shows once on the card
src/app/(staff)/money/fx/_components/ManualRateForm.tsx — Manual rate form: currency list (or Other with a typed code), rate and date, errors beside the fields
src/app/(staff)/money/fx/_components/RateFilters.tsx — labelled Filters popover (currency, source, date range)
src/app/(staff)/money/fx/_components/RateRowActions.tsx — currency cell that opens the manual-rate edit dialog.
src/app/(staff)/money/fx/_components/SyncButtons.tsx — The two MAS sync buttons, shown unavailable until the MAS import is switched on
src/app/(staff)/money/fx/_components/SyncButtons.test.tsx — Test: both sync buttons are off and say why
src/app/(staff)/money/fx/_components/RateFreshnessBanner.tsx — How current the MAS rates are and when last imported; with none, says they can't be fetched
src/app/(staff)/money/fx/_components/RateFreshnessBanner.test.tsx — Test: with no MAS rates the banner says once that they can't be fetched
src/app/(staff)/money/fx/_components/RateViewSwitch.tsx — Switch between all rates and the latest rate per currency

## src/app/(staff)/money/fx/_lib
src/app/(staff)/money/fx/_lib/format-rate.test.ts — Tests for format-rate
src/app/(staff)/money/fx/_lib/format-rate.ts — Formats an exchange rate with six decimals (more for very small rates, at least four significant figures); the inverse with four
src/app/(staff)/money/fx/_lib/parse-rate-filters.test.ts — Tests for parse rate filters (exchange rates).
src/app/(staff)/money/fx/_lib/parse-rate-filters.ts — Parse rate filters helper for the exchange rates screen.
src/app/(staff)/money/fx/_lib/rate-filter-items.test.ts — Tests for rateFilterItems
src/app/(staff)/money/fx/_lib/rate-filter-items.ts — One chip per exchange rate filter that is on
src/app/(staff)/money/fx/_lib/rate-filters-href.ts — The exchange rates address for these filters, search and view
src/app/(staff)/money/fx/_lib/rate-source-options.ts — The source choices of the exchange rates filter
src/app/(staff)/money/fx/_lib/read-manual-rate-form.ts — Read manual rate form helper for the exchange rates screen.
src/app/(staff)/money/fx/_lib/currency-options.ts — The currencies the manual rate form offers, and the Other choice

## src/app/(staff)/money/fx/actions
src/app/(staff)/money/fx/actions/create-manual-rate-action.ts — Create manual rate server action for the exchange rates screen.
src/app/(staff)/money/fx/actions/delete-manual-rate-action.ts — Delete manual rate server action for the exchange rates screen.
src/app/(staff)/money/fx/actions/update-manual-rate-action.ts — Update manual rate server action for the exchange rates screen.

## src/app/(staff)/preview/_lib
src/app/(staff)/preview/_lib/load-client-link-greeting.ts — The first name the client link page greets
src/app/(staff)/preview/_lib/load-client-link-items.ts — Open envelopes and requests for one company
src/app/(staff)/preview/_lib/load-form-preview.ts — Loads a form for staff preview (and whether it has a review step) with defaults and preselected choices and every question's rule in plain words, marking and counting rules it cannot check and listing choice problems; writes nothing
src/app/(staff)/preview/_lib/preview-paging-state.ts — The paging a respondent would see on one page, for the staff preview
src/app/(staff)/preview/_lib/or-empty.ts — Empty list when read permission is missing

## src/app/(staff)/preview/envelope/[id]
src/app/(staff)/preview/envelope/[id]/page.tsx — Staff preview of the signing page as one signer sees it

## src/app/(staff)/preview/form/[id]
src/app/(staff)/preview/form/[id]/page.test.tsx — Test: the preview warns about rules it cannot check, lists choice problems and narrows to a phone only when asked
src/app/(staff)/preview/form/[id]/page.tsx — Staff preview of the public form, with its warnings and the Computer and Phone switch

## src/app/(staff)/preview/request/[id]
src/app/(staff)/preview/request/[id]/page.tsx — Staff preview of the client's document request page

## src/app/(staff)/preview/_components
src/app/(staff)/preview/_components/ClientLinkCard.tsx — One client to-do card with full-width button
src/app/(staff)/preview/_components/ClientLinkPhone.test.tsx — Tests that a long greeting name and company name are cut with a hover title
src/app/(staff)/preview/_components/ClientLinkPhone.tsx — Phone frame with header, progress bar and cards; long names are cut (ClipName)
src/app/(staff)/preview/_components/PreviewFormPages.tsx — Staff form preview, one page at a time with Previous and Next, planned like the public page, with the review step noted

## src/app/(staff)/profile/signature
src/app/(staff)/profile/signature/page.tsx — Signature specimen page: a Signature card and an Initials card, with a "last updated" subtitle only when one is saved
src/app/(staff)/profile/signature/page.test.tsx — Tests that an unsaved signature and initials each say so once

## src/app/(staff)/profile/signature/_components
src/app/(staff)/profile/signature/_components/RemoveSpecimenButton.tsx — Remove the saved signature or initials, after asking
src/app/(staff)/profile/signature/_components/SpecimenEditor.tsx — client drawing pad with PNG upload; posts the pad as a PNG data URL
src/app/(staff)/profile/signature/_components/SpecimenPanel.tsx — One card for a signature or initials: saved image, Remove, and Type / Draw / Upload tabs
src/app/(staff)/profile/signature/_components/TypedSignatureForm.tsx — Preview label over the live script preview, then the name field and Save signature
src/app/(staff)/profile/signature/_components/TypedSignatureForm.test.tsx — Tests that the Preview label sits above the typed preview

## src/app/(staff)/profile/signature/_lib
src/app/(staff)/profile/signature/_lib/draw-image-on-pad.ts — draws an uploaded PNG onto the pad and returns plain 8-bit RGBA PNG data
src/app/(staff)/profile/signature/_lib/specimen-subtitle.ts — Card subtitle of a saved signature or initials
src/app/(staff)/profile/signature/_lib/specimen-subtitle.test.ts — Tests that an unsaved signature has no subtitle
src/app/(staff)/profile/signature/_lib/render-typed-signature.ts — Draws a typed name onto a PNG data URL

## src/app/(staff)/profile/signature/actions
src/app/(staff)/profile/signature/actions/remove-specimen-action.ts — server action: remove the saved signature or initials
src/app/(staff)/profile/signature/actions/save-specimen-action.ts — server action: save the drawn or uploaded image as signature or initials

## src/app/(staff)/profile/assistant
src/app/(staff)/profile/assistant/page.tsx — Business Assistant stub; copy no longer contradicts the disabled button

## src/app/(staff)/setup/_lib
src/app/(staff)/setup/_lib/action-error-state.ts — maps service errors to form state
src/app/(staff)/setup/_lib/clause-notes.ts — lines for a template's history: library sections changed or gone since the version was kept
src/app/(staff)/setup/_lib/read-seen-version.ts — reads the version a page was showing from a form; refuses a missing or bad one
src/app/(staff)/setup/_lib/template-history-versions.ts — turns template or section version rows into the shared history screen's rows, in words
src/app/(staff)/setup/_lib/form-text.ts — reads a text field from FormData
src/app/(staff)/setup/_lib/parse-json-field.ts — reads the editor's JSON field
src/app/(staff)/setup/_lib/template-action-state.ts — form action state type
src/app/(staff)/setup/_lib/template-options.ts — labels and options for templates and sections

## src/app/(staff)/score/questions
src/app/(staff)/score/questions/page.tsx — Earlier questions: the person's own Ask Score questions (hidden ones too), newest first, with search, paging, the two download links and a line pointing to Profile › Saved conversations

## src/app/(staff)/score/questions/_components
src/app/(staff)/score/questions/_components/QuestionHistoryItem.tsx — One question with its status, asked and answered times and Score's answer as Markdown

## src/app/(staff)/score/questions/_lib
src/app/(staff)/score/questions/_lib/ask-score-export-response.ts — Shared download response for the two export routes (session check, own rows only, attachment headers, no-store)
src/app/(staff)/score/questions/_lib/read-question-search.ts — Search text and page number from the Earlier questions URL

## src/app/(staff)/score/questions/export
src/app/(staff)/score/questions/export/csv/route.ts — GET download of the person's own Ask Score questions as CSV
src/app/(staff)/score/questions/export/markdown/route.ts — GET download of the person's own Ask Score questions as Markdown

## src/app/(staff)/setup/audit
src/app/(staff)/setup/audit/page.tsx — KPI tiles that link from a clean filter, the Filtered by chips and the audit table.
src/app/(staff)/setup/audit/page.test.tsx — Tests for the tile links, filter chips, empty words and no CSV note on the page

## src/app/(staff)/setup/audit/_components
src/app/(staff)/setup/audit/_components/AuditTable.test.tsx — Test: an agent entry's pill names the source
src/app/(staff)/setup/audit/_components/AuditDetailDrawer.tsx — audit detail drawer with humanized heading and raw Action code row
src/app/(staff)/setup/audit/_components/AuditDetailDrawer.test.tsx — Tests the drawer heading of a shown signing link
src/app/(staff)/setup/audit/_components/AuditFilterBar.tsx — "…" menu with Export CSV, its row limit note and the extra filters.
src/app/(staff)/setup/audit/_components/AuditSourceChips.tsx — source chips as links
src/app/(staff)/setup/audit/_components/AuditTable.tsx — audit table with a short action label in the pill, raw key as its title; an agent entry's violet pill names the source; its empty words name the active filters
src/app/(staff)/setup/audit/_components/AuditFilterBar.test.tsx — Test: the CSV limit note and the channel names

## src/app/(staff)/setup/audit/_lib
src/app/(staff)/setup/audit/_lib/audit-action-tone.ts — pill colour per action
src/app/(staff)/setup/audit/_lib/audit-action-label.ts — Short Action pill label for an audit action key: a mapping table, then suffix patterns, then the last word
src/app/(staff)/setup/audit/_lib/audit-columns.ts — Columns chooser options
src/app/(staff)/setup/audit/_lib/audit-href.ts — builds audit links that keep the filters; a patch replaces or drops any of them
src/app/(staff)/setup/audit/_lib/audit-filter-items.ts — One "Filtered by" chip per active audit filter, in plain words
src/app/(staff)/setup/audit/_lib/audit-filter-items.test.ts — Tests for it
src/app/(staff)/setup/audit/_lib/audit-action-title.ts — An audit action in words for the detail heading and filter chip; the Sign now entries
src/app/(staff)/setup/audit/_lib/audit-action-title.test.ts — Tests for it
src/app/(staff)/setup/audit/_lib/audit-tile-href.ts — A KPI tile's link, built from a clean filter and the days it counts
src/app/(staff)/setup/audit/_lib/audit-tile-href.test.ts — Tests for it
src/app/(staff)/setup/audit/_lib/audit-source-chips.test.ts — Tests for audit-source-chips
src/app/(staff)/setup/audit/_lib/audit-source-chips.ts — The mockup source chips (All, MCP, E-signing, Forms, Manual) and the channel or area each one filters on
src/app/(staff)/setup/audit/_lib/load-audit-detail.ts — loads one entry with its redacted diff for the drawer (source named as the list names it)
src/app/(staff)/setup/audit/_lib/load-audit-detail.test.ts — Test: the drawer names the source as the list does
src/app/(staff)/setup/audit/_lib/read-audit-search.ts — parses audit search params with safe defaults
src/app/(staff)/setup/audit/_lib/to-audit-row-view.ts — audit row as table text

## src/app/(staff)/setup/audit/export
src/app/(staff)/setup/audit/export/route.ts — CSV download of the filtered audit log

## src/app/(staff)/setup/backup
src/app/(staff)/setup/backup/page.tsx — Backup and restore page; copying backups to SharePoint is shown as coming after launch.
src/app/(staff)/setup/backup/page.test.tsx — Tests the SharePoint copy wording on the backup page

## src/app/(staff)/setup/backup/[id]/download
src/app/(staff)/setup/backup/[id]/download/route.ts — downloads a completed backup

## src/app/(staff)/setup/backup/[id]/download-locked
src/app/(staff)/setup/backup/[id]/download-locked/route.ts — POST download after the password is typed again

## src/app/(staff)/setup/backup/_components
src/app/(staff)/setup/backup/_components/BackupRowActions.tsx — imports MoreMenu from `@/components/ui`
src/app/(staff)/setup/backup/_components/BackupsTable.tsx — backup list table, paged
src/app/(staff)/setup/backup/_components/BackupsTable.test.tsx — Tests that the backups table shows 50 a page
src/app/(staff)/setup/backup/_components/NewBackupButton.tsx — back up now button
src/app/(staff)/setup/backup/_components/RestoreBackupDialog.tsx — row Restore dialog with preview and deferred Restore
src/app/(staff)/setup/backup/_components/RestorePreviewPanel.tsx — previews a restore for the backup chosen in RestoreBackupDialog (takes backupId)
src/app/(staff)/setup/backup/_components/RestorePreviewTable.tsx — restore preview counts table
src/app/(staff)/setup/backup/_components/ScheduleForm.tsx — "Off" option in How often replaces the checkbox row.

## src/app/(staff)/setup/backup/_components/lock
src/app/(staff)/setup/backup/_components/lock/BackupLockCard.tsx — the password card on Setup › Backup
src/app/(staff)/setup/backup/_components/lock/BackupLockDialog.tsx — "Change password" button and its dialog
src/app/(staff)/setup/backup/_components/lock/ChangeBackupLockForm.tsx — change form (states old files keep the old password)
src/app/(staff)/setup/backup/_components/lock/LockedDownloadForm.tsx — password form that posts to the download route
src/app/(staff)/setup/backup/_components/lock/RemoveBackupLockForm.tsx — remove form
src/app/(staff)/setup/backup/_components/lock/RestorePasswordField.tsx — password box for the restore preview
src/app/(staff)/setup/backup/_components/lock/SetBackupLockForm.tsx — set form

## src/app/(staff)/setup/backup/_lib
src/app/(staff)/setup/backup/_lib/backup-action-error.ts — maps backup errors to form state
src/app/(staff)/setup/backup/_lib/backup-action-state.ts — backup action result type
src/app/(staff)/setup/backup/_lib/backup-columns.ts — Columns chooser options
src/app/(staff)/setup/backup/_lib/backup-rows.ts — backup list display rows
src/app/(staff)/setup/backup/_lib/backup-view.test.ts — unit tests for backup screen helpers
src/app/(staff)/setup/backup/_lib/format-change.ts — signed change text
src/app/(staff)/setup/backup/_lib/format-lock-date.ts — Singapore date text for the card
src/app/(staff)/setup/backup/_lib/human-model-name.ts — readable model name
src/app/(staff)/setup/backup/_lib/next-run-text.ts — next scheduled run line
src/app/(staff)/setup/backup/_lib/backup-file-response.ts — sends a backup file as a stream
src/app/(staff)/setup/backup/_lib/last-good-text.ts — "Last good backup: ..." line
src/app/(staff)/setup/backup/_lib/record-count.ts — row total from a manifest
src/app/(staff)/setup/backup/_lib/schedule-form-values.ts — schedule form starting values

## src/app/(staff)/setup/backup/actions
src/app/(staff)/setup/backup/actions/change-backup-lock-action.ts — server action, change
src/app/(staff)/setup/backup/actions/create-backup-action.ts — starts a manual backup
src/app/(staff)/setup/backup/actions/delete-backup-action.ts — deletes a backup
src/app/(staff)/setup/backup/actions/preview-restore-action.ts — restore preview action
src/app/(staff)/setup/backup/actions/remove-backup-lock-action.ts — server action, remove
src/app/(staff)/setup/backup/actions/save-backup-schedule-action.ts — frequency "OFF" turns the schedule off.
src/app/(staff)/setup/backup/actions/set-backup-lock-action.ts — server action, set

## src/app/(staff)/setup/backup/import
src/app/(staff)/setup/backup/import/page.tsx — Import from Oakcloud page.

## src/app/(staff)/setup/backup/import/_components
src/app/(staff)/setup/backup/import/_components/ImportNowForm.tsx — password, IMPORT word and import button.
src/app/(staff)/setup/backup/import/_components/ImportNowForm.test.tsx — Tests: each import error lands under its own box or on a line of its own
src/app/(staff)/setup/backup/import/_components/ImportProgressPanel.tsx — running progress.
src/app/(staff)/setup/backup/import/_components/ImportRecordCard.tsx — the latest import's card; says the report is kept only when one is shown.
src/app/(staff)/setup/backup/import/_components/ImportStatusPill.tsx — status pill; "File removed" for a waiting import whose file is gone.
src/app/(staff)/setup/backup/import/_components/ImportUploadForm.tsx — upload form.
src/app/(staff)/setup/backup/import/_components/PickStagedFileButton.tsx — "Use this file" button.
src/app/(staff)/setup/backup/import/_components/PreviewForm.tsx — password and preview form.
src/app/(staff)/setup/backup/import/_components/RemoveFileButton.tsx — remove-file button.
src/app/(staff)/setup/backup/import/_components/StagedFilesList.tsx — table of copied-in files.

## src/app/(staff)/setup/backup/import/_components/report
src/app/(staff)/setup/backup/import/_components/report/ImportReportSection.tsx — picks the report for the row's state; nothing when there is none.
src/app/(staff)/setup/backup/import/_components/report/ImportReportSection.test.tsx — Test: no empty Report card; preview and import reports show
src/app/(staff)/setup/backup/import/_components/report/PreviewReport.tsx — full report card.
src/app/(staff)/setup/backup/import/_components/report/ReportMessages.tsx — blockers and warnings.
src/app/(staff)/setup/backup/import/_components/report/ReportSummary.tsx — report facts.
src/app/(staff)/setup/backup/import/_components/report/ReportWorkspaces.tsx — workspaces with verify result.
src/app/(staff)/setup/backup/import/_components/report/WorkspaceModulesTable.tsx — per-module counts table.

## src/app/(staff)/setup/backup/import/_lib
src/app/(staff)/setup/backup/import/_lib/busy-message.ts — busy sentence.
src/app/(staff)/setup/backup/import/_lib/removed-file-message.test.ts — Test: the removed-file message mentions a report only when there is one
src/app/(staff)/setup/backup/import/_lib/removed-file-message.ts — what Remove file says when done
src/app/(staff)/setup/backup/import/_lib/error-text.ts — error code to sentence.
src/app/(staff)/setup/backup/import/_lib/format-report-date.ts — report date formatting.
src/app/(staff)/setup/backup/import/_lib/import-status-view.ts — status pill tone and label.
src/app/(staff)/setup/backup/import/_lib/import-view-helpers.test.ts — helper tests.
src/app/(staff)/setup/backup/import/_lib/parse-upload-response.ts — reads the upload answer.
src/app/(staff)/setup/backup/import/_lib/progress-view.ts — progress line and percent.
src/app/(staff)/setup/backup/import/_lib/send-oakcloud-upload.ts — browser XHR upload with progress.

## src/app/(staff)/setup/backup/import/actions
src/app/(staff)/setup/backup/import/actions/pick-staged-oakbackup-action.ts — pick-file server action.
src/app/(staff)/setup/backup/import/actions/preview-oakcloud-import-action.ts — preview server action.
src/app/(staff)/setup/backup/import/actions/remove-oakcloud-import-file-action.ts — remove-file server action. Mentions a report only when kept.
src/app/(staff)/setup/backup/import/actions/start-oakcloud-import-action.ts — import server action.

## src/app/(staff)/setup/backup/import/upload
src/app/(staff)/setup/backup/import/upload/route.ts — POST upload route.

## src/app/(staff)/setup/bin
src/app/(staff)/setup/bin/page.tsx — Recycle bin: counts per kind, what was moved together, and the deleted records (50 a page) with a detail line, who deleted them, and Restore
src/app/(staff)/setup/bin/page.test.tsx — Tests for the empty words and the row detail line

## src/app/(staff)/setup/bin/_components
src/app/(staff)/setup/bin/_components/BinGroupsCard.tsx — What went there together, each with Restore all
src/app/(staff)/setup/bin/_components/BinMoveStops.tsx — What stops a move, with links
src/app/(staff)/setup/bin/_components/MoveToBinBar.tsx — Bar for ticked templates or sections: Move to recycle bin, Clear
src/app/(staff)/setup/bin/_components/MoveToBinDialog.tsx — The question before templates or sections go to the recycle bin; for a row's menu and for ticked rows
src/app/(staff)/setup/bin/_components/RestoreGroupButton.tsx — Restore all of one group
src/app/(staff)/setup/bin/_components/TickRow.tsx — The tick box of one row
src/app/(staff)/setup/bin/_components/PurgeAllButton.tsx — Purge all button and confirm dialog
src/app/(staff)/setup/bin/_components/RestoreItemButton.tsx — Restore of one record; a toast says what came back with it or could not

## src/app/(staff)/setup/bin/_lib
src/app/(staff)/setup/bin/_lib/use-moved-toast.ts — "Moved … to the recycle bin" with Undo
src/app/(staff)/setup/bin/_lib/use-ticked-rows.ts — The ticks of a list table, only for rows on screen
src/app/(staff)/setup/bin/_lib/bin-stat-order.test.ts — Tests for bin-stat-order
src/app/(staff)/setup/bin/_lib/bin-stat-order.ts — Recycle bin stat tiles in the mockup order, with their plural labels
src/app/(staff)/setup/bin/_lib/to-bin-row-view.ts — bin row as table text, with the detail line and deletion reason (ID numbers masked)
src/app/(staff)/setup/bin/_lib/to-bin-row-view.test.ts — Tests for it

## src/app/(staff)/setup/bin/actions
src/app/(staff)/setup/bin/actions/check-bin-move-action.ts — What the question before a move says
src/app/(staff)/setup/bin/actions/move-to-bin-action.ts — Moves templates and sections together
src/app/(staff)/setup/bin/actions/undo-bin-group-action.ts — Undo of one move
src/app/(staff)/setup/bin/actions/purge-all-action.ts — runs the purge service
src/app/(staff)/setup/bin/actions/restore-deleted-item-action.ts — restore server action

## src/app/(staff)/setup/connectors
src/app/(staff)/setup/connectors/page.tsx — Connectors: AI, storage, email and accounting groups with the setup drawer, and the paged usage log
src/app/(staff)/setup/connectors/page.test.tsx — Tests paging of the connector usage log

## src/app/(staff)/setup/connectors/_components
src/app/(staff)/setup/connectors/_components/AcraFields.tsx — ACRA connector fields: the optional data.gov.sg API key
src/app/(staff)/setup/connectors/_components/AiFields.tsx — AI provider, key, models
src/app/(staff)/setup/connectors/_components/ConnectorDefaultButton.tsx — make-default button
src/app/(staff)/setup/connectors/_components/ConnectorDrawer.tsx — configure and add drawer
src/app/(staff)/setup/connectors/_components/ConnectorEnabledButton.tsx — switch on or off button
src/app/(staff)/setup/connectors/_components/ConnectorFieldsByType.tsx — picks fields by type
src/app/(staff)/setup/connectors/_components/ConnectorForm.tsx — configure form and test section, with what the test does above Test
src/app/(staff)/setup/connectors/_components/ConnectorGroupCard.tsx — card with the connector table; says which AI connector is in use and when one must be made the default
src/app/(staff)/setup/connectors/_components/ConnectorGroupRow.tsx — one connector row, with a short line on what its Test does; passes the In use mark
src/app/(staff)/setup/connectors/_components/ConnectorGroups.tsx — the grouped cards
src/app/(staff)/setup/connectors/_components/ConnectorStatusPill.tsx — status, default and In use pills
src/app/(staff)/setup/connectors/_components/ConnectorTestButton.tsx — test button and result line; for email connectors a toggle to also send a test email to the signed-in person
src/app/(staff)/setup/connectors/_components/ConnectorUsageCard.tsx — usage log table
src/app/(staff)/setup/connectors/_components/AppRegistrationFields.tsx — tenant, client and client secret fields
src/app/(staff)/setup/connectors/_components/CalendarFields.tsx — calendar switch and calendar name
src/app/(staff)/setup/connectors/_components/ConnectorForm.test.tsx — Tests the test description above Test
src/app/(staff)/setup/connectors/_components/ConnectorGroupRow.test.tsx — Tests the short test line on a connector row
src/app/(staff)/setup/connectors/_components/ConnectorStatusPill.test.tsx — Tests the Default and In use pills
src/app/(staff)/setup/connectors/_components/ConnectorGroupCard.test.tsx — Tests the In use mark and the make-default note on an AI group
src/app/(staff)/setup/connectors/_lib/connector-in-use.ts — Which connector of a group the features use, and whether one must be made the default
src/app/(staff)/setup/connectors/_lib/connector-in-use.test.ts — Tests that rule on connector rows
src/app/(staff)/setup/connectors/_components/Microsoft365Fields.tsx — Microsoft 365 fields in their five groups
src/app/(staff)/setup/connectors/_components/SharedMailboxFields.tsx — shared mailbox address, send and read switches, look-back
src/app/(staff)/setup/connectors/_components/SharePointSiteFields.tsx — optional SharePoint site and library, the clients folder and the filing switch
src/app/(staff)/setup/connectors/_components/RedirectUriCopy.tsx — the redirect URI to register in Entra (worked out on the server, passed in) with a Copy button, or a note when there is no https address
src/app/(staff)/setup/connectors/_components/SignInFields.tsx — Microsoft 365 sign-in switch with the HTTPS and redirect URI note
src/app/(staff)/setup/connectors/_components/SwitchField.tsx — one on/off toggle pill of a connector form
src/app/(staff)/setup/connectors/_components/SharedMailboxFields.test.tsx — Test: the mailbox switches sit between fields with the field spacing
src/app/(staff)/setup/connectors/_components/MasRatesFields.tsx — MAS endpoint and key
src/app/(staff)/setup/connectors/_components/PlannedConnectorRow.tsx — planned accounting row
src/app/(staff)/setup/connectors/_components/ScreeningFields.tsx — The address and sign-in of Sentroweb
src/app/(staff)/setup/connectors/_components/SecretField.tsx — secret input showing "set"
src/app/(staff)/setup/connectors/_components/SmtpFields.tsx — SMTP fields
src/app/(staff)/setup/connectors/_components/connector-field-props.ts — props for provider fields

## src/app/(staff)/setup/connectors/_lib
src/app/(staff)/setup/connectors/_lib/build-connector-groups.ts — sorts connectors into the mockup's cards
src/app/(staff)/setup/connectors/_lib/connector-field-keys.ts — the field keys of one connector type that show a message beside them
src/app/(staff)/setup/connectors/_lib/connector-page-helpers.test.ts — URL state, form values, grouping tests
src/app/(staff)/setup/connectors/_lib/describe-connector-test.test.ts — Tests what each connector test is said to do
src/app/(staff)/setup/connectors/_lib/describe-connector-test.ts — Says before it runs where a connector test goes and whether it reads or writes
src/app/(staff)/setup/connectors/_lib/field-value.ts — saved setting as input text
src/app/(staff)/setup/connectors/_lib/planned-providers.ts — planned accounting providers
src/app/(staff)/setup/connectors/_lib/purpose-model-text.ts — saved model for a purpose
src/app/(staff)/setup/connectors/_lib/read-connector-form-values.ts — drawer FormData to service values
src/app/(staff)/setup/connectors/_lib/read-connector-search.ts — URL state (tab, drawers)

## src/app/(staff)/setup/connectors/actions
src/app/(staff)/setup/connectors/actions/save-connector-action.ts — save from the drawer
src/app/(staff)/setup/connectors/actions/set-connector-default-action.ts — make default
src/app/(staff)/setup/connectors/actions/set-connector-enabled-action.ts — switch on or off
src/app/(staff)/setup/connectors/actions/test-connector-action.ts — run a test, optional send to the signed-in user

## src/app/(staff)/setup/mcp
src/app/(staff)/setup/mcp/page.tsx — MCP tools, agent tokens, Score connection and Score triggers
src/app/(staff)/setup/mcp/page.test.tsx — Test: the tools subtitle and the tool calls tile

## src/app/(staff)/setup/mcp/_components
src/app/(staff)/setup/mcp/_components/AgentTile.tsx — connected agent tile with Revoke
src/app/(staff)/setup/mcp/_components/ConnectedAgentsCard.tsx — no subtitle.
src/app/(staff)/setup/mcp/_components/DisconnectScoreButton.tsx — disconnect Score button
src/app/(staff)/setup/mcp/_components/McpServerHero.tsx — "MCP server online" tile
src/app/(staff)/setup/mcp/_components/NewAgentTokenButton.tsx — opens the connect agent dialog
src/app/(staff)/setup/mcp/_components/NewAgentTokenForm.tsx — agent token form
src/app/(staff)/setup/mcp/_components/RevokeTokenButton.tsx — revoke token button
src/app/(staff)/setup/mcp/_components/CopyTemplateButton.tsx — copies one Score template as plain text, showing it selected if the browser refuses
src/app/(staff)/setup/mcp/_components/ScoreConnectionPanel.tsx — Score status and connect form
src/app/(staff)/setup/mcp/_components/ScoreHeadControl.tsx — Connect or Disconnect Score head control
src/app/(staff)/setup/mcp/_components/ScoreTemplateBlock.tsx — one ready-made Score template as plain text with its Copy button and the Score settings to choose
src/app/(staff)/setup/mcp/_components/ScoreTemplatesCard.tsx — Setup card with the two ready-made Score templates, field mapping and report-back settings
src/app/(staff)/setup/mcp/_components/ScoreTriggerForm.tsx — trigger address and secret form
src/app/(staff)/setup/mcp/_components/ScoreTriggerRow.tsx — row text opens the trigger form; no Set up/Edit button.
src/app/(staff)/setup/mcp/_components/ShareWorkTriggerButton.tsx — "Use for all work kinds" button on a work row
src/app/(staff)/setup/mcp/_components/ScoreTriggersCard.tsx — Setup card listing the Score trigger rows.
src/app/(staff)/setup/mcp/_components/TokenReveal.tsx — shows a new token once
src/app/(staff)/setup/mcp/_components/ToolGroupTile.tsx — one module's tool tile
src/app/(staff)/setup/mcp/_components/ToolToggleList.tsx — list of tool switches
src/app/(staff)/setup/mcp/_components/ToolToggleRow.tsx — one tool switch (toggle pill)

## src/app/(staff)/setup/mcp/_lib
src/app/(staff)/setup/mcp/_lib/group-tools.test.ts — Tests for group-tools
src/app/(staff)/setup/mcp/_lib/group-tools.ts — Groups the MCP tools by kind (read, proposes, reports, acts directly) for the tool tiles
src/app/(staff)/setup/mcp/_lib/mcp-action-error.ts — maps MCP errors to form state
src/app/(staff)/setup/mcp/_lib/mcp-action-state.ts — MCP action result type
src/app/(staff)/setup/mcp/_lib/mcp-server-url.ts — the address agents connect to
src/app/(staff)/setup/mcp/_lib/mcp-view.test.ts — unit tests for MCP screen helpers
src/app/(staff)/setup/mcp/_lib/score-status-text.ts — Score status line
src/app/(staff)/setup/mcp/_lib/token-rows.ts — token table display rows
src/app/(staff)/setup/mcp/_lib/token-status-pill.ts — token status label and tone
src/app/(staff)/setup/mcp/_lib/tool-kind-label.ts — label for each tool kind

## src/app/(staff)/setup/mcp/actions
src/app/(staff)/setup/mcp/actions/connect-score-action.ts — connects Score from the form
src/app/(staff)/setup/mcp/actions/create-agent-token-action.ts — makes an agent token from the form
src/app/(staff)/setup/mcp/actions/disconnect-score-action.ts — disconnects Score
src/app/(staff)/setup/mcp/actions/revoke-agent-token-action.ts — revokes an agent token
src/app/(staff)/setup/mcp/actions/save-score-trigger-action.ts — Server action that saves one Score trigger.
src/app/(staff)/setup/mcp/actions/set-tool-enabled-action.ts — switches a tool on or off
src/app/(staff)/setup/mcp/actions/share-work-trigger-action.ts — server action: copies one work row's saved address and secret to the other work rows

## src/app/(staff)/setup/roles
src/app/(staff)/setup/roles/page.tsx — Roles and permissions: the role list and the permission editor

## src/app/(staff)/setup/roles/_components
src/app/(staff)/setup/roles/_components/CreateRoleDialog.tsx — opens the create-role form
src/app/(staff)/setup/roles/_components/CreateRoleForm.tsx — create-role form
src/app/(staff)/setup/roles/_components/PermissionRow.tsx — one resource's checkboxes
src/app/(staff)/setup/roles/_components/RenameRoleDialog.tsx — rename dialog
src/app/(staff)/setup/roles/_components/RenameRoleForm.tsx — rename form
src/app/(staff)/setup/roles/_components/RoleCardHeader.tsx — role title, rename and delete
src/app/(staff)/setup/roles/_components/RoleList.tsx — role list links
src/app/(staff)/setup/roles/_components/RolePermissionEditor.tsx — permission matrix form with Save
src/app/(staff)/setup/roles/_components/RoleList.test.tsx — Test: module counts

## src/app/(staff)/setup/roles/_lib
src/app/(staff)/setup/roles/_lib/matrix-columns.ts — the five action columns
src/app/(staff)/setup/roles/_lib/resource-labels.ts — labels for permission resources

## src/app/(staff)/setup/roles/actions
src/app/(staff)/setup/roles/actions/create-role-action.ts — create role server action
src/app/(staff)/setup/roles/actions/delete-role-action.ts — delete server action
src/app/(staff)/setup/roles/actions/rename-role-action.ts — rename server action
src/app/(staff)/setup/roles/actions/revalidate-roles.ts — refreshes roles and users screens
src/app/(staff)/setup/roles/actions/set-role-permissions-action.ts — save matrix server action

## src/app/(staff)/setup/sections
src/app/(staff)/setup/sections/page.tsx — The section library

## src/app/(staff)/setup/sections/[id]
src/app/(staff)/setup/sections/[id]/page.test.tsx — Test: opens on the draft with the published heading and settings behind it; the section is not offered to itself; an agent only reads
src/app/(staff)/setup/sections/[id]/page.tsx — One section of the library; one that is still a Word file shows its wording with Convert, or why it cannot be converted over the editor

## src/app/(staff)/setup/sections/[id]/_components
src/app/(staff)/setup/sections/[id]/_components/PublishDialog.tsx — Asked before a section that is in use is published
src/app/(staff)/setup/sections/[id]/_components/SectionEditor.tsx — The page of one section of the library
src/app/(staff)/setup/sections/[id]/_components/SectionFactsCard.tsx — The settings of a section as words, for a Word section and for somebody who may only read
src/app/(staff)/setup/sections/[id]/_components/SectionPageMenu.tsx — The "…" menu of a section's page, with Move to recycle bin
src/app/(staff)/setup/sections/[id]/_components/SectionSettingsCard.tsx — The name and kind of a section, and how it starts in a template
src/app/(staff)/setup/sections/[id]/_components/SectionUsedInCard.tsx — The templates and services a section is used in, each a link
src/app/(staff)/setup/sections/[id]/_components/WordFileNotice.tsx — Over the editor of a Word section: why it cannot be converted and what to do, or Convert beside an open draft
src/app/(staff)/setup/sections/[id]/_components/WordSectionView.tsx — The page of a section that is still a Word file: its settings, the wording of the file or why it can't be shown, Convert, and a "…" with Move to recycle bin

## src/app/(staff)/setup/sections/[id]/_lib
src/app/(staff)/setup/sections/[id]/_lib/section-reach-text.test.ts — Test: that sentence, and no service named to somebody who may not see it
src/app/(staff)/setup/sections/[id]/_lib/section-reach-text.ts — Which templates and services a change to a section reaches, in a sentence
src/app/(staff)/setup/sections/[id]/_lib/section-values-of.ts — The values the page of a section opens with
src/app/(staff)/setup/sections/[id]/_lib/section-values.ts — the type of what a person can change on a section's page
src/app/(staff)/setup/sections/[id]/_lib/use-section-form.ts — what the person changed on a section's page, with Save draft and Publish

## src/app/(staff)/setup/sections/[id]/actions
src/app/(staff)/setup/sections/[id]/actions/discard-section-draft-action.ts — Drops the unpublished draft of a section; the published wording stays as it is
src/app/(staff)/setup/sections/[id]/actions/save-section-action.test.ts — Test: a save carries the version and draft time on screen, and a page that does not say them is refused
src/app/(staff)/setup/sections/[id]/actions/save-section-action.ts — Publishes a section of the library (templates have the new words from then on), or with intent "draft" only keeps an unpublished draft

## src/app/(staff)/setup/sections/[id]/history
src/app/(staff)/setup/sections/[id]/history/page.tsx — The published versions of a section of the library

## src/app/(staff)/setup/sections/[id]/history/actions
src/app/(staff)/setup/sections/[id]/history/actions/restore-section-version-action.ts — Publishes an older version of a section again as a new version, then shows the history with it

## src/app/(staff)/setup/sections/_components
src/app/(staff)/setup/sections/_components/AddSectionButton.tsx — The Add section button and its dialog
src/app/(staff)/setup/sections/_components/AddSectionForm.tsx — What a new section of the library starts with
src/app/(staff)/setup/sections/_components/ConvertAllSections.tsx — "Convert all Word sections" in the "…" menu of the list: confirmation, then how each went
src/app/(staff)/setup/sections/_components/SectionMoreMenu.tsx — The "…" of a section in the list: Move to recycle bin
src/app/(staff)/setup/sections/_components/SectionUserNames.tsx — The templates that print a section and the services it is the scope of work of, by name
src/app/(staff)/setup/sections/_components/SectionsTable.test.tsx — Test: 50 a page, search and kind together, the empty library, where each section is used, who gets tick boxes
src/app/(staff)/setup/sections/_components/SectionsTable.tsx — The section library, with tick boxes and a "…" on each row for people who may delete
src/app/(staff)/setup/sections/_components/UsedInButton.tsx — Where a section is used, in its row

## src/app/(staff)/setup/sections/_lib
src/app/(staff)/setup/sections/_lib/section-rows.ts — The rows of the Sections list
src/app/(staff)/setup/sections/_lib/section-users-text.ts — "4 templates", "1 service" or "2 templates and 1 service"

## src/app/(staff)/setup/sections/actions
src/app/(staff)/setup/sections/actions/create-section-action.ts — Adds a section to the library from the Add section dialog

## src/app/(staff)/setup/templates
src/app/(staff)/setup/templates/page.tsx — Templates list: search, category and the count of all templates
src/app/(staff)/setup/templates/page.test.tsx — Tests for the subtitle count and empty words

## src/app/(staff)/setup/templates/[id]
src/app/(staff)/setup/templates/[id]/page.test.ts — tests that the template page has only the shared Back
src/app/(staff)/setup/templates/[id]/page.tsx — A template's page: its sections and paper (TemplateEditor), or the card of a Word template; History and Preview PDF in the head
src/app/(staff)/setup/templates/[id]/page.test.tsx — Test: everything that prints is given as sections, who may change what, and the notes of an older conversion

## src/app/(staff)/setup/templates/[id]/_components
src/app/(staff)/setup/templates/[id]/_components/TemplateEditor.tsx — The page of a template: its head with the menu, the list and the paper, and Publish at the foot
src/app/(staff)/setup/templates/[id]/_components/TemplateSections.tsx — The left side of the page: the list of its sections, with everything that can be done with one; each is a change of the text in the editor
src/app/(staff)/setup/templates/[id]/_components/SectionsSwitch.tsx — The button in the bar at the foot that hides the list of sections and shows it again
src/app/(staff)/setup/templates/[id]/_components/KeptTemplateText.tsx — A text from before the editor that the editor can't keep, to read only, with why
src/app/(staff)/setup/templates/[id]/_components/PublishQuestions.tsx — Asked before a publish: words of the library that changed, or automations that would stop
src/app/(staff)/setup/templates/[id]/_components/TurnedNote.tsx — The notice above the list of an older template: what became sections, what is off, missing or prints differently
src/app/(staff)/setup/templates/[id]/_components/SectionSettingsDialog.tsx — The settings of one section: name, kind, how it starts, a new page, and under More its rule and who it prints for
src/app/(staff)/setup/templates/[id]/_components/TemplateDetailsDialog.tsx — Name, category, page size, font, margins and description of a template, from the page's menu
src/app/(staff)/setup/templates/[id]/_components/TemplateVersionProvider.tsx — holds the version the page is showing for all its forms and lets their saves wait for each other; moves on with the page's own saves only, never with a refresh
src/app/(staff)/setup/templates/[id]/_components/TemplateVersionProvider.test.tsx — Test: a refresh does not move the version, the page's own save does
src/app/(staff)/setup/templates/[id]/_components/template-version-context.ts — the context behind TemplateVersionProvider
src/app/(staff)/setup/templates/[id]/_components/WordTemplateCard.tsx — A Word template's file: what it is, a Download Word file link, and (for people who may change templates) Replace Word file. Word templates are never edited in the app.
src/app/(staff)/setup/templates/[id]/_components/SectionRuleFields.tsx — The field that turns a section on
src/app/(staff)/setup/templates/[id]/_components/RuleAnswerFields.tsx — The answer that turns it on: picked from a list when the field has fixed answers, else a test with words
src/app/(staff)/setup/templates/[id]/_components/NewQuestionField.tsx — Adds a question that only decides a section
src/app/(staff)/setup/templates/[id]/_components/SplitByHeadings.tsx — "Split at its headings", for a section with headings: shows the sections, then makes them
src/app/(staff)/setup/templates/[id]/_components/PreviewWithSections.tsx — Preview PDF: sends what is on the screen to be printed, with the sections that are ticked; the ticks start with what the rules give for the sample company
src/app/(staff)/setup/templates/[id]/_components/PreviewStop.tsx — Why there is no preview, under its button, with "Show the place"
src/app/(staff)/setup/templates/[id]/_components/template-screen-context.ts — Lets the buttons in the head of the page ask for the text, page size and field names on the screen
src/app/(staff)/setup/templates/[id]/_components/FieldTypeRow.tsx — One field on the Field types card: label, type and choice options
src/app/(staff)/setup/templates/[id]/_components/FieldTypeRow.test.tsx — Test: the Automatic choice keeps S$ in capitals
src/app/(staff)/setup/templates/[id]/_components/FieldTypesCard.test.tsx — Tests for the Field types card
src/app/(staff)/setup/templates/[id]/_components/FieldTypesCard.people.test.tsx — Tests the person and fee settings on the Field types card
src/app/(staff)/setup/templates/[id]/_components/FieldTypesCard.tsx — Field types card on the template page: set each value's type, choices, who may be picked and the fee's service
src/app/(staff)/setup/templates/[id]/_components/OlderConversionNote.tsx — Says that a template was converted before the look of dates and names was carried over from Word, and what can be done now
src/app/(staff)/setup/templates/[id]/_components/CloseOlderConversion.tsx — "It is corrected": closes that note for a template corrected by hand
src/app/(staff)/setup/templates/[id]/actions/close-older-conversion-action.ts — Server action behind "It is corrected"
src/app/(staff)/setup/templates/[id]/_components/SectionRepeatFields.test.tsx — Tests who a section prints for, in its settings
src/app/(staff)/setup/templates/[id]/_components/SectionRepeatFields.tsx — What a section repeats for (each director, shareholder, contact or resolution) and, for people, the rule that says for whom it prints
src/app/(staff)/setup/templates/[id]/_components/SignatureSettings.tsx — The settings of the signature block that is selected in the text: what the person signs as, and its lines
src/app/(staff)/setup/templates/[id]/_components/AgreementSettings.tsx — The settings of the agreement block that is selected in the text: new page for the services, or the fixed words of the fee table or companies
src/app/(staff)/setup/templates/[id]/_components/AgreementSettings.test.tsx — Tests that typed wording is in the text at once, and that an emptied box keeps its place
src/app/(staff)/setup/templates/[id]/_components/MarginBox.tsx — One page margin to type, in millimetres; what is no margin is put back
src/app/(staff)/setup/templates/[id]/_components/PageLetterFields.tsx — The font and size of the whole template
src/app/(staff)/setup/templates/[id]/_components/PageMarginFields.tsx — "Page margins" in the template editor: the workspace's, or four of the template's own

## src/app/(staff)/setup/templates/[id]/_lib
src/app/(staff)/setup/templates/[id]/_lib/rule-field-options.ts — The fields a rule may test, for its select
src/app/(staff)/setup/templates/[id]/_lib/rule-answers.ts — The fixed answers of a field, or null when anything can be typed
src/app/(staff)/setup/templates/[id]/_lib/start-rule.ts — The rule a field starts with when it is chosen
src/app/(staff)/setup/templates/[id]/_lib/rule-answer-options.ts — The rules a field with fixed answers can have, for one select
src/app/(staff)/setup/templates/[id]/_lib/rule-answer-options.test.ts — Tests for it, over every stored code
src/app/(staff)/setup/templates/[id]/_lib/save-queue.ts — Lets the saves of one page wait for each other, each carrying the version the last one made
src/app/(staff)/setup/templates/[id]/_lib/use-template-page.ts — What was changed on the page, details and text, and its one save: Publish
src/app/(staff)/setup/templates/[id]/_lib/changed-wordings.ts — The sections of the library whose words are other than the page has shown, with how each begins now
src/app/(staff)/setup/templates/[id]/_lib/use-library-words.ts — The library's wording on the paper, read again when somebody comes back to the page and before a publish
src/app/(staff)/setup/templates/[id]/_lib/use-section-steps.ts — Runs a change of the list, says it is done only when the text changed, with an Undo of that change alone
src/app/(staff)/setup/templates/[id]/actions/refresh-section-wordings-action.ts — The wording of now of the sections on screen; quiet when it fails
src/app/(staff)/setup/templates/[id]/_lib/template-rows.ts — The rows of the list, read from the text in the editor
src/app/(staff)/setup/templates/[id]/_lib/template-rows.test.ts — Tests what a row says, and which sections follow the library
src/app/(staff)/setup/templates/[id]/_lib/template-values.ts — The details of a template as its page holds them
src/app/(staff)/setup/templates/[id]/_lib/split-section.ts — The sections a section can be cut into at its headings, or null
src/app/(staff)/setup/templates/[id]/_lib/save-queue.invariants.test.ts — Property test: one page never conflicts with itself, and a failed save holds up none
src/app/(staff)/setup/templates/[id]/_lib/save-status-text.ts — The line beside Publish: publishing, "Publishing makes version 5", or which one is published
src/app/(staff)/setup/templates/[id]/_lib/save-status-text.test.ts — Tests for it
src/app/(staff)/setup/templates/[id]/_lib/still-refused.ts — Whether the reason Publish was refused for still holds for the text on the screen
src/app/(staff)/setup/templates/[id]/_lib/still-refused.test.ts — Tests for it
src/app/(staff)/setup/templates/[id]/_lib/unknown-fields-note.ts — The line beside Publish about braces that hold no field anybody knows
src/app/(staff)/setup/templates/[id]/_lib/unknown-fields-note.test.ts — Tests for it
src/app/(staff)/setup/templates/[id]/_lib/read-option-lines.test.ts — Tests that an unchanged option keeps the value behind it
src/app/(staff)/setup/templates/[id]/_lib/read-option-lines.ts — The options typed one per line, each with the value behind it

## src/app/(staff)/setup/templates/[id]/actions
src/app/(staff)/setup/templates/[id]/actions/replace-word-file-action.ts — Replaces a Word template's Word file with the uploaded .docx. The result says how many fields the new file has, and what in it Oakportal cannot fill yet. Refuses when the page is out of date.
src/app/(staff)/setup/templates/[id]/actions/save-template-action.ts — Server action: publishes a template, details and text (refuses a save with no page version; returns the new one)
src/app/(staff)/setup/templates/[id]/actions/load-section-wordings-action.ts — Server action: the wording of sections of the library that are about to go in
src/app/(staff)/setup/templates/[id]/actions/decide-preview-sections-action.ts — Which sections of the template on screen print for the sample company before anything is ticked
src/app/(staff)/setup/templates/[id]/actions/share-section-action.ts — Server action: puts a section of the template in the library and gives back the link to it
src/app/(staff)/setup/templates/[id]/actions/save-actions-version.test.ts — Test: the three template saves pass the page's version on and refuse a missing or bad one
src/app/(staff)/setup/templates/[id]/actions/save-field-types-action.ts — Server action: save a template's field types (refuses a save with no page version; returns the new one)

## src/app/(staff)/setup/templates/[id]/preview
src/app/(staff)/setup/templates/[id]/preview/route.ts — Template rendered as PDF. GET: as last published, with the sections ticked in the link (?on=, ?off=), or one just made (?made=); POST: the text on the screen, answered with where it is
src/app/(staff)/setup/templates/[id]/preview/route.test.ts — Tests: the link prints the published template, the form what is on the screen; a form of another site is refused, in plain words
src/app/(staff)/setup/templates/[id]/word-file/route.ts — The Word file of a Word template, saved by the browser.

## src/app/(staff)/setup/templates/_components
src/app/(staff)/setup/templates/_components/TemplatesHeadMenu.tsx — The "…" menu of the list's head, for owners: Remove all but…
src/app/(staff)/setup/templates/_components/NewTemplateButton.tsx — New template: name and category, then its page with an empty list
src/app/(staff)/setup/templates/_components/TemplatesTable.tsx — templates table, paged: search left, Columns right; a row opens its template, with a "…" menu per row
src/app/(staff)/setup/templates/_components/OlderConversionChip.tsx — The filter "Older conversion" of the template list with its number, a link; not there without any
src/app/(staff)/setup/templates/_components/TemplatesTable.test.tsx — Tests for the row-click switch, the empty words, the category pill and the row menu
src/app/(staff)/setup/templates/_components/TemplateMoreMenu.tsx — The "…" menu of a template, in its list row (Edit, Duplicate, History, Turn on or off) and on its page (Duplicate, and turning on or off by the name of what it does); opens the copy through a link, so unsaved work is asked about first
src/app/(staff)/setup/templates/_components/TemplateMoreMenu.test.tsx — Tests its items, opening the copy and the refusal message
src/app/(staff)/setup/templates/_components/TemplateSwitchDialog.tsx — The one dialog before a template is turned on or off: what moves or uses it, what the conversion reported, and what stops it
src/app/(staff)/setup/templates/_components/TemplateSwitchDialog.test.tsx — Tests that everything is shown first, a stop has no confirm button, refusals, and which version the page takes over
src/app/(staff)/setup/templates/_components/TemplateSwitchButton.tsx — The button that opens that dialog, named after what it does now
src/app/(staff)/setup/templates/_components/SwitchUsers.tsx — The presets, automations and open runs in that dialog
src/app/(staff)/setup/templates/_components/SwitchReport.tsx — What the conversion from Word reported, in that dialog

## src/app/(staff)/setup/templates/_lib
src/app/(staff)/setup/templates/_lib/template-rows.ts — list rows with field counts
src/app/(staff)/setup/templates/_lib/switch-words.ts — The title, explanation and toast of the switch dialog

## src/app/(staff)/setup/templates/actions
src/app/(staff)/setup/templates/actions/create-template-action.ts — server action: create a template
src/app/(staff)/setup/templates/actions/duplicate-template-action.ts — server action: duplicate a template and return the copy's id
src/app/(staff)/setup/templates/actions/load-template-switch-action.ts — server action: what turning a template on or off changes now
src/app/(staff)/setup/templates/actions/switch-template-action.ts — server action: turn it on or off as the dialog showed it

## src/app/(staff)/setup/users
src/app/(staff)/setup/users/page.tsx — Users: staff table with roles, and the invite dialog

## src/app/(staff)/setup/users/_components
src/app/(staff)/setup/users/_components/ChangeRoleForm.tsx — role select form
src/app/(staff)/setup/users/_components/EditMemberDialog.tsx — Edit user dialog (role, suspend, remove)
src/app/(staff)/setup/users/_components/InviteUserDialog.tsx — opens the invite form
src/app/(staff)/setup/users/_components/InviteUserForm.tsx — name, email and role form
src/app/(staff)/setup/users/_components/InviteUserForm.test.tsx — Test: the role starts on a disabled "Choose a role" and is required
src/app/(staff)/setup/users/_components/MemberIdentity.tsx — avatar, name and email cell (the email wraps only after the @)
src/app/(staff)/setup/users/_lib/email-parts.tsx — emailParts(): an email with a line break allowed only after the @
src/app/(staff)/setup/users/_components/MemberIdentity.test.tsx — Tests that the email wraps only after the @ and keeps its hover title
src/app/(staff)/setup/users/_components/MemberRowActions.tsx — row buttons for role, suspend and remove
src/app/(staff)/setup/users/_components/RemoveMemberDialog.tsx — confirm removal
src/app/(staff)/setup/users/_components/UsersTable.tsx — people table, paged, with search and row actions; a search with no hits says so and offers Clear search
src/app/(staff)/setup/users/_components/UsersTable.test.tsx — Tests for the empty-list words

## src/app/(staff)/setup/users/_lib
src/app/(staff)/setup/users/_lib/to-member-rows.ts — row view model with labels and tones
src/app/(staff)/setup/users/_lib/user-columns.ts — Columns chooser options

## src/app/(staff)/setup/users/actions
src/app/(staff)/setup/users/actions/invite-user-action.ts — invite server action
src/app/(staff)/setup/users/actions/remove-member-action.ts — remove server action
src/app/(staff)/setup/users/actions/revalidate-users.ts — refreshes users and roles screens
src/app/(staff)/setup/users/actions/unlink-microsoft-account-action.ts — unlink a member's Microsoft account server action
src/app/(staff)/setup/users/actions/set-member-active-action.ts — suspend or reactivate server action
src/app/(staff)/setup/users/actions/update-member-role-action.ts — role change server action

## src/app/(staff)/setup/workspace
src/app/(staff)/setup/workspace/page.tsx — Workspace settings page: name, logo and the "Always send a copy to" list

## src/app/(staff)/setup/workspace/_components
src/app/(staff)/setup/workspace/_components/AlwaysCcCard.tsx — Setup card for "Always send a copy to"
src/app/(staff)/setup/workspace/_components/AlwaysCcCard.test.tsx — Tests that a save that cannot be sent says so and frees the card
src/app/(staff)/setup/workspace/_components/RemoveLogoButton.tsx — remove-logo button (client)
src/app/(staff)/setup/workspace/_components/WorkspaceSettingsForm.tsx — name and logo form, with address, UEN and time zone in a fold

## src/app/(staff)/setup/workspace/actions
src/app/(staff)/setup/workspace/actions/remove-workspace-logo-action.ts — remove-logo server action
src/app/(staff)/setup/workspace/actions/save-always-cc-action.ts — server action: saves the always-CC list
src/app/(staff)/setup/workspace/actions/save-workspace-action.ts — save name and logo server action

## src/app/(staff)/setup/workspace/logo
src/app/(staff)/setup/workspace/logo/route.ts — serves the workspace logo for the preview

## src/app/fonts
src/app/fonts/geist-latin.woff2 — Geist variable font (latin), kept in the repo so builds never fetch Google Fonts
src/app/fonts/geist-mono-latin.woff2 — Geist Mono variable font (latin)
src/app/fonts/mrs-saint-delafield-latin.woff2 — Mrs Saint Delafield signature font (latin)

## src/app/mcp
src/app/(public)/f/[publicId]/_components/PublicFormReceiptActions.test.tsx — Tests for PublicFormReceiptActions
src/app/(public)/f/[publicId]/_components/PublicFormReceiptActions.tsx — The two actions on the confirmation page: the PDF download (a plain link) and "Email me a copy" (a plain form post with the receipt token in a
src/app/(public)/f/[publicId]/_components/public-field-aria.ts — Aria name, describedby (hint, help, ID note, error), invalid and autoFocus attributes for a question
src/app/mcp/route.ts — Streamable HTTP endpoint (POST, GET, DELETE) for the MCP server
src/app/(staff)/documents/esigning/_lib/with-relative-dates.ts — writes each listed envelope's dates, signing summary and button on the server, so the client table never computes "today"
src/app/(staff)/documents/esigning/_lib/with-relative-dates.test.ts — tests who opens the wizard, the due-soon rule, which envelopes keep an expiry and the written dates
src/app/(staff)/documents/intake/actions/accept-and-apply-action.ts — server action: accepts the changes the page showed and applies them in one step; returns the company that was created
src/app/(staff)/documents/intake/actions/accept-and-apply-action.test.ts — Its test
src/app/(staff)/preview/_components/PreviewCompanySearch.tsx — company search box for the client-link preview, using the shared palette search action
src/app/(staff)/preview/_components/PreviewFormPages.test.tsx — Test: the page status shows only a real section label, the review step counts, a block divider is not a page
src/app/(staff)/preview/_components/PreviewModeBar.test.tsx — Test: PreviewModeBar
src/app/(staff)/preview/_components/PreviewModeBar.tsx — Computer and Phone links of the form preview, keeping the Back address
src/app/(staff)/preview/_lib/load-preview-company.ts — loads the previewed company by id (permission checked); null when missing, never another company
src/app/(staff)/preview/_lib/read-preview-view.test.ts — Test: readPreviewView
src/app/(staff)/preview/_lib/read-preview-view.ts — Reads ?view= on the form preview: computer, or phone only when asked
src/app/(staff)/documents/esigning/_lib/pending-upload.ts — holds PDFs dropped on the e-signing list until the New envelope wizard takes them
src/app/(staff)/documents/esigning/_lib/pending-upload.test.ts — tests that dropped PDFs are handed over once, expire after 30 seconds and are cleared
src/app/(staff)/documents/esigning/_lib/pending-upload-slot.ts — the in-memory slot that holds dropped PDFs in this tab
src/app/(staff)/documents/esigning/_lib/clear-pending-upload.ts — forgets held PDFs (sign-out and workspace switch)
src/app/(staff)/documents/esigning/_lib/envelope-list-href.test.ts — Tests the list link with the Company search: in the link, and back to page 1 when it changes
src/app/(staff)/documents/esigning/_lib/sort-picked-files.ts — splits picked files into usable PDFs and a plain reason for each other one
src/app/(staff)/documents/esigning/_lib/sort-picked-files.test.ts — Tests the split: not a PDF, over 25 MB, bad file first
src/app/(staff)/documents/forms/[id]/_lib/build-settings-tab-props.test.ts — Test: buildSettingsTabProps
src/app/(staff)/documents/forms/[id]/_lib/build-settings-tab-props.ts — Reads a form (its stored settings and questions) into the props of the settings tab's cards
src/app/(staff)/documents/forms/[id]/_lib/with-draft-times.ts — expiry uses the short weekday date
src/app/(staff)/documents/forms/[id]/_lib/draft-sort-value.ts — The saved drafts sort keys and values
src/app/(staff)/documents/forms/[id]/page.drafts.test.tsx — Tests paging and sorting of the saved drafts tab
src/app/(staff)/documents/forms/[id]/page.respondent.test.tsx — Tests that the Settings tab has the "Respondent name" card
src/app/(staff)/documents/forms/[id]/_lib/with-submission-times.ts — adds server-formatted date text to form response rows
src/app/(staff)/documents/forms/[id]/_lib/active-filter-labels.ts — The filters that are on, as plain words, so an empty result names them
src/app/(staff)/documents/forms/[id]/_lib/build-export-href.ts — The export download address for the dialog's choices
src/app/(staff)/documents/forms/[id]/_lib/build-responses-href.ts — The responses tab of a form with its filter in the address
src/app/(staff)/documents/forms/[id]/_lib/response-column-options.ts — The fixed and answer columns of the responses table, for the column chooser
src/app/(staff)/documents/forms/[id]/_lib/split-export-tags.ts — Tags typed in one export box: commas separate them, blanks are dropped
src/app/(staff)/documents/forms/[id]/_lib/active-filter-labels.test.ts — Tests for active-filter-labels
src/app/(staff)/documents/forms/[id]/_lib/build-export-href.test.ts — Tests for build-export-href
src/app/(staff)/documents/forms/[id]/_lib/filter-date-text.ts — A filter date (yyyy-mm-dd, as it rides in the address) as day-first words in Singapore time: "2026-12-01" gives "1 Dec 2026"
src/app/(staff)/documents/forms/[id]/_lib/respondent-name-questions.test.ts — Tests which questions the "Respondent name" card offers
src/app/(staff)/documents/forms/[id]/_lib/respondent-name-questions.ts — the questions that card lists, with ID-number ones marked as not choosable
src/app/(staff)/documents/forms/[id]/_lib/response-status-words.ts — The plain words for each status chip of the responses list
src/app/(staff)/_shared/action-failure-text.ts — Gets the failure message from an action result
src/app/(staff)/_shared/live-company-id.ts — Checks a company id is live and readable
src/app/(staff)/_shared/toast-on-failure.test.ts — Its test
src/app/(staff)/_shared/toast-on-failure.ts — Runs a form action and toasts a failure
src/app/(staff)/_shared/use-toasted-action.ts — Hook wrapping a form action with a failure toast
src/app/(staff)/companies/bizfile/_components/BizfileUploadScreen.test.tsx — Tests for BizfileUploadScreen
src/app/(staff)/companies/bizfile/_components/BizfileUploadScreen.tsx — Settings card first (naming the top-bar company, or asking for one, with New company for people who may create companies), then the upload card; the AI model choice only for connector admins
src/app/(staff)/companies/bizfile/_components/BizfileExistsNotice.test.tsx — Tests for BizfileExistsNotice
src/app/(staff)/companies/bizfile/_components/BizfileExistsNotice.tsx — Notice that a BizFile's UEN is already a company, with a button to review it for that company and a link to open it
src/app/(staff)/companies/bizfile/_lib/new-company-choice.ts — The company field value and label for "New company (read from this BizFile)"
src/app/(staff)/companies/bizfile/_lib/starting-company-choice.test.ts — Its test
src/app/(staff)/companies/bizfile/_lib/starting-company-choice.ts — The company field's first value: New company when asked and allowed, else the top-bar company
src/app/(staff)/companies/bizfile/_lib/should-submit-bizfile.test.ts — Its test
src/app/(staff)/companies/bizfile/_lib/should-submit-bizfile.ts — Decides when a BizFile is sent
src/app/(staff)/companies/bizfile/_lib/effective-bizfile-model.ts — the BizFile model really used: Auto unless the person can update connectors
src/app/(staff)/companies/bizfile/_lib/effective-bizfile-model.test.ts — Tests for effective-bizfile-model
src/app/(staff)/contacts/_components/PossibleMatchWarning.tsx — Warning on Add contact listing existing contacts that look the same, with Create anyway
src/app/(staff)/contacts/_components/duplicate-pairs-preview.test.ts — Its test
src/app/(staff)/contacts/_components/duplicate-pairs-preview.ts — Caps the duplicates dialog at 50 pairs
src/app/(staff)/contacts/_components/ContactContactFields.test.tsx — Tests that the Finance and HR boxes have a visible group label and stay off, with a note, until the contact has an email or phone.
src/app/(staff)/documents/vault/upload/_lib/should-auto-start-upload.test.ts — Its test
src/app/(staff)/documents/vault/upload/_lib/should-auto-start-upload.ts — Decides when vault files start on their own
src/app/(staff)/setup/backup/_lib/read-schedule-frequency.test.ts — Its test
src/app/(staff)/setup/backup/_lib/read-schedule-frequency.ts — Reads Off, Every day or Every week and refuses anything else
src/app/(staff)/acra/_components/AcraProspectDialog.tsx — Dialog opened by an ACRA row click for an entity that is not a client yet; offers Add as prospect
src/app/(staff)/companies/[id]/_components/ShareholderPercentField.tsx — Percentage-held box that warns live when the company's shareholdings would pass 100 %
src/app/(staff)/companies/[id]/_components/format-audit-when.test.ts — Its test
src/app/(staff)/companies/[id]/_components/format-audit-when.ts — Audit When cell text, "25 Nov 2026, 11:24"
src/app/(staff)/companies/[id]/_components/ContactRowActions.test.tsx — Tests for ContactRowActions
src/app/(staff)/companies/[id]/_components/ContactRowActions.tsx — Unlink control on one person row of the Contact details tab
src/app/(staff)/companies/[id]/_components/group-contact-links.test.ts — Tests for group-contact-links
src/app/(staff)/companies/[id]/_components/group-contact-links.ts — groups a company's contact links into one row per person with their roles
src/app/(staff)/documents/vault/_lib/normal-money-text.ts — Turns an amount into comparable cents text
src/app/(staff)/documents/vault/_lib/plan-extracted-reading.ts — Checks the Extracted form's reading against its loaded values and stamp before anything is written
src/app/(staff)/documents/vault/_lib/reading-form-values.ts — Reads the four reading values (typed or loaded) from the form
src/app/(staff)/documents/vault/_lib/reading-values-changed.test.ts — Tests for the reading comparison
src/app/(staff)/documents/vault/_lib/reading-values-changed.ts — Tells whether typed reading values differ from the loaded ones
src/app/(staff)/documents/vault/_lib/vault-tiles.ts — The vault status tiles: order, labels, notes and colours
src/app/(staff)/documents/vault/_lib/vault-update-input.test.ts — Tests for vaultUpdateInput
src/app/(staff)/documents/vault/_lib/vault-update-input.ts — Builds the partial update from only the fields a vault form posted
src/app/(staff)/setup/audit/_lib/audit-action-label.test.ts — Tests for the short audit action labels (whole-word matching, link shown)
src/app/(staff)/setup/audit/_lib/audit-action-tone.test.ts — Tests for it
src/app/(staff)/setup/audit/_lib/to-audit-row-view.test.ts — Test: the standard date-time format
src/app/(public)/f/[publicId]/seen/route.ts — GET route the public form page loads as a one-pixel image; counts one view per browser session.
src/app/(staff)/communication/_lib/communication-from.ts — Who a logged communication shows as From (staff name for outbound, address for inbound)
src/app/(staff)/communication/_lib/channel-slug.test.ts — Tests for channelSlug
src/app/(staff)/communication/_lib/channel-slug.ts — A channel as plain words for the page address ("email", not EMAIL_CHANNEL)
src/app/(staff)/communication/_lib/channel-choices.ts — the one list of communication channels for the Filter menu and the Log form
src/app/(staff)/communication/_lib/channel-choices.test.ts — Tests for channel-choices
src/app/(staff)/communication/_lib/load-logged-communications.ts — loads the logged calls, meetings and notes for a page, with edit and remove access
src/app/(staff)/communication/_lib/load-edit-notes.ts — "Edited by X, date" notes from the latest edit in the audit history
src/app/(staff)/setup/backup/import/_components/DeleteEntryButton.tsx — Delete entry button with a confirm dialog
src/app/(staff)/setup/backup/import/actions/delete-oakcloud-import-action.ts — Server action behind Delete entry
src/app/(staff)/_shared/CopyButton.tsx — Copy button for any text (toast, "Copied", fallback box); the forms CopyLinkButton wraps it
src/app/(staff)/_shared/ManualCopyField.tsx — Read-only pre-selected box shown when copying fails (selects on iOS too), with "press Ctrl C"
src/app/(staff)/_shared/ManualCopyField.test.tsx — Tests that the copy-by-hand box selects its whole text
src/app/(staff)/_shared/use-copy-text.ts — Hook that copies text and shows a success or "press Ctrl C" toast
src/app/(staff)/_home/FirstStepsCard.tsx — Start here card with set-up steps for a firm with no clients yet
src/app/(staff)/setup/backup/import/_components/report/SkipReasons.tsx — "Why skipped" fold on the import page.
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/resolve-ai-warning-action.ts — Clears a response's AI warning for the signed-in person
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/reveal-response-id-numbers-action.ts — Server action: reveal the ID numbers kept in one response (audited, needs a reason)
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/delete-attachment-action.ts — Deletes one file from a response, with a reason
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/delete-response-action.ts — Deletes one response with a reason, then goes back to the form's responses
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/link-response-record-action.test.ts — Tests the link action
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/link-response-record-action.ts — server action to link or unlink
src/app/(staff)/documents/forms/[id]/responses/[rid]/actions/set-response-review-action.ts — The result of a review change: the state now and the state before it (the Undo target), or a failure
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/RevealResponseIdsButton.tsx — Reveal button and card for ID numbers kept in a response; asks for a reason, hides after 30 seconds
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/link-toasts.test.ts — Tests the messages after linking
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/link-toasts.ts — messages after a link is saved or removed
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/AnswerCopyButton.tsx — A small copy button for one answer, copying exactly the text shown
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/DeleteAttachmentButton.tsx — Removes one file from a response after a required reason
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/LinkResponseDialog.test.tsx — Tests the Change company box selects the old name
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/LinkResponseDialog.tsx — dialog to link a response to a company or contact
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseDeleteButton.tsx — Deletes this response after a required reason, from the page's More menu
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseHistoryCard.tsx — The History card: the audit entries for one response, newest first, with a line when older ones were left out
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseRecordCard.test.tsx — Tests the Record card's company and contact links
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseRecordCard.tsx — Record card with company and contact link, change and remove
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseReviewCard.tsx — The review state of one response: the four states as one control (a choice saves at once), who set it and when, an Undo that puts the
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseReviewCard.test.tsx — Tests that Edit tags lines up with the tags
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseHistoryCard.test.tsx — Tests for ResponseHistoryCard
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseRecordCard.focus.test.tsx — Tests focus after Remove link, and that Change and Remove link wrap together
src/app/(staff)/actions/workspace-id-schema.ts — Zod schema for a workspace id (cuid or UUID).
src/app/(staff)/setup/backup/import/_components/report/CreatedUpdatedCounts.tsx — Rows created and overwritten per table in an import report.
src/app/(staff)/setup/backup/import/_lib/existing-workspace-names.ts — Names of workspaces in a saved preview that already exist.
src/app/(staff)/setup/backup/import/_lib/overwrite-notice.ts — The notice that a re-import overwrites Oakportal edits.
src/app/(staff)/acra/_lib/build-acra-csv.ts — ACRA rows to CSV with the page's columns
src/app/(staff)/acra/export/route.ts — GET download of the ACRA CSV (?q= search, ?sort= order)
src/app/(staff)/companies/[id]/audit/export/route.ts — GET download of the company audit CSV (?kind=)
src/app/(staff)/contacts/[id]/audit/export/route.ts — GET download of the contact audit CSV
src/app/(staff)/documents/generate/_components/FieldInput.test.tsx — Tests for FieldInput: the control drawn for each type, and its problem message inside the field and linked to it
src/app/(staff)/documents/generate/_components/FieldInput.tsx — One value control from its field type: date, time, number, S$ amount, textarea, dropdown (a choice, yes or no) or text
src/app/(staff)/documents/generate/_components/EffectiveDateInput.tsx — When an agreement takes effect: a date box, or the words "the date of signing"
src/app/(staff)/documents/generate/_components/GenerateWizard.test.tsx — Tests the steps, the bar, old drafts at their new step, and too many companies
src/app/(staff)/documents/generate/_components/PartyContactSearch.tsx — Search any contact (at least 2 characters) and tick them for a people list
src/app/(staff)/documents/generate/_components/PartyPicker.tsx — Choose the source of a people list (officers, shareholders, any contact), then the people
src/app/(staff)/documents/generate/_components/PartySourceList.tsx — Tick boxes for the officers or shareholders offered, with search and pages past 20
src/app/(staff)/documents/generate/_components/PeopleCard.test.tsx — Tests for the People card: nobody by default, one row per person, company-only question, status pill, where problems show, labels
src/app/(staff)/documents/generate/_components/PeopleCard.tsx — Step 3 People card: per list and company a picker, and the questions for each picked person
src/app/(staff)/documents/generate/_components/PickedPersonRow.tsx — One picked person with posts, Remove and the questions asked of them
src/app/(staff)/documents/generate/_components/WizardCompanyStep.test.tsx — Tests for the Companies step: 20 a page, one line each, the picked ones beside, the limit
src/app/(staff)/documents/generate/_components/DraftBody.tsx — The editor of a made draft at the last step: live fields, Word or older text
src/app/(staff)/documents/generate/_components/DraftStops.tsx — What keeps a draft from being finalised, with the way to its place or answer
src/app/(staff)/documents/generate/_components/ShowMissingPlace.tsx — Button beside what stops a draft: shows and selects the place where the words of a section are missing, or goes to the answer
src/app/(staff)/documents/generate/_components/DraftBody.test.tsx — Tests which editor a made draft gets
src/app/(staff)/documents/generate/_components/DraftNextSteps.tsx — What follows on Save for a made document: Finalise, and Create envelope in e-signing. Saves first
src/app/(staff)/documents/generate/_components/DraftNextSteps.test.tsx — Tests what follows on Save for a draft with and without a batch and for a finalised document
src/app/(staff)/documents/generate/_components/DraftWorkflow.tsx — Generate documents at its last step for a made document (?document=): its head with history, comments and downloads, and its desk
src/app/(staff)/documents/generate/_components/DraftWorkflowDesk.tsx — Step 3 for made documents: the documents made together as tabs, each in its own editor, with Save in place of Generate
src/app/(staff)/documents/generate/_components/GeneratePage.tsx — Reads the page again when the router shows it as it was before Back, then shows the wizard
src/app/(staff)/documents/generate/_components/OpenedGeneratePage.tsx — The wizard for the address of the page, with what this tab kept of its draft
src/app/(staff)/documents/generate/_components/DraftClashNotice.tsx — Says that another window was first with this draft, and offers the newer one or a draft of its own
src/app/(staff)/documents/generate/_lib/wizard-draft-state.test.ts — Tests for the above
src/app/(staff)/documents/generate/_lib/wizard-draft-state.ts — Turns a saved draft into wizard state, dropping missing items
src/app/(staff)/documents/generate/actions/delete-wizard-draft-action.ts — Server action: delete draft
src/app/(staff)/documents/generate/actions/save-wizard-draft-action.ts — Server action: save draft
src/app/(staff)/documents/generated/[id]/docx/route.ts — GET route that downloads the Word file.
src/app/(staff)/documents/vault/[id]/_components/VaultSplitButton.tsx — Header Split button and dialog
src/app/(staff)/documents/vault/[id]/_components/VaultSplitPicker.tsx — Thumbnails with split toggles and a parts list
src/app/(staff)/documents/vault/[id]/_components/VaultFileWithoutReadingButton.tsx — Head button
src/app/(staff)/documents/vault/[id]/_components/VaultMoveBackToReviewButton.tsx — Move back to review button
src/app/(staff)/documents/vault/[id]/_lib/split-blocked-reason.ts — Why a document cannot be split
src/app/(staff)/documents/vault/[id]/_lib/pending-head-action.test.ts — Tests for it
src/app/(staff)/documents/vault/[id]/_lib/pending-head-action.ts — Head action for a document pending review
src/app/(staff)/documents/vault/[id]/_lib/viewer-pages.ts — the pages the vault viewer lists, falling back to the pages found in the PDF itself
src/app/(staff)/documents/vault/[id]/_lib/viewer-pages.test.ts — tests for viewerPages
src/app/(staff)/documents/vault/[id]/_lib/with-upload-event.ts — the vault history list with the upload line added when the history has none
src/app/(staff)/documents/vault/[id]/_lib/with-upload-event.test.ts — tests for withUploadEvent
src/app/(staff)/documents/vault/actions/split-vault-document-action.ts — Server action for the Split dialog
src/app/(staff)/documents/vault/actions/search-vault-contacts-action.ts — Server action for the contact name search
src/app/(staff)/documents/vault/actions/file-without-reading-action.ts — Server action for the new service
src/app/(staff)/documents/vault/actions/move-back-to-review-action.ts — Server action for Move back to review
src/app/(staff)/profile/assistant/_components/ConversationList.tsx — List rows with Open and Delete
src/app/(staff)/profile/assistant/_components/ConversationMessage.tsx — One saved message drawn as Markdown
src/app/(staff)/profile/assistant/_components/DeleteConversationButton.tsx — Delete button
src/app/(staff)/profile/assistant/_components/OpenConversation.tsx — Transcript card with rename and continue
src/app/(staff)/profile/assistant/_components/RenameConversationForm.tsx — Rename form
src/app/(staff)/profile/assistant/actions/delete-conversation-action.ts — Server action that deletes
src/app/(staff)/profile/assistant/actions/rename-conversation-action.ts — Server action that renames
src/app/(staff)/setup/backup/_components/RestoreConfirmFields.tsx — The typed RESTORE field and the restore buttons in the Restore dialog
src/app/(staff)/setup/backup/_components/RestoreDoneSummary.tsx — Short summary of a finished restore: counts and notices
src/app/(staff)/setup/backup/_components/JobsCard.tsx — Jobs card (last run and status per job)
src/app/(staff)/setup/backup/actions/restore-backup-action.ts — Server action that restores a workspace backup over live data
src/app/(staff)/setup/backup/actions/last-restore-action.ts — Action returning the last restore outcome
src/app/(public)/f/[publicId]/_components/copy-text-to-clipboard.test.ts — Tests: copyTextToClipboard
src/app/(public)/f/[publicId]/_components/copy-text-to-clipboard.ts — Puts text on the clipboard
src/app/(public)/f/[publicId]/_components/info-block-classes.ts — The class names of an info block's box: the box itself, bare (no box), and a token tint
src/app/(public)/f/[publicId]/_components/info-block-padding.test.ts — Tests: infoBlockPadding
src/app/(public)/f/[publicId]/_components/info-block-padding.ts — The padding a block stores, side by side
src/app/(public)/f/[publicId]/_components/keep-enter-from-submitting.test.ts — Tests: keepEnterFromSubmitting
src/app/(public)/f/[publicId]/_components/keep-enter-from-submitting.ts — The FAQ search box sits inside the answers form, where Enter would send the form
src/app/(public)/f/[publicId]/_components/public-field-id.test.ts — Tests for the above.
src/app/(public)/f/[publicId]/_components/public-field-id.ts — Id used to tie a question's label to its control.
src/app/(public)/f/[publicId]/_components/repeat-total-values.test.ts — Tests for repeat-total-values: the values of a section's total question as the browser sees them, by entry.
src/app/(public)/f/[publicId]/_components/repeat-total-values.ts — The values of a section's total question as the browser sees them, by entry, leaving out entries a rule has switched off
src/app/(public)/f/[publicId]/_components/read-total-controls.ts — The form's controls as the running total reads them, counting a control a disabled fieldset switches off.
src/app/(public)/f/[publicId]/_components/read-total-controls.test.ts — Tests for read-total-controls: a control inside a disabled fieldset counts as disabled though its own flag is false.
src/app/(public)/not-found.tsx — Public "link not valid" page.
src/app/(public)/s/[token]/_lib/sign-field-label.test.ts — Tests for the above.
src/app/(public)/s/[token]/_lib/sign-field-label.ts — Default names for unlabelled signing fields.
src/app/(staff)/not-found.tsx — Staff not-found inside the shell.
src/app/(staff)/profile/signature/_lib/primary-family.ts — First family of a font-family list.
src/app/(staff)/profile/signature/_lib/render-typed-signature.test.ts — Tests for loaded, failed, missing and timed-out font.
src/app/(staff)/profile/signature/_lib/signature-font-loaded.ts — Waits for the real font face with a timeout.
src/app/not-found.tsx — Root 404 using the auth card.
src/app/(public)/s/[token]/_lib/fit-font-size.test.ts — Tests for `fitFontSize`.
src/app/(public)/s/[token]/_lib/fit-font-size.ts — Largest font size that fits a width.
src/app/(staff)/setup/templates/_components/NewTemplateForm.tsx — Name form inside the dialog
src/app/(staff)/documents/esigning/[id]/_lib/stopped-signer-text.test.ts — Tests for it.
src/app/(staff)/documents/esigning/[id]/_lib/stopped-signer-text.ts — Exact signer line for stopped envelopes.
src/app/(staff)/documents/esigning/[id]/_lib/esigning-idle-state.test.ts — Tests for it
src/app/(staff)/documents/esigning/[id]/_lib/esigning-idle-state.ts — IDLE_ESIGNING_STATE in its own file
src/app/(staff)/documents/esigning/[id]/_lib/not-emailed-ids.ts — Signers whose invitation never left because email is not set up here, and on request those whose invitation failed or is not recorded
src/app/(staff)/documents/esigning/[id]/_lib/not-emailed-ids.test.ts — Tests for signers never emailed
src/app/(staff)/documents/esigning/[id]/_lib/unrecorded-mail-ids.ts — Signers whose invitation was due and has no outcome in the trail, because the server ended before the email was recorded
src/app/(staff)/documents/esigning/[id]/_lib/unrecorded-mail-ids.test.ts — Tests what counts as a record of the invitation
src/app/(staff)/documents/esigning/[id]/_lib/audit-people.test.ts — Tests the filter keys, labels, counts, and the email and portal-id merge rules
src/app/(staff)/documents/esigning/[id]/_lib/audit-people.property.test.ts — Property tests: unique labels and keys, counts match rows, a clear email or portal proof merges, no proof never does
src/app/(staff)/documents/esigning/[id]/_lib/audit-people.ts — Who each audit row is about, and the people the trail can be filtered by with counts
src/app/(staff)/documents/esigning/[id]/_lib/completion-mail-outcomes.test.ts — Tests the completion mail outcomes, the sender's own copy and a run with no sender included
src/app/(staff)/documents/esigning/[id]/_lib/completion-mail-outcomes.ts — Who the completion emails reached, failed, may not have reached or never left for, from the latest event of each; names the sender for their own copy, and notes a run with no sender apart from failed mails
src/app/(staff)/documents/esigning/[id]/_lib/document-rows.ts — The documents of an envelope for its page: finished file or original, with their links; the certificate last
src/app/(staff)/documents/esigning/[id]/_lib/download-failure-text.ts — What to say after "Download all" came back without a zip
src/app/(staff)/documents/esigning/[id]/_lib/envelope-back-href.test.ts — Tests the return address, and that other sites, this page and the wizard are refused
src/app/(staff)/documents/esigning/[id]/_lib/envelope-back-href.ts — Where an envelope page's Back goes: the company or portal page it came from, else the list as it was left
src/app/(staff)/documents/esigning/[id]/_lib/envelope-preview-href.ts — The Preview as the signer address, returning to this envelope page with its own return address
src/app/(staff)/documents/esigning/[id]/_lib/envelope-status-view.test.ts — Tests the status words and tones
src/app/(staff)/documents/esigning/[id]/_lib/envelope-status-view.ts — The summary card's status: Sent and In progress both read In progress in amber
src/app/(staff)/documents/esigning/[id]/_lib/expiry-setting-text.ts — The expiry setting in words: days after sending, a date, or never
src/app/(staff)/documents/esigning/[id]/_lib/join-detail-parts.ts — Joins the parts of a detail line with a middle dot
src/app/(staff)/documents/esigning/[id]/_lib/links-text.test.ts — Tests the copied text
src/app/(staff)/documents/esigning/[id]/_lib/links-text.ts — The copied text of several signing links, one "name: link" per line
src/app/(staff)/documents/esigning/[id]/_lib/mail-problem-ids.test.ts — Tests each rule that raises or clears a mail problem
src/app/(staff)/documents/esigning/[id]/_lib/mail-problem-ids.ts — Signers whose latest signing email failed or may have failed and who have not used the link since, from the trail
src/app/(staff)/documents/esigning/[id]/_lib/recipient-detail-text.test.ts — Tests that a queued signer only waits for someone when the signing order says so
src/app/(staff)/documents/esigning/[id]/_lib/signer-status-key.ts — The status a signer's pill shows: for a link nobody was emailed, Link ready, Waiting or Not signed instead of Notified
src/app/(staff)/documents/esigning/[id]/_lib/signer-status-key.test.ts — Tests when a signer reads Notified, Link ready, Waiting or Not signed
src/app/(staff)/documents/esigning/[id]/_lib/reminder-text.ts — The reminder settings in words, or Off
src/app/(staff)/documents/esigning/[id]/_lib/schedule-day-options.test.ts — Tests the day choices
src/app/(staff)/documents/esigning/[id]/_lib/schedule-day-options.ts — The choices of a reminder day select, keeping an unlisted current value
src/app/(staff)/documents/esigning/[id]/_lib/sent-completed-text.ts — The "Sent completed documents" line: names reached, or why there are none
src/app/(staff)/documents/esigning/[id]/_lib/signer-rows.ts — The signers as table rows in signing order, with each one's note, times and actions
src/app/(staff)/documents/esigning/[id]/_lib/time-remaining-text.test.ts — Tests the time left wording
src/app/(staff)/documents/esigning/[id]/_lib/time-remaining-text.ts — Time left until expiry in short words
src/app/(staff)/documents/esigning/[id]/_lib/unavailable-link-note.ts — What a signer with no usable link says under their name
src/app/(staff)/documents/esigning/[id]/_lib/use-signer-link-copy.ts — Hook: fetches and copies one signer's link, with a toast and the link to copy by hand if refused
src/app/(staff)/documents/esigning/[id]/_lib/expiry-preview-text.ts — What the chosen expiry would be, under the choices of the schedule dialog
src/app/(staff)/documents/esigning/[id]/_lib/expiry-preview-text.test.ts — Tests the date shown for a day count against what is stored, and 23:59 only for a picked date
src/app/(staff)/documents/esigning/[id]/_lib/reminder-text.test.ts — Tests the reminder settings in words
src/app/(staff)/documents/esigning/[id]/_components/EmailFailedNotice.test.tsx — Test of the notice for signers nothing was emailed to
src/app/(staff)/documents/esigning/[id]/_components/CertificateIdCopy.tsx — The certificate ID with a Copy button; shows the ID selected when the browser refuses
src/app/(staff)/documents/esigning/[id]/_components/CopyAllLinksButton.test.tsx — Tests that the button renders with no link in the page
src/app/(staff)/documents/esigning/[id]/_components/CopyAllLinksButton.tsx — Copy all links: every waiting signer's link with their name, for links shared by hand; a selectable box when the clipboard is refused
src/app/(staff)/documents/esigning/[id]/_components/DistributionCard.test.tsx — Tests the distribution rows, the sender's row and the states with no record
src/app/(staff)/documents/esigning/[id]/_components/DistributionCard.tsx — Completed documents & distribution: who was sent them, and anyone whose mail failed, may not have arrived or never left, and why there was no sender to mail, from the recorded events
src/app/(staff)/documents/esigning/[id]/_components/DownloadAll.test.tsx — Tests that the reason shows and goes on the next try
src/app/(staff)/documents/esigning/[id]/_components/DownloadAll.tsx — The "Download all" button, with why the last try gave no zip until it is tried again
src/app/(staff)/documents/esigning/[id]/_components/DocumentsCard.test.tsx — Tests the three file states, the rows of a sent and a completed envelope and that no document shows twice
src/app/(staff)/documents/esigning/[id]/_components/DocumentsCard.tsx — The documents of the envelope: their tabs and pages, how the finished files stand, Try again and Download all
src/app/(staff)/documents/esigning/[id]/_components/ScheduleCard.test.tsx — Tests the card for emailed, shared and email-off envelopes
src/app/(staff)/documents/esigning/[id]/_components/ScheduleCard.tsx — Schedule & reminders: expiry, time left, last and next reminder, frequency; Change for staff who may update
src/app/(staff)/documents/esigning/[id]/_components/ScheduleDialog.test.tsx — Tests the offered choices, the expiry note, an unchanged save and no reminder settings for shared links
src/app/(staff)/documents/esigning/[id]/_components/ScheduleDialog.tsx — Changes the expiry and reminder settings of a live envelope
src/app/(staff)/documents/esigning/[id]/_components/SignerActions.test.tsx — Tests which actions each kind of signer row shows and which sit in the menu
src/app/(staff)/documents/esigning/[id]/_components/SignerActions.tsx — One signer row's actions: Send again or Copy link, a menu with the rest, and Unlock alone for a locked signed signer
src/app/(staff)/documents/esigning/[id]/_components/SummaryCard.test.tsx — Tests the count, the bar and that Sent reads In progress in amber
src/app/(staff)/documents/esigning/[id]/_components/SummaryCard.tsx — The top of an envelope page: company with status, signed count beside its bar, and the certificate ID
src/app/(staff)/documents/esigning/[id]/_components/SignerActions.confirm.test.tsx — Tests that Send again asks first, naming the person and address, and sends only on confirm
src/app/(staff)/documents/esigning/[id]/_components/SignerActions.outcome.test.tsx — Tests that a row action's result is a toast, not text in the table cell
src/app/(staff)/documents/esigning/[id]/_components/ManualLinkDialog.tsx — The signing link to copy by hand when the browser refuses to copy it
src/app/(staff)/documents/esigning/[id]/_components/ManualLinkDialog.test.tsx — Tests that a refused copy opens the dialog with the link, and that it closes
src/app/(staff)/documents/esigning/[id]/_components/use-sign-now.ts — Starts a hand-off and opens the signing page in a new tab (opened in the click, sent to the address after; this tab if blocked), once per press
src/app/(staff)/documents/esigning/[id]/_components/use-sign-now.test.ts — Tests that hook
src/app/(staff)/documents/esigning/[id]/_components/use-refresh-on-return.ts — Refreshes the page each time the browser tab comes back to the front while active
src/app/(staff)/documents/esigning/[id]/_components/use-refresh-on-return.test.ts — Tests that hook
src/app/(staff)/documents/esigning/[id]/_components/use-sign-now-opens.ts — How many signing tabs were opened from an envelope's page, shared by the dialog and the standing card (cleared when the standing card goes)
src/app/(staff)/documents/esigning/[id]/_components/use-sign-now-opens.test.ts — Tests that count
src/app/(staff)/documents/esigning/[id]/_components/SignNowButtons.test.tsx — Tests the opened-in-a-new-tab note and the open callbacks
src/app/(staff)/documents/esigning/[id]/actions/mail-off-actions.test.ts — Tests that the envelope actions never say sent where email is not set up
src/app/(staff)/documents/esigning/[id]/actions/invitation-wording-actions.test.ts — Tests the reminder dialog and toasts when the mail is in fact the invitation
src/app/(staff)/documents/esigning/[id]/actions/get-all-recipient-links-action.ts — Server action returning every waiting signer's link for Copy all links
src/app/(staff)/documents/esigning/[id]/actions/set-envelope-schedule-action.test.ts — Tests the form field mapping and the messages
src/app/(staff)/documents/esigning/[id]/actions/set-envelope-schedule-action.ts — Server action for Change the schedule
src/app/(staff)/documents/esigning/[id]/actions/start-sign-now-action.ts — Server action: the hand-off address for the signed-in signer
src/app/(staff)/documents/esigning/[id]/download-all/route.ts — One zip of a completed envelope's finished files; needs e-signing read
src/app/(staff)/documents/esigning/[id]/download-all/route.test.ts — Tests the zip download and that each failure returns to the envelope page with its reason
src/app/(staff)/documents/esigning/[id]/sign-now-page.test.tsx — Tests the envelope page notice and after-send prompt wiring
src/app/(staff)/documents/forms/_components/FormCardMenu.test.tsx — Test: FormCardMenu
src/app/(staff)/documents/forms/_components/FormCardMenu.tsx — The menu on a form card: responses, edit, duplicate, copy link, archive or unarchive, delete
src/app/(staff)/documents/forms/_components/FormSortMenu.test.tsx — Test: FormSortMenu
src/app/(staff)/documents/forms/_components/FormSortMenu.tsx — The sort control above the forms list
src/app/(staff)/documents/forms/_components/NewFormForm.tsx — The name form inside the dialog; calls `createFormAction`, then opens the builder.
src/app/(staff)/documents/forms/_components/ResponseAnswerValue.test.tsx — Tests: ResponseAnswerValue
src/app/(staff)/documents/forms/_components/ResponseAnswerValue.tsx — One stored answer as staff see it; a company name check also shows its outcome, matching records and data date
src/app/(staff)/documents/forms/actions/create-form-action.test.ts — Tests for trimmed-name success and blank-name rejection.
src/app/fonts/OFL-mrs-saint-delafield.txt — SIL OFL 1.1 licence for the signature font.
src/app/(public)/s/[token]/_lib/render-ticket.test.ts — Tests for the render tickets with a slow font
src/app/(public)/s/[token]/_lib/render-ticket.ts — Render tickets that let a typed signature render give way after Clear or a mode switch
src/app/(public)/s/[token]/_lib/refreshed-access-headers.test.ts — Tests the cookie refresh
src/app/(public)/s/[token]/_lib/refreshed-access-headers.ts — Builds the refreshed access cookie header (only the hand-off cookie for a hand-off session)
src/app/(public)/s/[token]/_lib/saved-answers-key.ts — SessionStorage key for kept answers
src/app/(public)/s/[token]/auto-sign/route.ts — POST: applies the saved signature for a hand-off session, naming any box that is refused
src/app/(public)/s/[token]/enter/route.ts — GET: accepts a sign-now hand-off once and sets its cookie
src/app/(public)/s/[token]/keepalive/route.ts — Extends the code session while the signer is reading
src/app/(public)/f/[publicId]/_components/PublicFormFieldRow.test.tsx — Render test for the marked field and message.
src/app/(public)/f/[publicId]/_components/PublicFormView.test.tsx — Test: the staff rule note, the rule wrappers, the control names, the grid cells, page posts, review, logo
src/app/(public)/f/[publicId]/_components/public-file-helper-text.ts — The plain line saying which files are taken and how big
src/app/(public)/f/[publicId]/_components/public-field-aria.test.ts — Tests it.
src/app/(staff)/_shared/field-error-messages.test.ts — Tests that file and `actionFailureText`.
src/app/(staff)/_shared/form-summary-text.ts — Form-level error line: "N fields need attention" for 2+ wrong fields; the generic line is dropped when field messages show
src/app/(staff)/_shared/FormError.test.tsx — FormError tests
src/app/(staff)/_shared/failed-field-keys.ts — Every field key of a failed result
src/app/(staff)/_shared/form-state-like.ts — Loose form-result type for the summary helpers
src/app/(staff)/_shared/form-summary-lines.ts — Summary plus unshown field messages, each once; never the "All fixed" line
src/app/(staff)/_shared/form-summary-text.test.ts — Tests for the summary lines, text and failed keys
src/app/(staff)/companies/_lib/company-form-shown-keys.ts — Field keys the company form shows inline
src/app/(staff)/companies/_lib/all-field-errors.ts — Joins all distinct messages for the given fields
src/app/(staff)/companies/_lib/read-fye-change.ts — Reads the year-end choice from the form
src/app/(staff)/companies/_lib/fye-value-label.test.ts — Test for that label helper
src/app/(staff)/companies/_lib/fye-value-label.ts — Label for an unlisted month-day year-end value
src/app/(staff)/companies/_lib/company-subtitle-count.test.ts — Test for it
src/app/(staff)/companies/_lib/company-subtitle-count.ts — Subtitle count (match count while searching)
src/app/(staff)/companies/_lib/group-companies-by-relationship.test.ts — Unit tests for the grouping and for relationshipLabel
src/app/(staff)/companies/_lib/group-companies-by-relationship.ts — Groups a person's companies under each relationship label
src/app/(staff)/companies/_lib/relationship-label.ts — Plain English capitalised relationship label
src/app/(staff)/companies/_lib/sort-by-client-count.test.ts — Unit test for the sort
src/app/(staff)/companies/_lib/sort-by-client-count.ts — Sorts by client count descending, then by text
src/app/(staff)/documents/esigning/_lib/file-response.test.ts — Test for non-Latin-1 names in `fileResponse`.
src/app/(staff)/documents/intake/_lib/intake-target-label.test.ts — tests the inbox labels for the agent billing, delete, member, setting, backup and onboarding items
src/app/(staff)/_shared/RevealReasonForm.tsx — Inline "Why do you need the full ID number?" step: required reason, three quick picks, Reveal and Cancel
src/app/(staff)/_shared/RevealReasonForm.test.tsx — Tests for RevealReasonForm
src/app/(staff)/_shared/use-reveal-flow.ts — Hook for an ID number reveal: reason step, fetch, 30-second auto-hide, focus return
src/app/(staff)/_shared/create-auto-hide.ts — Countdown that ends a reveal after 30 seconds, on a hidden tab or on demand
src/app/(staff)/_shared/create-auto-hide.test.ts — Tests for createAutoHide (fake timers)
src/app/(staff)/_shared/should-apply-reveal.ts — Decides whether a slow reveal reply is still wanted
src/app/(staff)/_shared/should-apply-reveal.test.ts — Tests for should-apply-reveal
src/app/(staff)/_shared/should-restore-focus.ts — Decides whether focus goes back to the Reveal button
src/app/(staff)/_shared/should-restore-focus.test.ts — Tests for should-restore-focus
src/app/(staff)/_shared/hides-in-text.ts — "Hides in 30 seconds" countdown text
src/app/(staff)/_shared/hides-in-text.test.ts — Tests for hides-in-text
src/app/(staff)/_shared/reveal-announcement.ts — Screen reader text for ID numbers shown or hidden
src/app/(staff)/_shared/reveal-announcement.test.ts — Tests for reveal-announcement
src/app/(staff)/_shared/use-kept-form.ts — The one shared way a staff form submits: keeps everything typed after an error, no browser pop-ups, focus on the first field with a message, each message goes (and the count follows) as the field is corrected
src/app/(staff)/_shared/use-result-until.ts — The result of a press until what it was about changes, so that no message outlives what it says
src/app/(staff)/_shared/submitter-has-own-action.ts — True when the button that sent a form has its own formAction (so the shared form handler leaves it alone)
src/app/(staff)/_shared/submitter-has-own-action.test.ts — Tests for submitterHasOwnAction
src/app/(staff)/_shared/FormSummary.tsx — The summary at the top of a form after a failed save; shows "All fixed" in green once every wrong field is corrected
src/app/(staff)/_shared/form-summary-top.ts — The lines for the top summary, including "1 field needs attention" for a single wrong field
src/app/(staff)/_shared/form-summary-top.test.ts — Tests for the top summary lines
src/app/(staff)/_shared/focus-first-invalid.ts — Moves focus to the first control with an error message
src/app/(staff)/_shared/focus-first-invalid.test.ts — Tests for the focus helper
src/app/(staff)/_shared/mark-bad-input.ts — Sends text typed in a number box as "not a number" instead of blank
src/app/(staff)/_shared/mark-bad-input.test.ts — Tests for the number-box helper
src/app/(staff)/_shared/forms-use-kept-form.test.ts — Guards that the long forms submit through useKeptForm
src/app/(staff)/companies/_lib/read-fye-input.ts — Reads the financial year end from the company form; a form that sends none keeps the saved one
src/app/(staff)/companies/_lib/read-fye-input.test.ts — Tests for reading the year end
src/app/(staff)/_shared/merge-field-errors.ts — Adds one set of field messages to another, each message once
src/app/(staff)/_shared/merge-field-errors.test.ts — Tests for merging field messages
src/app/(staff)/_shared/strip-error-prefix.ts — Names a service's field messages as the form names its inputs
src/app/(staff)/_shared/strip-error-prefix.test.ts — Tests for stripping the wrapper from field keys
src/app/(staff)/pipelines/_lib/read-stage-form.ts — Reads and checks the stage form step by step, keeping every wrong field
src/app/(staff)/contacts/actions/base-contact-errors.ts — The contact's own field messages, checked apart from its email and phone
src/app/(staff)/companies/[id]/actions/agreement-field-errors.ts — Names the new agreement's field messages as the form names its inputs
src/app/(staff)/companies/[id]/actions/is-row-start.ts — Whether a field-error key is a service row's start date
src/app/(staff)/companies/[id]/actions/agreement-field-errors.test.ts — Tests for the agreement field messages
src/app/(staff)/_shared/claim-submit.ts — Lets only one save be on its way at a time
src/app/(staff)/_shared/claim-submit.test.ts — Tests for the double-submit guard
src/app/(staff)/_shared/is-fresh-save.test.ts — Tests for isFreshSave
src/app/(staff)/_shared/is-fresh-save.ts — Whether a form result is a successful save made on this page, not the result the form started with
src/app/(staff)/_shared/saved-feedback.test.ts — Guards that saves show a toast, redirecting saves leave a flash message, dialogs have real labels and edit pages warn before leaving
src/app/(staff)/_shared/use-kept-form.test.tsx — Checks a form posts, skips browser checks and starts disabled before the page is ready
src/app/(staff)/_shared/use-reveal-new-row.ts — After a save that added a row, scrolls the new row (found by the id the action returns) into view
src/app/(staff)/_shared/use-saved-toast.dialog.test.ts — a failed save still asks before closing; a save that worked does not
src/app/(staff)/_shared/use-saved-toast.ts — The one "it worked" toast for a form result (useKeptForm takes the same text as its third argument)
src/app/(staff)/_shared/use-top-after-redirect.ts — Opens the page a form's action leads to at its top
src/app/(staff)/_shared/ContactValueLink.test.tsx — Tests for ContactValueLink
src/app/(staff)/_shared/ContactValueLink.tsx — an email or phone as a mailto or tel link, phone in the one house format
src/app/(staff)/_shared/CountrySelect.test.tsx — Tests for CountrySelect
src/app/(staff)/_shared/CountrySelect.tsx — Drop-down of countries for nationality or country of incorporation; an old free-text value stays as an option with a note
src/app/(staff)/_shared/RoleSelectField.tsx — Role field for linking a contact to a company: usual roles, or Other with a box
src/app/(staff)/_shared/FieldMessages.test.tsx — Tests that field messages carry the key they came from, so typing in the field can clear them.
src/app/(staff)/_shared/field-error-key.ts — Writes the key (or keys) a server message came from, for the mark that lets typing in the field clear it.
src/app/(staff)/pipelines/_lib/read-stage-form.test.ts — Tests for reading and checking the stage form
src/app/(staff)/pipelines/_lib/stage-count-text.test.ts — Tests for stage-count-text
src/app/(staff)/pipelines/_lib/stage-count-text.ts — "1 stage" or "3 stages"
src/app/(staff)/pipelines/_lib/stage-detail-parts.test.ts — Tests for stage-detail-parts
src/app/(staff)/pipelines/_lib/stage-detail-parts.ts — The small print under a stage name in the draft: required or not, time limit, branch, description and checklist
src/app/(staff)/contacts/actions/base-contact-errors.test.ts — Tests for the contact's own field messages
src/app/(staff)/contacts/actions/possible-match-failure.ts — The form result that says an existing contact looks like the one being added
src/app/(staff)/contacts/actions/read-possible-matches.ts — Reads the possible matches out of a form result, if it has any
src/app/(staff)/contacts/actions/is-confirmed-match.ts — Says whether Create anyway still matches the name, email and phone that were warned about
src/app/(staff)/contacts/actions/is-confirmed-match.test.ts — Test for Create anyway only counting for the warned name, email and phone
src/app/(staff)/contacts/actions/purpose-change.ts — The Finance/HR purposes the Edit contact form toggled (added and removed) and every box ticked, or none when the saved ticks were not sent
src/app/(staff)/contacts/actions/purpose-change.test.ts — Checks which Finance/HR ticks an Edit contact save adds and removes
src/app/(staff)/contacts/actions/update-contact-detail-action.ts — saves an edited contact detail
src/app/(staff)/contacts/_lib/contact-purposes.ts — The purposes the Finance and HR boxes on the contact form stand for.

## template files restore
src/app/(staff)/setup/backup/import/actions/restore-template-files-action.ts — Restore template files server action.
src/app/(staff)/setup/backup/import/_components/RestoreTemplateFilesForm.tsx — Password form to restore missing template files.
src/app/(staff)/setup/backup/import/_components/ImportRecordCard.test.tsx — Test: the pill and the report wording when the file has been removed
src/app/(staff)/money/billing/_lib/billing-sort-keys.ts — The billing columns that sort the list, and the page size
src/app/(staff)/money/billing/_lib/billing-sort-value.ts — What a billing row sorts on under a column key (words shown, day keys, cents)
src/app/(staff)/money/billing/_lib/billing-totals-text.test.ts — Tests the billing amount totals
src/app/(staff)/money/billing/_lib/billing-totals-text.ts — Total of billing amounts as money text, one figure per currency, leaving out waived and cancelled rows
src/app/(staff)/money/billing/_lib/billing-totals-label.ts — The label of the billing foot row (Total, on this page, of the first N lines; says when waived and cancelled lines are left out)
src/app/(staff)/money/billing/_lib/billing-empty-copy.ts — The words for a billing tab with no lines (per tab; the fee-line hint only when there is no billing at all, with no pointer to other tabs)
src/app/(staff)/money/billing/_lib/billing-empty-copy.test.ts — Test: an empty tab is not described as having no billing at all; the no-billing hint does not send people to another tab
src/app/(staff)/money/billing/_lib/billing-totals-note.test.ts — Tests the billing totals note and foot-row label
src/app/(staff)/money/billing/_lib/billing-totals-note.ts — The line under a billing table about the total of all lines, saying when the list is capped
src/app/(staff)/money/billing/_lib/billing-view-key.test.ts — Tests the billing view key
src/app/(staff)/money/billing/_lib/billing-view-key.ts — Identifies one billing view (filters, sort, page) so the row selection resets with it
src/app/(staff)/money/billing/_lib/billing-bulk-rows.test.ts — Test: Mark as billed keeps ticked rows that are on the page and open
src/app/(staff)/money/billing/_lib/billing-bulk-rows.ts — The ticked rows that are on the page and still open
src/app/(staff)/money/billing/_lib/can-reopen.test.ts — Test: only billed and waived lines can be reopened
src/app/(staff)/money/billing/_lib/can-reopen.ts — Whether a billing line of this status can be reopened

## generate wizard: answers about each person
src/app/(staff)/documents/generate/_lib/set-person-answer.ts — The answers with one person's answer to one question set (a blank answer removes it), leaving the rest as they were.
src/app/(staff)/documents/generate/actions/search-party-contacts-action.ts — Server action: search contacts for a people list
src/app/(staff)/documents/generate/actions/remake-batch-draft-action.ts — Starts a draft of a batch anew, in the place of one that was deleted or lost its file
src/app/(staff)/documents/generate/_lib/person-answers-state.test.ts — Tests for setting, checking and resuming answers about each person in the wizard.
src/app/(staff)/documents/generate/_lib/needs-person-row.ts — Whether a picked person needs a row under the list, or their tick says it all
src/app/(staff)/documents/generate/_lib/needs-person-row.test.ts — Tests for the above
src/app/(staff)/documents/generate/_lib/person-fields-asked.ts — What one picked person is asked
src/app/(staff)/documents/generate/_lib/master-value-problems.test.ts — Checks time keys are recognised and a typed value that is not a time is flagged
src/app/(staff)/documents/generate/_lib/master-value-problems.ts — What is wrong with the shared values typed so far, by key
src/app/(staff)/documents/generate/_lib/company-limit.test.ts — Tests for companyLimit
src/app/(staff)/documents/generate/_lib/company-limit.ts — How many companies one batch may hold for the chosen templates
src/app/(staff)/documents/generate/_lib/filter-companies.test.ts — Tests for filterCompanies
src/app/(staff)/documents/generate/_lib/filter-companies.ts — The companies a search (name or UEN) shows
src/app/(staff)/documents/generate/_lib/toggle-pick.test.ts — Tests for togglePick
src/app/(staff)/documents/generate/_lib/toggle-pick.ts — Adds or removes one pick; a single picker replaces its pick
src/app/(staff)/documents/generate/_lib/company-limit-problem.test.ts — Tests for company-limit-problem
src/app/(staff)/documents/generate/_lib/company-limit-problem.ts — Why the chosen companies are too many for one batch with these templates, or null
src/app/(staff)/documents/generate/_lib/filter-parties.test.ts — Tests for filter-parties
src/app/(staff)/documents/generate/_lib/filter-parties.ts — The people matching the search in a list, and what to say when it is empty
src/app/(staff)/documents/generate/_lib/master-payload.test.ts — Tests for master-payload
src/app/(staff)/documents/generate/_lib/master-payload.ts — The shared values as sent: those asked for, an unanswered one blank
src/app/(staff)/documents/generate/_lib/rule-before-and-after-save.invariants.test.ts — Property test: a section rule decides the same before and after its template is saved, and an unanswered question leaves the default
src/app/(staff)/documents/generate/_lib/new-send-key.ts — A name for one batch that nobody can guess
src/app/(staff)/documents/generate/_lib/same-shown.test.ts — Tests: sameShown
src/app/(staff)/documents/generate/_lib/same-shown.ts — Whether two readings of a document show the same: its words, values, sections and people
src/app/(staff)/documents/generate/_lib/answers-apart.ts — Gives each document of an old saved draft the answers it had, so nothing is shared between documents any more
src/app/(staff)/documents/generate/_lib/document-answers.ts — The answers one document is made from: its own, else the company record's defaults
src/app/(staff)/documents/generate/_lib/document-stops.ts — What the server says keeps a document from being made that no box is for
src/app/(staff)/documents/generate/_lib/document-to-do.ts — How much one document still needs; 0 is complete, null is not known
src/app/(staff)/documents/generate/_lib/document-to-do.test.ts — Tests that a document is complete only when nobody has to be chosen and every resolution says something
src/app/(staff)/documents/generate/_lib/draft-clash-result.ts — Reads from a refused save or start that the draft moved on or is gone, and where its documents are
src/app/(staff)/documents/generate/_lib/draft-copy-key.ts — The key a browser tab keeps an unsaved batch under, by person and draft
src/app/(staff)/documents/generate/_lib/keep-draft-copy.ts — Keeps in the browser tab what could not be saved
src/app/(staff)/documents/generate/_lib/read-draft-copy.ts — Reads what the browser tab kept because it could not be saved
src/app/(staff)/documents/generate/_lib/draft-left-out.ts — The sentence that names the templates and companies a saved draft can no longer open with
src/app/(staff)/documents/generate/_lib/draft-keeps.ts — Whether an opened draft keeps a template: also one whose Word file could not be read just now
src/app/(staff)/documents/generate/_lib/draft-left-out.test.ts — Tests that a draft says what it leaves out
src/app/(staff)/documents/generate/_lib/made-nothing-href.ts — Where a draft that is gone and made nothing leads
src/app/(staff)/documents/generate/_lib/use-save-again.ts — Tries a failed save again by itself, later each time and when the network is back
src/app/(staff)/documents/generate/_lib/was-reloaded.ts — Whether the page was read by a reload
src/app/(staff)/documents/generate/_lib/keep-change.ts — Writes what somebody changed in one document into the answers of that document alone
src/app/(staff)/documents/generate/_lib/keep-change.invariants.test.ts — Property tests: a change in one document reaches no other, and the document is made from it
src/app/(staff)/documents/generate/_lib/added-order.ts — The order of a document that gets a numbered section: it takes the place of the blank resolution nobody wrote in
src/app/(staff)/documents/generate/_lib/added-order.invariants.test.ts — Property tests: where added and given resolutions go, and that none loses a word
src/app/(staff)/documents/generate/_lib/document-open.invariants.test.ts — Tests: whatever is switched, answered or typed, every place on the page says the same is open
src/app/(staff)/documents/generate/_lib/document-open.ts — What is still open in one document of the batch, for the tabs, pills, company list, Next blank, the bar beside Generate and the seals (over openPoints)
src/app/(staff)/documents/generate/_lib/put-in-resolutions.ts — Resolutions given for a template without a place for them, as sections of that document
src/app/(staff)/documents/generate/_lib/drop-section-ticks.ts — The answers without the switches of sections a template no longer has
src/app/(staff)/documents/generate/_lib/keep-as-own.ts — A library section that cannot be put in any more, as this document's own section with the same words, or null when it is more than words
src/app/(staff)/documents/generate/_lib/leave-out-section.ts — The answers of one document without a section that cannot be printed
src/app/(staff)/documents/generate/_lib/made-row.ts — A made document as a row of a batch's result, to make its envelope the same way
src/app/(staff)/documents/generate/_lib/missing-sections.ts — The added sections of a document that cannot be put in now
src/app/(staff)/documents/generate/_lib/order-with-missing.ts — A new order of the sections, with those that cannot be put in now still in their place
src/app/(staff)/documents/generate/_lib/put-added.ts — The batch with new sections in one document, in the order given
src/app/(staff)/documents/generate/_lib/take-reading.ts — What the page has after a company's documents were read again: what was typed since is kept first, then laid over the new text
src/app/(staff)/documents/generate/_lib/use-draft-address.ts — Puts the saved draft of a batch and the document on the screen in the page's address, and leads away when a draft of the address is gone
src/app/(staff)/documents/generate/_lib/why-not-added.ts — Why a document read again does not have the sections just added to it, in words
src/app/(staff)/documents/generate/_lib/with-aside.ts — A document with its sections that cannot be put in now in their place, as it is kept
src/app/(staff)/documents/generate/_lib/wizard-instance.ts — Whether the page shows the batch it has or begins another
src/app/(staff)/documents/generate/_lib/wizard-instance.test.ts — Tests when Generate documents begins a new batch

## src/app/(staff)/setup/about
src/app/(staff)/setup/about/page.tsx — Setup › About page: the running version and the update check

## src/app/(staff)/setup/about/_components
src/app/(staff)/setup/about/_components/AboutPanel.tsx — version, commit, build time, update status, Check now and how to update
src/app/(staff)/setup/about/_components/AboutPanel.test.tsx — Tests for the About page in each update state
src/app/(staff)/setup/about/_components/CheckNowButton.tsx — Check now button (client), with a toast
src/app/(staff)/setup/about/_components/HowToUpdate.tsx — collapsed update commands, as in docs/DEPLOY.md
src/app/(staff)/setup/about/_components/UpdateStatusLine.tsx — the coloured status line with the What's new link

## src/app/(staff)/setup/about/_lib
src/app/(staff)/setup/about/_lib/check-toast-text.test.ts — Tests for the Check now toast text
src/app/(staff)/setup/about/_lib/check-toast-text.ts — what the Check now toast says

## src/app/(staff)/setup/about/actions
src/app/(staff)/setup/about/actions/check-updates-action.test.ts — Tests: the Check now action refuses without the permission
src/app/(staff)/setup/about/actions/check-updates-action.ts — Check now server action
src/app/(staff)/_shared/form-summary-lines.bugs.test.ts — Property tests that form summary lines never repeat or lose a message (fixed bugs)
src/app/(staff)/_shared/SystemNoticeStrip.test.tsx — Test: notice structure and the styles that stop its text being squeezed
src/app/(auth)/login/LoginForm.regressions.test.tsx — Test that sign-in keeps an email typed before the page finished loading
src/app/(auth)/login/page.test.tsx — Test: email-off wording on sign-in

## SharePoint (Phase 9.3)
src/app/(staff)/companies/[id]/_components/documents/SharePointFolderCard.test.tsx — link a folder, the reason it is off, linked folder with checked time, no link for a non-https address, the whole sentence when none is linked, and the file counts (Treasury, Corporate secretarial, Generated, Signed documents) shown only with a folder
src/app/(staff)/documents/esigning/_components/SharePointFilingCard.test.tsx — statuses in words, buttons only on stuck rows for an editor, "and N more"
src/app/(staff)/companies/[id]/_components/documents/FolderChooser.tsx — inside the dialog: search client folders by name, the folders that look like the company, and the clients folder to browse with a new-folder box
src/app/(staff)/companies/[id]/_components/documents/FolderManageButtons.tsx — linked folder: Check again, Change folder, Unlink (confirmed; the folder in SharePoint is left alone)
src/app/(staff)/companies/[id]/_components/documents/LinkFolderButton.test.tsx — Tests that a linked folder closes the dialog and tells the caller
src/app/(staff)/companies/[id]/_components/documents/LinkFolderButton.tsx — "Link a folder" button that opens the folder chooser in a dialog, and tells the caller once a folder is linked
src/app/(staff)/companies/[id]/_components/documents/sharepoint-folder-view.ts — type: the linked folder as the card shows it (name, https link, checked time)
src/app/(staff)/companies/[id]/_components/documents/to-folder-view.ts — toFolderView(): the stored folder row as the card and header show it
src/app/(staff)/companies/[id]/actions/create-sharepoint-folder-action.ts — server action: makes <clients folder> › company in SharePoint and links it
src/app/(staff)/companies/[id]/actions/find-sharepoint-folders-action.ts — server action: folders in the clients folder that look like the company
src/app/(staff)/companies/[id]/actions/link-sharepoint-folder-action.ts — server action: links the company to a picked folder
src/app/(staff)/companies/[id]/actions/unlink-sharepoint-folder-action.ts — server action: unlinks the company's folder
src/app/(staff)/companies/[id]/actions/verify-sharepoint-folder-action.ts — server action: checks the linked folder is still there
src/app/(staff)/documents/esigning/_components/FilingRowButtons.tsx — Retry and Mark as done (with a note) for one SharePoint filing
src/app/(staff)/documents/esigning/_components/SendWarningsCard.tsx — The "Check before sending" card: warnings that do not block a send
src/app/(staff)/documents/esigning/_components/SharePointFilingCard.tsx — "SharePoint filing" list on the e-signing page: signed copies and finalised generated documents waiting, failed or needing a person, and how many more are not shown
src/app/(staff)/documents/esigning/_lib/filing-status-text.ts — words and colour for a SharePoint filing status
src/app/(staff)/documents/esigning/_lib/list-notes.test.ts — Tests the notes under the list tools: search, company and Needs attention
src/app/(staff)/documents/esigning/actions/resolve-filing-action.ts — server action: closes a filing with a note
src/app/(staff)/documents/esigning/actions/retry-filing-action.ts — server action: queues a filing again
src/app/(staff)/documents/esigning/new/_components/SharePointPicker.tsx — wizard step 1 SharePoint tab: folder path, browse (no company: the folders and PDFs in Clients, with a scope note at the start folder and a count line) or search one page at a time, folder names open the folder, preview and Add; a company with no linked folder gets a notice with Link a folder
src/app/(staff)/documents/esigning/new/_components/share-point-picker-key.ts — sharePointPickerKey(): the picker's React key, the company only, so it starts again on a new company but not when the envelope is saved
src/app/(staff)/documents/esigning/new/_components/share-point-picker-key.test.ts — the key follows the company
src/app/(staff)/documents/esigning/new/_components/OutboundCard.tsx — "Who gets what" on the review step: each person closed by default, opening to what they receive, with the sender and large-file notes (neither when email is not set up)
src/app/(staff)/documents/esigning/new/_components/OutboundCard.test.tsx — Tests the "Who gets what" list with each person closed, the mail-off note, the sender and large-file lines and the failed-call error
src/app/(staff)/documents/esigning/new/_components/delivery-wording.test.tsx — Tests for the delivery, certificate, reminder and signer row wording in the wizard
src/app/(staff)/documents/esigning/new/_components/FieldBox.test.tsx — Tests corner resizing, moving, and Enter or Space on a focused field box
src/app/(staff)/documents/esigning/new/_components/FieldCanvas.test.tsx — Tests placing by tap or Enter and letting go of a field by tapping the empty page
src/app/(staff)/documents/esigning/new/_components/PageThumb.state.test.tsx — Tests a thumbnail while drawing, once drawn, and failed with a retry on press
src/app/(staff)/documents/esigning/new/_components/PageThumbs.test.tsx — Tests that keeping the current page in view scrolls only the thumbnail strip
src/app/(staff)/documents/esigning/new/_components/PdfPageCanvas.test.tsx — Tests the drawing note and the message when a page cannot be drawn
src/app/(staff)/documents/esigning/new/_components/use-field-keys.test.ts — Tests the step 3 key listener: delete, undo, redo, duplicate, arrow moves, Escape and keys left alone
src/app/(staff)/documents/esigning/new/actions/add-sharepoint-documents-action.ts — server action: copies picked SharePoint PDFs into the envelope (starts the draft with the first, using the typed title)
src/app/(staff)/documents/esigning/new/actions/list-sharepoint-folder-action.ts — server action: one page of a picker folder, or no listing when the company has no linked folder
src/app/(staff)/documents/esigning/new/actions/rename-draft-action.ts — server action: renames a draft
src/app/(staff)/documents/esigning/new/actions/load-outbound-plan-action.ts — Server action for the review step's who-gets-what list
src/app/(staff)/setup/connectors/_components/SyncCalendarButton.tsx — "Sync calendar now" button and its result line on the Microsoft 365 connector
src/app/(staff)/setup/connectors/actions/sync-firm-calendar-action.ts — Server action: runs one firm calendar sync for a connector and returns the result line
src/app/(staff)/companies/[id]/_components/documents/FolderChooser.test.tsx — Tests the folder dialog: search box, suggestions and browser hidden while searching, a failed and a successful create
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderBrowser.test.tsx — Tests the folder browser: path, rows, pager, empty and failed states
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderBrowser.tsx — the folder being browsed in SharePoint: path, folders a page at a time and the new-folder form
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderResults.test.tsx — Tests the folder search states and that each hit shows its path
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderResults.tsx — folders found by name with their paths, a pager and the loading, failed and empty states
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderRow.test.tsx — Tests Open, Link, Linked and a folder that cannot be linked
src/app/(staff)/companies/[id]/_components/documents/LibraryFolderRow.tsx — one SharePoint folder with Open and Link (or Linked)
src/app/(staff)/companies/[id]/_components/documents/NewFolderForm.test.tsx — Tests the new-folder name check and the trimmed name
src/app/(staff)/companies/[id]/_components/documents/NewFolderForm.tsx — a typed name and Create and link, refusing a name SharePoint would change
src/app/(staff)/companies/[id]/_components/documents/SuggestedFolders.test.tsx — Tests that Create is offered only when no folder of that name exists, and the Linked choice
src/app/(staff)/companies/[id]/_components/documents/SuggestedFolders.tsx — folders that look like the company (Link or Linked) and Create under the clients folder when none has its name
src/app/(staff)/companies/[id]/_components/documents/use-library-folders.ts — the folder, page and path the SharePoint dialog is browsing
src/app/(staff)/companies/[id]/_components/documents/use-library-folders.test.ts — Tests that a page change keeps the path and a search hit reads it
src/app/(staff)/companies/[id]/_components/documents/use-library-search.ts — searches client folders by name as the person types and pages the matches held
src/app/(staff)/companies/[id]/_components/documents/use-library-search.test.ts — Tests that typing waits and a page change does not search again
src/app/(staff)/companies/[id]/actions/browse-sharepoint-library-action.ts — server action: one page of the folders in one folder
src/app/(staff)/companies/[id]/actions/create-sharepoint-library-folder-action.ts — server action: makes a named folder inside the browsed one and links the company
src/app/(staff)/companies/[id]/actions/search-sharepoint-library-action.ts — server action: finds client folders by name
src/app/(staff)/documents/esigning/new/_components/PickerDocumentsTab.test.tsx — Tests the document list's empty, search, pager, preview and failed states
src/app/(staff)/documents/esigning/new/_components/PickerDocumentsTab.tsx — one page of vault or generated documents with search and pager; tells the panel when its list is known
src/app/(staff)/documents/esigning/new/_components/SharePointFileRow.test.tsx — Tests Add, Added and no tick box on a SharePoint file
src/app/(staff)/documents/esigning/new/_components/use-picker-documents.ts — loads the step 1 document list a page at a time, searched on the server
src/app/(staff)/documents/esigning/new/_components/use-picker-documents.test.ts — Tests that a new or cleared search starts at page 1
src/app/(staff)/documents/esigning/new/_data/load-picker-documents-page.ts — one page of vault or generated documents for the step 1 picker
src/app/(staff)/documents/esigning/new/_data/load-prefill-documents.test.ts — Tests that only the document named in the link is read
src/app/(staff)/documents/esigning/new/_data/load-prefill-documents.ts — the document named by ?doc= or ?generated=, read by ID
src/app/(staff)/documents/esigning/new/_data/to-generated-picker-documents.test.ts — Tests company links and blocked drafts in generated picker rows
src/app/(staff)/documents/esigning/new/_data/to-generated-picker-documents.ts — generated documents as picker rows
src/app/(staff)/documents/esigning/new/_data/to-vault-picker-document.test.ts — Tests the vault picker row's details
src/app/(staff)/documents/esigning/new/_data/to-vault-picker-document.ts — a vault document as a picker row
src/app/(staff)/documents/esigning/new/_lib/page-for-key.test.ts — Tests that a new search starts at page 1
src/app/(staff)/documents/esigning/new/_lib/page-for-key.ts — the page to show for a search key
src/app/(staff)/documents/esigning/new/_lib/filing-destination.ts — Where the signed copies of a new envelope will be filed: company, folder crumbs and the year, for the filing box
src/app/(staff)/documents/esigning/new/_lib/filing-destination.test.ts — Tests the filing destination for linked, unlinked and no company
src/app/(staff)/documents/esigning/new/actions/list-picker-documents-action.ts — server action: one page of the step 1 document list
src/app/(staff)/documents/esigning/new/_components/SharePointFolderRow.tsx — a SharePoint folder row: the name is an underlined button (not a Tab stop), and Open does the same
src/app/(staff)/documents/esigning/new/_components/SharePointFolderRow.test.tsx — Tests the folder row's name button, Open and the busy state
src/app/(staff)/documents/esigning/new/_components/SharePointScopeNote.tsx — the note above the SharePoint list when no company is chosen: it shows the folders and PDFs in Clients, with the count
src/app/(staff)/documents/esigning/new/_components/SharePointScopeNote.test.tsx — Tests the scope note's folder name and count wording
src/app/(staff)/documents/esigning/new/_components/use-held-panel-height.ts — keeps the Add documents tab panel as tall as the tab it replaces until the new tab has its list
src/app/(staff)/documents/esigning/new/_components/use-held-panel-height.test.ts — Tests the held panel height: first render, a tab change, settle and a width change
src/app/(staff)/documents/esigning/new/_components/PickerDocumentsTab.settle.test.tsx — Tests that the vault and generated tab says when its list is loaded or failed
src/app/(staff)/documents/esigning/new/_lib/folder-count-line.ts — the count under a SharePoint folder in plain words (folders and PDFs, or the total)
src/app/(staff)/documents/esigning/new/_lib/folder-count-line.test.ts — Tests the folder count wording
src/app/(public)/f/[publicId]/_components/PublicChoiceChildren.test.tsx — Test: the nested choices under a ticked option on the public form: pick one (radio) or several (check boxes), each with its own Other box
src/app/(public)/f/[publicId]/_components/PublicChoiceChildren.tsx — The nested choices under a ticked option on the public form: pick one (radio, with an always-ticked one ticked and the rest off) or several, each with its own Other box
src/app/(public)/f/[publicId]/_components/PublicChoiceDetail.test.tsx — Test: the Other box of a choice on the public form, shown while its option is ticked (CSS only, so it works with no script)
src/app/(public)/f/[publicId]/_components/PublicChoiceDetail.tsx — The Other box of a choice on the public form, with its label shown above it; shown while its option is ticked (CSS only, so it works with no script)
src/app/(public)/f/[publicId]/_components/PublicChoiceOption.test.tsx — Test: one choice on the public form: its box, tooltip, detail text, Other box and nested choices, as a list item or a button card
src/app/(public)/f/[publicId]/_components/PublicChoiceOption.tsx — One choice on the public form: its box, tooltip, detail text, Other box and nested choices, as a list item or a button card
src/app/(public)/f/[publicId]/_components/PublicCustomOptionInput.test.tsx — Test: a dropdown that also takes the person's own answer: a text box with the choices as suggestions (works with no script)
src/app/(public)/f/[publicId]/_components/PublicCustomOptionInput.tsx — A dropdown that also takes the person's own answer: a text box with the choices' wording as suggestions (works with no script)
src/app/(public)/f/[publicId]/_components/PublicFormSignatureControl.test.tsx — Test: a signature question on the public form: the typed-name box with no script; with script also a drawn, typed or uploaded picture
src/app/(public)/f/[publicId]/_components/PublicFormSignatureControl.tsx — A signature question on the public form: the typed-name box with no script; with script one box that opens the dialog for a drawn, typed or uploaded picture (a name kept on a saved draft shows in the box)
src/app/(public)/f/[publicId]/_components/PublicSearchableSelect.test.tsx — Test: a dropdown on the public form: the plain select, with a search box added by script when there are more than seven choices
src/app/(public)/f/[publicId]/_components/PublicSearchableSelect.tsx — A dropdown on the public form: the plain select, with a search box added by script when there are more than seven choices, listing at most 50 matches; the pick shows in the box and can be cleared
src/app/(public)/f/[publicId]/_components/PublicSignatureDialog.test.tsx — Test: the Create your signature dialog: draw, type or upload, the consent line and use-for-all, then Save signature
src/app/(public)/f/[publicId]/_components/PublicSignatureDialog.tsx — The Create your signature dialog: draw, type or upload, the consent line and use-for-all, then Save signature; each opening starts clean
src/app/(public)/f/[publicId]/_components/find-choice-entry.test.ts — Test: the answer entry (plain pick or pick with Other text) that belongs to one option, or undefined
src/app/(public)/f/[publicId]/_components/find-choice-entry.ts — The answer entry (plain pick or pick with Other text) that belongs to one option, or undefined
src/app/(staff)/documents/forms/[id]/builder/_components/FieldChoiceSettings.test.tsx — Test: the choice display settings of a question: list, buttons or side by side, choices on the right, minimum ticks, own answer in a dropdown
src/app/(staff)/documents/forms/[id]/builder/_components/FieldChoiceSettings.tsx — The choice display settings of a question: list, buttons or side by side, choices on the right, minimum ticks, own answer in a dropdown
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionChildren.test.tsx — Test: the nested choices of one option in the option editor: pick one or several, rows with their own flags and Other box
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionChildren.tsx — The nested choices of one option in the option editor: pick one or several, rows with their own flags and Other box
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionEditor.test.tsx — Test: the option editor: one row per choice with add, move, remove and paste-several-lines; carries the rows as JSON to the save
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionEditor.tsx — The option editor: one row per choice with add, move (buttons, drag and focus kept), remove and paste-several-lines; carries the rows and their stored values as JSON to the save
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionRow.test.tsx — Test: one row of the option editor: label, selected to start, always ticked, Other box, tooltip and detail, nested choices, move and remove
src/app/(staff)/documents/forms/[id]/builder/_components/FieldOptionRow.tsx — One row of the option editor: label, selected to start, always ticked, Other box and nested choices (not on a dropdown), tooltip and detail, move, drag by its handle and remove
src/app/(staff)/documents/forms/[id]/builder/_components/FieldSetupFields.id-note.test.tsx — Tests the ID number note has its own heading
src/app/(staff)/documents/forms/[id]/builder/_lib/move-option-row.test.ts — Test: moveOptionRow(rows, from, to): the rows with one moved; out of range gives an unchanged copy
src/app/(staff)/documents/forms/[id]/builder/_lib/move-option-row.ts — moveOptionRow(rows, from, to): the rows with one moved; out of range gives an unchanged copy
src/app/(staff)/documents/forms/[id]/builder/_lib/new-option-draft.test.ts — Test: newOptionDraft(label): a new, empty option row for the editor with its own row id
src/app/(staff)/documents/forms/[id]/builder/_lib/new-option-draft.ts — newOptionDraft(label): a new, empty option row for the editor with its own row id
src/app/(staff)/documents/forms/[id]/builder/_lib/option-draft.ts — The OptionDraft type: one choice as the option editor holds it while a person types
src/app/(staff)/documents/forms/[id]/builder/_lib/read-choice-settings.test.ts — Test: readChoiceSettings(formData): the choice display settings the question panel posted, for the types that show them
src/app/(staff)/documents/forms/[id]/builder/_lib/read-choice-settings.ts — readChoiceSettings(formData): the choice display settings the question panel posted, for the types that show them
src/app/(staff)/documents/forms/[id]/builder/_lib/read-option-rows.test.ts — Test: readOptionRows(text): the option editor's posted rows (JSON); bad JSON is a plain error
src/app/(staff)/documents/forms/[id]/builder/_lib/read-option-rows.ts — readOptionRows(text): the option editor's posted rows (JSON); bad JSON is a plain error
src/app/(staff)/documents/forms/[id]/builder/_lib/to-option-draft.ts — toOptionDraft(option, index): one stored choice as an editor row, with its nested choices
src/app/(staff)/documents/forms/[id]/builder/_lib/to-option-drafts.test.ts — Test: toOptionDrafts(options): the editor rows for a question's stored choices, each pointing at its stored index
src/app/(staff)/documents/forms/[id]/builder/_lib/to-option-drafts.ts — toOptionDrafts(options): the editor rows for a question's stored choices, each pointing at its stored index
src/app/(staff)/documents/forms/_components/PresetListForm.test.tsx — Test: the form to make an option list or replace one from a CSV file or pasted text, with the first bad rows listed and a template link
src/app/(staff)/documents/forms/_components/PresetListForm.tsx — The form to make an option list or replace one from a CSV file or pasted text, with the first bad rows listed and a template link
src/app/(staff)/documents/forms/_components/PresetListRow.test.tsx — Test: one option list in the lists dialog: name, count, what uses it, Rename, Replace with CSV and Delete (with the reason when blocked)
src/app/(staff)/documents/forms/_components/PresetListRow.tsx — One option list in the lists dialog: name, count, what uses it, Rename, Replace with CSV and Delete (with the reason when blocked)
src/app/(staff)/documents/forms/actions/create-option-preset-action.test.ts — Test: server action: make an option list from a name and a CSV file or text (file over 5 MB refused)
src/app/(staff)/documents/forms/actions/create-option-preset-action.ts — Server action: make an option list from a name and a CSV file or text (file over 5 MB refused)
src/app/(staff)/documents/forms/actions/delete-option-preset-action.test.ts — Test: server action: delete an option list nobody uses
src/app/(staff)/documents/forms/actions/delete-option-preset-action.ts — Server action: delete an option list nobody uses
src/app/(staff)/documents/forms/actions/ensure-built-in-option-lists-action.ts — Server action: add the built-in lists (countries, nationalities, currencies, SSIC) a workspace is missing, when someone opens the lists dialog
src/app/(staff)/documents/forms/actions/rename-option-preset-action.test.ts — Test: server action: rename an option list from its row
src/app/(staff)/documents/forms/actions/rename-option-preset-action.ts — Server action: rename an option list from its row
src/app/(staff)/documents/forms/actions/replace-option-preset-action.test.ts — Test: server action: replace an option list's choices from a CSV file or text
src/app/(staff)/documents/forms/actions/replace-option-preset-action.ts — Server action: replace an option list's choices from a CSV file or text

## src/app/(staff)/documents/forms/[id]/_components/settings
src/app/(staff)/documents/forms/[id]/_components/settings/ClosingSettingsCard.test.tsx — Test: ClosingSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/ClosingSettingsCard.tsx — Settings card: accepting responses and the close date and time (Singapore time); says a time that has passed before saving, and asks
src/app/(staff)/documents/forms/[id]/_components/settings/CompletionSettingsCard.test.tsx — Test: CompletionSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/CompletionSettingsCard.tsx — Settings card: thank-you page title, message and submit button wording
src/app/(staff)/documents/forms/[id]/_components/settings/DraftSettingsCard.test.tsx — Test: DraftSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/DraftSettingsCard.tsx — Settings card: save and finish later on or off, and how many days answers are kept
src/app/(staff)/documents/forms/[id]/_components/settings/FileNameSettingsCard.test.tsx — Test: FileNameSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/FileNameSettingsCard.tsx — Settings card: PDF and upload file name templates, with the variables and question keys to insert
src/app/(staff)/documents/forms/[id]/_components/settings/FormSettingsCards.test.tsx — Test: FormSettingsCards
src/app/(staff)/documents/forms/[id]/_components/settings/FormSettingsCards.tsx — The seven cards of the settings tab, in their order on the page
src/app/(staff)/documents/forms/[id]/_components/settings/LookSettingsCard.test.tsx — Test: LookSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/LookSettingsCard.tsx — Settings card: show the logo and the footer on the public form
src/app/(staff)/documents/forms/[id]/_components/settings/NotificationSettingsCard.test.tsx — Test: NotificationSettingsCard
src/app/(staff)/documents/forms/[id]/_components/settings/NotificationSettingsCard.tsx — Settings card: staff emails on or off, who gets them, and PDF attached or link only
src/app/(staff)/documents/forms/[id]/_components/settings/RespondentSettingsCard.test.tsx — Tests the "Respondent name" card
src/app/(staff)/documents/forms/[id]/_components/settings/RespondentSettingsCard.tsx — "Respondent name" tick list in form settings
src/app/(staff)/documents/forms/[id]/_components/settings/ResponseColumnsCard.test.tsx — Test: ResponseColumnsCard
src/app/(staff)/documents/forms/[id]/_components/settings/ResponseColumnsCard.tsx — Settings card: which answers show as columns in the responses list
src/app/(staff)/documents/forms/[id]/_components/settings/SettingsSaveRow.test.tsx — Test: Save is off until something changed, the error shows, saving disables it
src/app/(staff)/documents/forms/[id]/_components/settings/SettingsSaveRow.tsx — Save and Discard buttons with the error line, shared by the settings cards
src/app/(staff)/documents/forms/[id]/_components/settings/use-settings-save.test.ts — Test: useSettingsSave
src/app/(staff)/documents/forms/[id]/_components/settings/use-settings-save.ts — Saves a settings card's patch
src/app/(staff)/documents/wizard-back-focus.test.ts — Tests both wizards tell useFocusHeadingAfterBack about Back
src/app/(staff)/drawer-heads.test.ts — Tests every drawer body, not-found ones too, draws the header row and no Close of its own

## src/app/(staff)/setup/templates/[id]/history
src/app/(staff)/setup/templates/[id]/history/page.tsx — History of a template: versions, compare, restore; a Word template gets download links instead of a word compare
src/app/(staff)/setup/templates/[id]/history/_components/WordVersionFiles.tsx — download links for the Word files of the two versions compared
src/app/(staff)/setup/templates/[id]/history/actions/restore-template-version-action.ts — Server action: restore a template version, then open the template
src/app/(staff)/setup/templates/[id]/history/word-file/route.ts — GET: the Word file of one version of a Word template

## src/app/(staff)/documents/generated/[id]/history
src/app/(staff)/documents/generated/[id]/history/page.tsx — History of a generated document: versions, compare (a Word file by its words), restore while it is a draft
src/app/(staff)/documents/generated/[id]/history/page.test.tsx — Tests the version lines, when a restore is offered and why not, and a lost Word file
src/app/(staff)/documents/generated/[id]/history/actions/restore-document-version-action.ts — Server action: put an old version of a document back

## src/app/(staff)/documents/_live/_components
src/app/(staff)/documents/_live/_components/BlankStepper.test.tsx — What is left blank is told beside the blanks and counts as none
src/app/(staff)/documents/_live/_components/BlankStepper.tsx — How a document stands, in the head of its page: how many blanks are left and a way to walk through them or on to the next document by name, and what is left blank and prints nothing
src/app/(staff)/documents/_live/_components/FieldPopover.tsx — What opens when a field in the text is clicked: its value, where it came from, and the two ways to change it: everywhere it stands, or only here as the person's own words
src/app/(staff)/documents/_live/_components/PersonDateBox.tsx — A date, a number or an amount of a listed person, in the box of its kind
src/app/(staff)/documents/_live/_components/LiveAnswer.tsx — The box of one question in a live document, from its type
src/app/(staff)/documents/_live/_components/AgreementDateNote.tsx — Beside a typed effective date the agreement does not have: only in this document, with the press that puts it there too
src/app/(staff)/documents/_live/_components/LiveAnswer.test.tsx — Test: an effective date nobody answered shows what the agreement says, and one typed here that it stands in this document alone
src/app/(staff)/documents/_live/_components/LiveDesk.test.tsx — Tests: the questions beside a live document
src/app/(staff)/documents/_live/_components/ColourLegend.tsx — What the colours in the text of a document mean, at the end of the toolbar
src/app/(staff)/documents/_live/_components/LiveDesk.tsx — The screen of a live document: its page with the short toolbar at the left, its people, sections and questions at the right; on a phone one of the two
src/app/(staff)/documents/_live/_components/LiveDetails.tsx — The values Oakportal read from its records, folded away because most are right. It starts open while one of them is missing or wrong, and folded says what is wrong
src/app/(staff)/documents/_live/_components/LivePeople.tsx — The cards of people a repeated section prints for, one for each list
src/app/(staff)/documents/_live/_components/PeopleList.tsx — One list of people: a switch for each and Add person, in a card or under its section
src/app/(staff)/documents/_live/_components/PeopleRows.tsx — The people of one card, in the order they print: switch, drag, Move up and down, post, and the details of whoever was added
src/app/(staff)/documents/_live/_components/LiveQuestions.tsx — The questions the sections in the document need, each with where its answer came from and where it is used
src/app/(staff)/documents/_live/_components/SamePerson.tsx — Asks whether another name for a listed person is a corrected spelling or somebody else
src/app/(staff)/documents/_live/_components/AddPerson.tsx — Add person of a list of people: from the company's record or the contacts, for this document only
src/app/(staff)/documents/_live/_components/AddedPersonDetails.tsx — What the document prints about somebody added by hand: role, ID number and what their record does not hold
src/app/(staff)/documents/_live/_components/SectionsCard.tsx — The one list of sections of a document, with everything that can be done with one, for this document alone

## src/app/(staff)/documents/_live/_lib
src/app/(staff)/documents/_live/_lib/chosen-field.ts — The field to change when a place of the text is clicked, also inside a signature block
src/app/(staff)/documents/_live/_lib/answer-mark.ts — How a question stands: to fill in (orange), filled in (green), or without an answer that leaves no blank
src/app/(staff)/documents/_live/_lib/count-field-places.ts — How many times the text shows this field, of the same person when it is a listed person's
src/app/(staff)/documents/_live/_lib/desk-types.ts — How a page asks the server about one person or fee that is picked, and how it puts new sections in: for a made document, or for one that is not made yet
src/app/(staff)/documents/_live/_lib/focus-first.ts — Puts the keyboard in the first box of a panel without moving the page
src/app/(staff)/documents/_live/_lib/focus-wrong-answer.ts — Goes to the first box beside a document whose answer can't be used
src/app/(staff)/documents/_live/_lib/with-code-problems.ts — The page's questions with what is wrong with answers that hold a code
src/app/(staff)/documents/_live/_lib/clear-of-bars.ts — How near the edges the cursor may come while typing: never under the bars at the top and the foot
src/app/(staff)/documents/_live/_lib/keep-box-clear.ts — Moves the box somebody enters out from under the bar on top and the bar at the foot
src/app/(staff)/documents/_live/_lib/live-answer-now.test.ts — Tests which listed fee or typed amount the document's amount shows as
src/app/(staff)/documents/_live/_lib/live-answer-now.ts — The answer a person or fee question shows for the value the document has
src/app/(staff)/documents/_live/_lib/live-people-lists.test.ts — Tests the rows, order, notes and titles of the people cards
src/app/(staff)/documents/_live/_lib/live-people-lists.ts — The lists of people a live document prints, each with whoever is in it and whoever could be
src/app/(staff)/documents/_live/_lib/people-count-text.test.ts — Tests how many of the people are said to sign
src/app/(staff)/documents/_live/_lib/people-count-text.ts — The quiet line of a section with its people under it: "1 of 2 sign"
src/app/(staff)/documents/_live/_lib/people-in-sections.test.ts — A list stands under the one section that prints it, and under none of several
src/app/(staff)/documents/_live/_lib/people-in-sections.ts — The lists of people that one row of the sections prints alone, by that row
src/app/(staff)/documents/_live/_lib/live-people-names.ts — The names of everybody in a document's lists of people
src/app/(staff)/documents/_live/_lib/moved-sections-text.ts — Which sections a changed value switched: "“Nominee director” is now on, by its rule."
src/app/(staff)/documents/_live/_lib/open-questions.ts — The questions the page counts a blank for, so that boxes, page and counts always say the same
src/app/(staff)/documents/_live/_lib/record-value.ts — What the records say for a value somebody changed, to go back to: as the document was made with it, else as the page read it (record). Null when it is not known, and for a field that still has it
src/app/(staff)/documents/_live/_lib/scroll-to-place.ts — Brings a place of the page into view when it is out of sight, never at the cost of the box somebody is in
src/app/(staff)/documents/_live/_lib/set-live-values.ts — The document's values with these changed, by this person, now. person is set when they are the details of one listed person
src/app/(staff)/documents/_live/_lib/typed-details.test.ts — Tests that a masked ID number keeps its owner, and goes with the person it belonged to
src/app/(staff)/documents/_live/_lib/typed-details.ts — The other details of a typed person, keeping whose a masked ID number is while nobody touched it
src/app/(staff)/documents/_live/_lib/row-of-party.ts — The row somebody has in a list already, by key, post or typed email
src/app/(staff)/documents/_live/_lib/typed-value.ts — A value somebody typed in the document itself
src/app/(staff)/documents/_live/_lib/use-live-desk.ts — The editor of a live document, whoever made the page round it: its text, its values, and every way to change them
src/app/(staff)/documents/_live/_lib/printed-person-details.ts — The details a list prints about each person
src/app/(staff)/documents/_live/_lib/use-side-in-sight.ts — Keeps the questions beside the page in sight only while all of them fit on the screen
src/app/(staff)/documents/_live/_lib/use-desk-sections.ts — The rows of that list, which one is chosen or under the mouse, and every change made from it, each one step for Undo

## src/app/(staff)/documents/_live/actions
src/app/(staff)/documents/_live/actions/load-section-picks-action.ts — The sections of the library that can be added to a document

## src/app/(staff)/setup/templates/[id]/convert
src/app/(staff)/setup/templates/[id]/convert/_components/ConversionReport.test.tsx — Tests that the report names fields in words, and never calls untested conditions the same
src/app/(staff)/setup/templates/[id]/convert/_components/ConversionReport.tsx — What became of a Word template: first whether both print the same words, then what was left out, what changed, and what carried over
src/app/(staff)/setup/templates/[id]/convert/_components/ConvertButton.tsx — Makes the Oakportal version
src/app/(staff)/setup/templates/[id]/convert/_components/ConvertStart.tsx — On a Word template: what making an Oakportal version does, the button, and the versions already made from it
src/app/(staff)/setup/templates/[id]/convert/_components/WordsCard.tsx — Whether the Word template and the new one print the same words
src/app/(staff)/setup/templates/[id]/convert/_lib/convert-lib.test.ts — Tests for groupNotes and wordSampleProblem
src/app/(staff)/setup/templates/[id]/convert/_lib/group-notes.ts — The notes of one part of the report, one row for each different thing, with the places it was found (three, then how many more)
src/app/(staff)/setup/templates/[id]/convert/_lib/untested-text.ts — "3 conditions were not tested", or null
src/app/(staff)/setup/templates/[id]/convert/_lib/words-title.ts — Whether both templates print the same words, in one line
src/app/(staff)/setup/templates/[id]/convert/_lib/word-sample-problem.ts — Why a Word template cannot be shown filled in for the sample company, or null. undefined: the template is no longer there
src/app/(staff)/setup/templates/[id]/convert/actions/convert-word-template-action.ts — server action: make the Oakportal version and open its report
src/app/(staff)/setup/templates/[id]/convert/compare/page.tsx — The Word template and its Oakportal version beside each other, both filled in for the sample company
src/app/(staff)/setup/templates/[id]/convert/page.test.tsx — Tests of the convert page: offer, refusals, and a difference in the words shown first
src/app/(staff)/setup/templates/[id]/convert/page.tsx — For a Word template: make an Oakportal version of it
src/app/(staff)/setup/templates/[id]/convert/word-pdf/route.ts — The Word template filled with the sample company, as a PDF to look at beside its Oakportal version
src/app/(staff)/setup/templates/[id]/convert/word-pdf/route.test.ts — Test: one press makes one PDF
src/app/(staff)/documents/intake/_components/IntakeProposalLines.tsx — Read-only rows of an agent's proposal, with links to the records
src/app/(staff)/documents/intake/_components/IntakeList.test.tsx — Tests for a row: what and about whom, no count of no fields
src/app/(staff)/score/questions/_components/QuestionHistoryList.tsx — One page of the person's questions with their states
src/app/(staff)/score/questions/_components/QuestionHistoryAsked.tsx — Asks Score how the unanswered questions of the page stand, then shows the list
src/app/(staff)/score/questions/_components/QuestionHistorySlot.tsx — The list at once, then with states; starts anew for each search and page
src/app/(staff)/money/agreements/[id]/_components/ScopeProblemsCard.tsx — Card: the services whose scope of work cannot be printed, each with the reason and what to do, and those whose agreed wording is here again; leads to the recycle bin when its section is there; not there when there are none
src/app/(staff)/money/agreements/[id]/_components/ScopeProblemsCard.test.tsx — Tests for the card of scopes that cannot be printed
src/app/(staff)/money/agreements/[id]/_components/TakeCurrentScopeButton.tsx — Shows the wording Setup has now and how much later it is, and puts it on the agreement when the person says so; on one in effect it says that its own wording is lost
src/app/(staff)/money/agreements/[id]/_components/ReturnToAgreedScopeButton.tsx — Puts the agreed scope of work back on a service with one press
src/app/(staff)/money/agreements/[id]/actions/take-current-scope-action.ts — Server action: use the current wording for one service of an agreement
src/app/(staff)/money/agreements/[id]/actions/return-to-agreed-scope-action.ts — Server action: go back to the agreed wording of one service
src/app/(staff)/setup/_components/ConvertSectionButton.tsx — Convert, with its confirmation, for one section that is still a Word file (section page and service catalogue)
src/app/(staff)/setup/_components/WordChangesList.tsx — What prints otherwise than in Word after a conversion
src/app/(staff)/setup/_lib/revalidate-sections.ts — Refreshes the screens that show sections
src/app/(staff)/setup/actions/convert-word-section-action.ts — Server action: convert one Word section
src/app/(staff)/setup/actions/convert-all-word-sections-action.ts — Server action: convert every Word section, with a result for each
src/app/(staff)/setup/catalog/_lib/load-word-scopes.ts — Cached once-per-request read of the scopes of work that are still Word files, and whether the person may convert them

## src/app/(staff)/setup/templates/clear
src/app/(staff)/setup/templates/clear/page.tsx — Remove all but…, for owners
src/app/(staff)/setup/templates/clear/_components/ClearTemplates.tsx — The list of what stays, and what that means beside it
src/app/(staff)/setup/templates/clear/_components/ClearTemplates.test.tsx — Tests of locks, counts, the typed word and an automation that is on
src/app/(staff)/setup/templates/clear/_components/ClearSummary.tsx — Counts, what is touched, what stops it, and the word to type
src/app/(staff)/setup/templates/clear/_components/KeepList.tsx — Templates or sections with a box each, searched and paged
src/app/(staff)/setup/templates/clear/_components/KeepRow.tsx — One of them, with why it stays
src/app/(staff)/setup/templates/clear/actions/clear-templates-action.ts — Server action of the clearing
