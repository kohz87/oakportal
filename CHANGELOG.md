# Changelog

## Unreleased

- Company profile: Directors' fees keeps one total for each financial year, with its currency. The history names the year, not the amount.
- Generate documents: a template can ask for a person or a fee ("Field types" on the template). Each company in a batch answers from its own record: its current directors, secretaries, shareholders and contacts, or the fees on its active services. One pick also fills the person's ID number, address and nationality.
- Templates: "Insert field" adds directors' fees (for the year the document is about), share classes, business activity, GST number and auditor.
- Documents and templates, groundwork: tables for the versions of templates, standard clauses and generated documents, and for directors' fees by financial year (migration `20261223000000_document_sections`, additive). Nothing changes on screen yet. Backups carry them, and older backups still restore.
- Small fixes: Escape closes only the menu or tip on top; saving one part of a side panel keeps what was typed in another; the e-signing wizard keeps keyboard focus on Next; the service panel names deadlines in words; the ACRA CSV follows the order on screen; long histories and vault searches say when entries are left out; an ID number in a form's file names is masked also when it is split up or joined to other text.
- Form responses: searching is faster on a large workspace (migration `20261222230000_proposal_source_index`, one index).
- Company page, ACRA: Accounts due and Last annual return filed show ACRA's date, or "NIL" when ACRA has none. A company without an ACRA record shows its own dates as before. Last AGM shows only when a date is stored.
- Lists in pages: type a page number to go straight to it. A page past the end shows the last page.
- Back: every sub-page has a Back button that returns to the page you came from with its filters, page, tab and scroll position, or to the parent page when it was opened from a link.
- Client forms, company name check: a company name must be checked before going on. The result is still advice and never blocks, and neither does a check that is unavailable. "People must check the name before they go on" in the builder switches this off for a question.
- Client forms, choices: "Side by side" shows choices in one row, and choices on the right of the question use the full width.
- Form builder: closing the question panel after saving no longer asks to discard. Upload questions take a file name. File name boxes have an Insert menu. ID questions show the note people see when they return to a saved form. Spacing is reviewed throughout.
- Form settings: "Respondent name" chooses the questions that name each response, and renames responses already received.
- Form responses: link a response to a company or a contact from its Record card (migration `20261222100000_form_submission_contact`, one nullable column). Search finds the linked contact.
- Form PDF: a repeating section with no entries no longer prints its heading.
- E-signing: people who get a copy are listed under "Copies (CC)"; the signers table shows every column.
- Side panels and menus: one header with one close button; menus work with the arrow keys and close when you leave them.
- Client forms, look: the logo sits beside the form's title and subtext; questions side by side start their boxes at the same height; "More information" always opens below the question's title; a FAQ's triangle stays on the line of its title.
- Client forms, dates and signatures: with script on, every date question uses Oakportal's own date box and calendar. A signature question is one box, "Click here to draw, type or upload your signature", without the separate name box (without script the name box remains).
- Client forms, missing answers: Continue, Review and Submit mark every question that needs an answer at once, say how many there are and move to the first one.
- Client forms, company name check: a company name question has a "Check name" button that compares the name with the ACRA records Oakportal holds. The result is advice; the name is checked again on submit and staff see the outcome with the response.
- Form builder, dropdown from a list: "Dropdown from a list" fills a question's choices from a saved list, such as SSIC codes. On the public form a long list shows the first 50 matches; type to narrow it.
- Oakcloud import: questions that take their choices from a list, and notes on contacts, are no longer left out. For an earlier import, `scripts/migration/repair/restore-dropped-rows.ts` previews, then adds, what was left out (docs/migration/RUNBOOK.md).
- Client forms, roles and ID numbers: each person in a repeating section is offered the roles that apply to them, a notice that does not apply to them no longer blocks Continue, and a refused ID number in such a section says why.
- ACRA, company pages: the compliance card shows the date of the ACRA data. Each sync moves Last annual return filed and Accounts due forward, and the ACRA page says how many companies changed.
- ACRA records: many more columns to choose from, including a financial year end worked back from the accounts due date (wrong if ACRA gave an extension of time). The same columns are in the CSV. Sorting covers the whole register.
- Lists in pages: ACRA records, forms and saved drafts, generated documents, intake, Communication, contact and automation run history, services, agreements, rates, account mappings, company tabs, vault folders, templates, partials, users, backups, the recycle bin and other long lists show pages, 50 rows on most. "Select all" on Generated documents now covers the page in view. A few short lists and histories still stop at a limit without pages.
- Services: the page no longer opens on an empty first page when many companies have no active service.

## 0.3.1

- Client forms, pages: a form with page breaks shows one page at a time with Continue and Back, "Page X of Y" and a progress bar; a page whose questions are all hidden is skipped; each Continue checks only that page; answers and uploads carry from page to page on the server (also when saving for later is off, and without script), so a refresh or the browser's Back never loses them. Submit is on the last page. A form with the review step on shows every page's answers with an Edit link to each page before Submit. Questions can sit side by side (25, 33, 50, 66 or 75 percent wide, or start a new row) on screens 768px and wider and stack on phones; the form page is wider on a desktop and shows the firm's logo and footer unless the form hides them. An info block set to stop progress stops Continue and Submit while it shows, and the server refuses a submit too. In the builder, the question panel has a width picker and "Start on a new row", and the canvas shows the widths side by side. Not carried over from Oakcloud: the background image, its fade, the panel opacity and the heading colour; the form stays on Oakportal's own page background and card. The drafts Continue and Back leave behind last a week and are not listed to staff.
- Client forms, carried answers: the answers carried from page to page stay in the browser only until it is closed, open only for the personal link they were started from, and show "Start again". The form builder canvas puts widths side by side from 640px of its own width. A repeating section hidden by an earlier page's answer no longer shows. A form that opens with one visible page can be submitted without a saved draft.
- Forms: a short-text question now shows the right box for email, phone (with its own country code), number, date, and time with a time zone, and starts with its default value or today. Length, text, number, date, email, phone and time-zone rules are checked in the browser and again when the form is sent. A file question can set its own largest size, accepted types and several files, each listed with its size and removable. The question panel has a Rules tab.
- Forms, repeating sections: the public page shows a section as numbered entries ("Director 1") with Add and Remove buttons that work without script, the most and fewest entries, per-entry show or hide rules and a running total against its target; answers are stored one list per question as Oakcloud did, checked entry by entry (required, rules, ID numbers kept per entry); staff see each entry as its own card; the builder adds a section with its markers and one question, edits its settings, and removes both markers together (the questions stay), and a section can have its own show or hide rule. Add and Remove keep what was typed even when the form does not offer saving for later, and a saved ID number never moves to another person.
- Date fields: click anywhere in the box to open a calendar; two-digit years and "28sep25" are understood.
- E-signing, sending: a link's expiry counts from the moment of sending; each signer gets at most one reminder or resend an hour; a reminder before expiry is sent once. Correcting an address or sending again says what really happened and offers the new link by the signer's name.
- E-signing, emails: one set of emails (invitation, your turn, reminder, last reminder, completion, declined) in plain text and simple HTML, with the sender's name and the deadline in Singapore time. Review shows who gets what and the exact text. Someone no email has reached gets the invitation, never a "reminder". Where email is not set up, nothing is described as sent.
- E-signing, signing: initials are given separately from the signature; boxes that must be ticked are enforced; fields have names; a refused attempt keeps what was typed. Declining says it stops the envelope for everyone. Someone who had signed can still open the link to read why the envelope did not finish, without access to the documents.
- E-signing, files: the envelope page shows files being prepared, ready or failed, with Try again; every signed PDF and the certificate has its own named download; SharePoint filing shows per file.
- E-signing, signed PDFs and certificate: long answers wrap inside their box; Arabic and Devanagari print correctly, Chinese and Japanese no longer print thin; the certificate has its ID and page number on every page.
- E-signing, list: a Drafts tab, references and the next signer; "Copy as new draft"; several PDFs at once and document search in the wizard.
- Restoring a workspace backup never reopens a signing link of an envelope voided, declined or expired since the backup.
- Forms imported from Oakcloud: their show/hide rules now work on the client form, the preview, saved drafts and responses, and their choices show and can be edited. A question hidden by its rule is never required.
- Deadlines filed by the client or an outside firm say "Confirm filed"; a deadline with no filer set counts as our firm's. The Work badge opens the late filings when there are any.
- Agreements: filters for status and Renewing soon (within 60 days); activating an agreement whose letter was never signed needs a reason, which is recorded.
- Create task no longer needs a title: an empty one becomes "Pipeline - Company". The audit tile Failed logins counts today, like the list it opens.
- Screens reviewed from screenshots at desktop, tablet and phone width: cut-off names and notices, wrong plurals, misleading empty states and labels fixed across Home, companies, contacts, tasks, deadlines, vault, billing and Setup. Approved vault files no longer count as pending review. Overdue tasks are marked.
- Setup: weekend days change only after Save, with a count of the deadlines that will move; saving or publishing a partial no longer loses its wording.
- Form builder: a show/hide rule on a choice question is picked from its choices, so the rule matches what clients answer; a question another rule depends on can't be removed; choices that can't work are flagged, and duplicate choice values block publishing.
- Agreements: a letter unlocked and edited after signing no longer counts as signed, so activating it needs a reason.
- Partials: publishing from an old tab no longer overwrites a colleague's wording, and an empty partial can't be published.
- Pipelines: "Where tasks pile up" counts each task once, at its current stage. Company page: approved vault files say Approved, and the SharePoint card's counts match the documents table.
- Contacts: Merge shows only to people allowed to merge. ACRA records says when it shows only the first 50.
- Touch screens: buttons, chips, tabs and tick boxes are at least 44 px. The header search has a correct accessible name.
- Fixes from an outside QA report: picking a company in the top bar now works for companies imported from Oakcloud, and E-signing, Services, Contacts, Generated documents and Agreements follow it; starting signing from a company keeps the company and Cancel returns there; the New menu opens the real create and upload pages.
- Deadlines: an overdue deadline whose financial period is unconfirmed says "Check the financial period" (with a link to it) instead of "File it"; unknown filing status and client-filed deadlines say so; the Work badge opens the late list; filters clear one at a time, empty lists say why, and there is a No owner filter.
- Forms: Oakcloud show/hide rules Oakportal can't apply yet are kept, flagged in the builder and preview, and block publishing; editing a question no longer erases its imported rule or choices; a question a client can't fill in no longer blocks submitting; preview headings and the form picker are clearer.
- Features not built yet (Sentroweb screening, ACRA sync, SharePoint backups) say so instead of pointing at setup; each connector test says what it checks and whether it sends anything.
- Users and other lists say "No … match" when a search finds nothing; audit tiles filter properly; the recycle bin shows which document is which and who deleted it; templates read "Use template" and "Edit template".
- Assign client owner states that it applies to every service of that client; Create task shows the pipeline's version and stages and that creating it sends nothing.
- Agreements: activating by hand after the letter was signed records the signature; drafts say "Cancel draft"; the list shows the right effective and renewal dates.
- Microsoft 365 connector (one Entra app registration, set up with docs/MICROSOFT-365-SETUP.md). Every part starts switched off.
- Send email: with "Send email" on, every Oakportal email goes out from the shared mailbox through Microsoft Graph (MAIL_MODE=outbox still keeps mail local). A mail that may have gone out after a timeout is never sent again automatically; staff are told to check Sent Items. "Send a test email to me" on the connector proves real mail will use it.
- Read the mailbox: with "Read the mailbox into Communication" on, Inbox and Sent Items are read every 15 minutes (or with Sync now), and each email to or from a known client address becomes a Communication entry on that company: subject, people, time and an Open in Outlook link. No bodies or attachments are read, and other mail is not kept.
- Firm calendar: open deadlines and task due dates for the next 180 days appear as all-day events in one Outlook calendar of the shared mailbox, updated every 30 minutes. Staff add that calendar in Outlook.
- Sign in with Microsoft: built but off. It can be switched on only when the staff site has an https address. It works for existing active staff of the same Microsoft tenant, the first time by their Microsoft sign-in name. Password sign-in stays. An admin can unlink a Microsoft account from the Edit user dialog.
- SharePoint (Microsoft 365 connector): link a company to its folder under Clients (or create it) on the Documents tab, with a header pill that opens it; signed copies are filed in the company's folder under Signed documents, or in Ad hoc signing, by a background job that never overwrites and retries; a SharePoint filing list on the E-signing page; and a SharePoint tab in the envelope wizard to copy PDFs in. It is off until an admin ticks "File to SharePoint (signed copies and finalised documents)" in the Microsoft 365 connector. The firm calendar is now kept by the workspace's default Microsoft 365 connector (else its only enabled one): a second, non-default connector that has the calendar on no longer keeps it, so its Outlook events stop being updated; make it the default to keep the calendar from it. Setup steps are in docs/MICROSOFT-365-SETUP.md.
- SharePoint: a finalised generated document is now filed too, in its company's linked folder (the template's subfolder, else Generated documents › year), with the same retries and review list; reopening a document drops a filing not yet done.
- Microsoft 365 review fixes: an email sent through Microsoft 365 now appears once in Communication, with its Outlook link; a mailbox sync stops as soon as the mailbox changes or reading is switched off; the forgot-password page says an email was sent only when every workspace sends real mail.
- Firm calendar: an event that Outlook's list leaves out is updated rather than created again, so the calendar can't fill with copies; after the calendar is renamed, the new one is filled only once the old one is cleared.
- Sign in with Microsoft: every workspace that switches it on must use the same tenant and client ID; Microsoft sessions stop working within about 30 seconds of sign-in being switched off for their workspace or the account being unlinked.
- SharePoint: Retry picks up the company's current folder link (and the library now set up) and the audit log records the change; a filing that keeps failing part-way goes to a person; the filing list shows filings that need a person first, with a count of any not shown.

## 0.3.0

- Fixes found by checking the code's hidden rules: very large amounts no longer lose digits when formatted; an ID number containing a bullet character is still masked; a file name with a broken emoji no longer breaks downloads; a list asked for page size 0 or an unreadable page shows rows instead of nothing; internal ids keep their order even when made very fast; a code or currency named "constructor" no longer shows program text.
- The pipelines page loads with 60 database queries instead of about 200.
- Forms: messages sit under the field they belong to, refused saves keep what was typed (seven more forms), badges and charts have accessible names, counted words read correctly, and a server-action file that broke on an import order is fixed.
- Removed code that no screen or job used: the unwired SharePoint upload client, the exchange-rate conversion chain and MAS rate sync, and unused company edit services, plus duplicate helpers. Exchange rates you enter by hand work as before.
- For developers: about 300 fixed bugs listed with the test that pins each (docs/bugs), 81 written-down invariants with proofs or property tests (docs/INVARIANTS.md), ten lint checks from past review findings, a check that fails on unreachable code, and a faster `npm run check` (about 81 s instead of 149 s; measurements in docs/PERFORMANCE.md).

## 0.2.0

- Setup › About shows the version Oakportal is running, the commit it was built from and when it was built. The version also appears quietly at the foot of the profile menu.
- Oakportal now checks GitHub for a newer release (once an hour in the background, or when an admin presses Check now). When one exists, About says so, links to what's new, and the bell shows a notice to people who can change workspace settings. Oakportal never updates itself.
- UPDATE_CHECK_ENABLED=false switches the check off; UPDATE_CHECK_REPO points it at a different repository.
- Releases are now tagged vX.Y.Z on main with a GitHub release. The steps are in docs/DEPLOY.md under "Releasing a version".

## 0.1.0

The first tagged version. What Oakportal already does:

- Clients: companies and contacts, relationships, ACRA lookups, notes, calls and meetings.
- Work: tasks, filing deadlines with rules, pipelines and a calendar.
- Documents: a vault, forms and requests, document generation including Word templates, and e-signing with signed copies and certificates.
- Money: services catalogue, billing and invoices, with exchange rates.
- Setup: users and roles, workspace settings, connectors, audit logs, recycle bin, backups and restore.
- Oakcloud import, to bring an Oakcloud backup into Oakportal.
- Score integration: Ask Score, the Score panel and the MCP connection for agents.
