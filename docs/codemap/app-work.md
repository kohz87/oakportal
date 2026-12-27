# App routes: work (src/app/(staff): tasks, pipelines, deadlines, services, setup calendar, catalog and rules, shared)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/app/(staff)/_home
src/app/(staff)/_home/DueThisWeekCard.tsx — "Due this week" card
src/app/(staff)/_home/ForApprovalCard.tsx — "For approval" card
src/app/(staff)/_home/HomeAskScoreButton.tsx — Button that opens the Ask Score window through openAskScore
src/app/(staff)/_home/HomeDayGroups.tsx — due-this-week rows, earliest day first; a deadline row names the filing first
src/app/(staff)/_home/HomeGreeting.tsx — greeting heading and subtitle
src/app/(staff)/_home/HomeItemRow.tsx — one card row: company mark, title and context (either can be overridden), Score tag, action link
src/app/(staff)/_home/need-a-fix-row.ts — action label and the two lines of a More-that-need-a-fix row
src/app/(staff)/_home/deadline-row-text.ts — the two lines of a deadline card row: the short filing name and period, then the date (Was due / Due) before the short company name
src/app/(staff)/_home/deadline-card-rows.test.tsx — Tests that the Home cards render a deadline row filing first
src/app/(staff)/_home/deadline-row-text.test.ts — Tests the filing-first lines of Home deadline rows and the Need a fix row
src/app/(staff)/_home/HomeScoreOffStrip.tsx — Score is not connected strip with a link to Setup
src/app/(staff)/_home/HomeScoreStrip.tsx — "With Score" strip: the Score mark, a link to the audit log, the recent jobs (ScoreJobsList) and an Ask Score button
src/app/(staff)/_home/HomeScoreTag.tsx — small Score tag for rows with an open Score job or a pending draft
src/app/(staff)/_home/HomeSummaryCard.tsx — shared card shell: count, title, rows or empty line, footer
src/app/(staff)/_home/NeedAFixCard.tsx — Need a fix card; footer adds a Billing link
src/app/(staff)/_home/NeedAFixCard.test.tsx — Test: the card is a region named by its title (Need a fix, or More that need a fix when Start here shows an item)
src/app/(staff)/_home/StartHereCard.tsx — hero card for the top item with its Score box, or the plain no-late line
src/app/(staff)/_home/given-name-of.test.ts — unit test for it
src/app/(staff)/_home/given-name-of.ts — greeting given name: all words but the last when there are 3 or more, else the first word
src/app/(staff)/_home/split-hero-title.ts — Splits "Company · Filing" into name and detail for the hero

## src/app/(staff)/_home/actions
src/app/(staff)/_home/actions/approve-start-here-action.ts — Approve and send: approves Score's draft through the intake approval, refreshes Home
src/app/(staff)/_home/actions/do-it-myself-action.ts — Do it myself: remembers the choice for this person and item
src/app/(staff)/_home/actions/hand-start-here-action.ts — Let Score prepare it: hands the Start here item to Score, refreshes Home

## src/app/(staff)/_shared
src/app/(staff)/_shared/CompanyScopeChip.tsx — The company the list is limited to, with a cross that clears the top-bar choice and returns to this page
src/app/(staff)/_shared/ConfirmActionButton.test.tsx — Checks the button shows no dialog until used and no longer keeps the More menu open
src/app/(staff)/_shared/ConfirmActionButton.tsx — A button that asks first (optionally for a reason), then runs a server action and can show a done toast
src/app/(staff)/_shared/ConfirmMenu.tsx — A menu (dots or words) whose Remove and Unlink items confirm outside the menu
src/app/(staff)/_shared/ContactSearchPicker.tsx — Contact picker that searches the server as you type, for linking a response or an intake item; gives the contact's id
src/app/(staff)/_shared/FieldMessages.tsx — Field-level messages under an input, marked with the key they came from
src/app/(staff)/_shared/FoldPanel.tsx — A button that shows its form in place
src/app/(staff)/_shared/FormActionButton.tsx — Button that runs a server action with fixed hidden fields and shows its error
src/app/(staff)/_shared/FormError.tsx — The line under a form: the first field message, else the form-level message
src/app/(staff)/_shared/action-result.ts — What every staff form action returns
src/app/(staff)/_shared/clear-company-scope-href.ts — The link a company chip uses: it clears the top-bar company choice (op_company) and then goes to the given page
src/app/(staff)/_shared/field-error-messages.ts — Every message a failed form result carries: the summary line first, then one line per field error
src/app/(staff)/_shared/form-text.test.ts — Tests for formText
src/app/(staff)/_shared/form-text.ts — The trimmed text of one form field, or undefined when the field is missing or blank
src/app/(staff)/_shared/load-dock-badges.ts — The counts on the dock and section tabs, including automation runs needing attention.
src/app/(staff)/_shared/load-dock-badges.test.ts — Tests where the Work badge points for late tasks, late filings and both
src/app/(staff)/_shared/load-shell-companies.ts — loads the sidebar picker's recent companies, failure-safe
src/app/(staff)/_shared/load-tab-counts.ts — Counts behind the section tabs (overdue, envelopes, forms, intake, agents), cached per request and shared by the dock and any page
src/app/(staff)/_shared/map-action-error.test.ts — Tests for mapActionError
src/app/(staff)/_shared/map-action-error.ts — Maps any thrown value to a form result
src/app/(staff)/_shared/menu-confirm-context.ts — Context and request type for confirming from a menu item
src/app/(staff)/_shared/option-label.ts — label for a picked value in a select option list
src/app/(staff)/_shared/read-company-scope.ts — the top-bar company id the Companies, Tasks, Deadlines, Billing, E-signing, Services, Contacts and Generated documents lists filter by (validated; undefined for all)
src/app/(staff)/_shared/read-form-text.test.ts — Tests for readFormText
src/app/(staff)/_shared/read-form-text.ts — The trimmed text of one form field; "" when the field is missing or is not text
src/app/(staff)/_shared/read-optional-text.test.ts — Tests for readOptionalText
src/app/(staff)/_shared/read-optional-text.ts — The trimmed text of an optional field, or null when it is blank
src/app/(staff)/_shared/read-shell-cookies.ts — reads the picked-company cookie (op_company), imported UUID ids included, for the staff layout and pages
src/app/(staff)/_shared/load-new-menu-items.test.ts — Tests for loadNewMenuItems
src/app/(staff)/_shared/load-new-menu-items.ts — the New menu entries this person has the create permissions for
src/app/(staff)/_shared/parse-company-cookie.test.ts — Tests for parseCompanyCookie
src/app/(staff)/_shared/parse-company-cookie.ts — the company id the op_company cookie names, or null
src/app/(staff)/_shared/read-shell-cookies.test.ts — Tests that an imported UUID company stays picked
src/app/(staff)/_shared/revalidate-work.ts — Refreshes both work screens after any write, because a deadline change can touch a service and the reverse
src/app/(staff)/_shared/use-menu-confirm.ts — Hook for menu items: ask() closes the menu and opens the confirmation
src/app/(staff)/_shared/zero-on-error.ts — runs a count loader and returns 0 on failure
src/app/(staff)/_shared/SystemNoticeStrip.tsx — Card showing the notices (stacked on narrow screens), each with "Hide for now" that keeps it hidden in this workspace on every page for the browser session, until the notice changes
src/app/(staff)/_shared/dismiss-notice.ts — dismissNotice(): hides one system notice (as it reads now) in a workspace for the rest of the browser session
src/app/(staff)/_shared/dismissed-notices-key.ts — The per-workspace session storage key and the window event for hidden system notices
src/app/(staff)/_shared/notice-token.ts — noticeToken(): what is stored for a hidden notice (id and text)
src/app/(staff)/_shared/read-dismissed-notices.ts — readDismissedNotices(): the hidden notice ids of this browser session
src/app/(staff)/_shared/subscribe-dismissed-notices.ts — subscribeDismissedNotices(): tells a strip when notices are hidden (for useSyncExternalStore)
src/app/(staff)/_shared/notices-not-hidden.ts — noticesNotHidden(): the notices a person has not hidden (a notice whose text changed shows again)
src/app/(staff)/_shared/notices-not-hidden.test.ts — Tests for noticesNotHidden
src/app/(staff)/_shared/CompanyPicker.tsx — Shared type-ahead company picker for staff forms and filters (chosen company always shown)
src/app/(staff)/_shared/load-company-choices.ts — Initial company picker options (the chosen company plus the first 20), null without permission
src/app/(staff)/_shared/load-company-names.ts — Id-to-name map for the companies a page already lists
src/app/(staff)/_shared/search-company-options-action.ts — Server action for the company picker's type-ahead search
src/app/(staff)/_shared/search-link-contacts-action.test.ts — Tests for searchLinkContactsAction
src/app/(staff)/_shared/search-link-contacts-action.ts — Contact search action for the contact picker
src/app/(staff)/_shared/SamePersonAsk.tsx — The questions "Same person?" of a company, for a page that reads its people again after an answer
src/app/(staff)/_shared/SamePersonQuestions.tsx — Two entries of one name, asked about beside the people: the button that says they are one, Undo, or who may say so
src/app/(staff)/_shared/SamePersonQuestions.test.tsx — Tests what is asked, without the right, for two contacts, and by the names on the page
src/app/(staff)/_shared/use-same-person.ts — The questions "Same person?" of a company on one screen, the answers given there, and Undo
src/app/(staff)/_shared/actions/join-same-person-action.ts — "Yes, one person" beside two entries of a company
src/app/(staff)/_shared/actions/load-same-person-action.ts — What a company's pages ask about two of its people with one name
src/app/(staff)/_shared/actions/undo-same-person-action.ts — Takes back "Yes, one person"
src/app/(staff)/_shared/company-picker-key-action.test.ts — Tests for it
src/app/(staff)/_shared/company-picker-key-action.ts — What the picker does with a key (Enter only picks while open)
src/app/(staff)/_shared/contact-search-view.test.ts — Tests what the contact picker shows while it searches, with hits and with none
src/app/(staff)/_shared/contact-search-view.ts — What the contact picker shows for a search and its answer
src/app/(staff)/_shared/search-company-options-action.test.ts — Tests for it
src/app/(staff)/_shared/load-company-names.test.ts — Tests for chunked company-name loading
src/app/(staff)/_shared/reveal-scroll-top.test.ts — Tests for revealScrollTop
src/app/(staff)/_shared/reveal-scroll-top.ts — ScrollTop that brings a row into a scrolling list
src/app/(staff)/_shared/FixedCompanyField.tsx — Company line of a dialog opened from a company page: the name (read only) and the hidden companyId
src/app/(staff)/_shared/fixed-company.ts — FixedCompany type: the company a dialog is opened for from its own page
src/app/(staff)/_shared/load-service-variant-options.ts — The active services a client can be given as "Family · Variant" choices (empty without catalogue access)
src/app/(staff)/_shared/page-title.ts — pageTitle(): the browser-tab title of a company, contact or task page ("<name> · Oakportal"), falling back to the plain page name
src/app/(staff)/_shared/page-title.test.ts — Test: record names in tab titles, cutting long names, fallbacks
src/app/(staff)/_shared/title-metadata.ts — titleMetadata(): the generateMetadata of a /…/[id] page, giving the tab the record's name
src/app/(staff)/_shared/FixedCompanyField.test.tsx — Test: the fixed company line shows the name read only and sends the id
src/app/(staff)/_shared/FormSummary.test.tsx — Checks the form summary is one red boxed banner and shows nothing when all is well
src/app/(staff)/_shared/announce-pick.test.ts — Tests that picking a company tells the form, except for the empty row
src/app/(staff)/_shared/announce-pick.ts — Sends the bubbling input event that clears a company field's old error when a company is picked
src/app/(staff)/_shared/run-confirmed-action.test.ts — Tests the done toast after a confirmed action works
src/app/(staff)/_shared/run-confirmed-action.ts — Runs a confirmed button's server action and shows its done toast, or returns the error text
src/app/(staff)/_shared/adjust-cleared-state.test.ts — Checks the "N fields need attention" count follows the fields the person has corrected
src/app/(staff)/_shared/adjust-cleared-state.ts — What a failed form result says once some fields were corrected: drops exactly the cleared keys, so the count follows, or "All fixed. Save again to continue." when all are fixed (the summary stays, so the form does not move)
src/app/(staff)/_shared/all-fixed-message.ts — The summary line shown once every wrong field has been corrected, until the next save
src/app/(staff)/_shared/pin-field-height.test.ts — Checks a field keeps its height while its message goes, and lets it go on the next result
src/app/(staff)/_shared/pin-field-height.ts — Keeps a field as tall as it is when its message is hidden, so nothing below it moves while errors are fixed
src/app/(staff)/_shared/hide-field-errors.test.ts — Checks a field's messages hide when typed in and show again on the next result
src/app/(staff)/_shared/hide-field-errors.ts — Hides the server messages (marked with their key) of the field the person is typing in, and says which keys went
src/app/(staff)/_shared/show-hidden-field-errors.ts — Shows again the messages hidden while typing, and lets go of the kept field heights, when a new form result arrives

## src/app/(staff)/companies/[id]/_components
src/app/(staff)/companies/[id]/_components/AgreementsCard.tsx — Agreements card component of the agreements screen.
src/app/(staff)/companies/[id]/_components/AuditThrough.tsx — Through cell: Agent (MCP) pill, E-signing, Documents or Manual.
src/app/(staff)/companies/[id]/_components/AuditThrough.test.tsx — Test: the Through cell per channel (MCP shows the shared audit channel label in violet, portal entries by area or Manual, client link)
src/app/(staff)/companies/[id]/_components/BillingTab.tsx — Billing tab; fee lines and agreements show only with `?more=1`, from a labelled button that scrolls to them; the total says when it leaves out waived and cancelled lines. Billing lines are paged 50 at a time.
src/app/(staff)/companies/[id]/_components/BillingTab.test.tsx — Test: the total's label and the card's plain wording
src/app/(staff)/companies/[id]/_components/CapitalSummaryCard.tsx — Compliance and capital card with a labelled button that shows or hides the registers; issued shares are the total of the non-treasury lines.
src/app/(staff)/companies/[id]/_components/CapitalSummaryCard.test.tsx — Tests that the Profile tab and the overview show the same issued shares
src/app/(staff)/companies/[id]/_components/CheckGroup.tsx — Check group component of the agreements screen.
src/app/(staff)/companies/[id]/_components/AgreementPeopleGroup.tsx — Who represents the client or signs for it: the people in office, one line each, and anybody from the contacts
src/app/(staff)/companies/[id]/_components/NewAgreementButton.tsx — New agreement button component of the agreements screen.
src/app/(staff)/companies/[id]/_components/NewAgreementForm.test.tsx — Checks the template message and the Create button when every template is a Word template
src/app/(staff)/companies/[id]/_components/NewAgreementForm.tsx — New agreement form component of the agreements screen.
src/app/(staff)/companies/[id]/_components/NoOfficersNotice.tsx — Shown instead of the new-agreement form when the client has no current officers, with a link to add one
src/app/(staff)/companies/[id]/_components/ServicesTab.tsx — Services tab; Next deadline shows filing and date ("was due", in red, when overdue), plus the next step when it is not filing; Add service opens in place with this company filled in.
src/app/(staff)/companies/[id]/_components/ServicesTab.test.tsx — Tests that the Services tab names the next step of an overdue deadline
src/app/(staff)/companies/[id]/_components/SummaryActivityCard.tsx — overview Activity card; the envelope's Back returns to the company page; takes a grid class
src/app/(staff)/companies/[id]/_components/SummaryActivityCard.test.tsx — Tests that the latest envelope opens with the company page as the way back
src/app/(staff)/companies/[id]/_components/SummaryBillingCard.tsx — overview Billing card: open billing total, the first open rows and a link to the Billing tab; hidden without billing access
src/app/(staff)/companies/[id]/_components/SummaryBillingCard.test.tsx — Tests the open rows, the singular and empty states and the hidden card
src/app/(staff)/companies/[id]/_components/SummaryComplianceCard.tsx — Overview Compliance card; titles use short filing and period labels.
src/app/(staff)/companies/[id]/_components/SummaryDocumentsCard.tsx — overview Documents card: a table of the latest generated documents and vault files (vault status words), newest first
src/app/(staff)/companies/[id]/_components/SummaryDocumentsCard.test.tsx — Tests the card's vault status words in the table
src/app/(staff)/companies/[id]/_components/SummaryPeopleCard.tsx — overview People card
src/app/(staff)/companies/[id]/_components/SummaryPeopleCard.test.tsx — Tests that shares go with an officer by record, never by name
src/app/(staff)/companies/[id]/_components/SummaryServicesCard.tsx — Overview Services card; sub reads cadence · next filing and its next step, the next filing in red when overdue.
src/app/(staff)/companies/[id]/_components/next-deadline-text.ts — One service's next deadline in a line ("was due" when overdue), with the next step when it is not the filing
src/app/(staff)/companies/[id]/_components/next-deadline-text.test.tsx — Tests the next-deadline line and the Overview Services card
src/app/(staff)/companies/[id]/_components/SummaryTasksCard.tsx — Overview Tasks card: the company's open tasks, each opening its task page
src/app/(staff)/companies/[id]/_components/load-overview-data.ts — Loads the overview data; includes fee lines for the cadence, six vault files and the stored financial periods

## src/app/(staff)/companies/[id]/_components/fee-lines
src/app/(staff)/companies/[id]/_components/fee-lines/FeeLineDialog.tsx — Add fee or Change button and dialog around the fee line form.
src/app/(staff)/companies/[id]/_components/fee-lines/FeeLineForm.tsx — add or change a fee line: amount, cadence, timing, filing trigger, start date, included toggle, tiers.
src/app/(staff)/companies/[id]/_components/fee-lines/FeeLineList.tsx — a client service's fee lines with Change, Remove and Add fee.
src/app/(staff)/companies/[id]/_components/fee-lines/FeeLineTiers.tsx — quantity tier table fieldset (five rows).
src/app/(staff)/companies/[id]/_components/fee-lines/RemoveFeeLineDialog.tsx — Remove button and dialog for one fee line.
src/app/(staff)/companies/[id]/_components/fee-lines/RemoveFeeLineForm.tsx — removal form with a required reason.
src/app/(staff)/companies/[id]/_components/fee-lines/describe-fee-amount.ts — amount text for a fee line
src/app/(staff)/companies/[id]/_components/fee-lines/fee-frequency-options.ts — the choices of How often for a fee; Custom only for a fee that has it
src/app/(staff)/companies/[id]/_components/fee-lines/fee-line-options.ts — select options for cadence, timing, trigger and tier mode.
src/app/(staff)/companies/[id]/_components/fee-lines/fee-line-types.ts — FeeLineListRow type (list row plus isIncluded).
src/app/(staff)/companies/[id]/_components/fee-lines/read-fee-line-form.test.ts — tests for the form reader.
src/app/(staff)/companies/[id]/_components/fee-lines/read-fee-line-form.ts — reads fee line form fields from FormData into service input.
src/app/(staff)/companies/[id]/_components/fee-lines/read-fee-line-tiers.ts — tier reader, 5 to 20 rows
src/app/(staff)/companies/[id]/_components/fee-lines/read-fee-tiers.ts — reads the tier boxes of a fee form; shared by fee lines and default fees
src/app/(staff)/companies/[id]/_components/fee-lines/BillingDispositionControl.tsx — Shows the disposition and the right button for one service
src/app/(staff)/companies/[id]/_components/fee-lines/NotRequiredDialog.tsx — Button and dialog for Billing not required
src/app/(staff)/companies/[id]/_components/fee-lines/NotRequiredForm.tsx — Reason form for Billing not required
src/app/(staff)/companies/[id]/_components/fee-lines/ReviewAgainButton.tsx — Review again button
src/app/(staff)/companies/[id]/_components/ConfirmPeriodRowButton.tsx — One-click confirm of a shown period
src/app/(staff)/companies/[id]/_components/FinancialPeriodsCard.tsx — Financial periods card on the Services tab; anchor `#financial-periods`
src/app/(staff)/companies/[id]/_components/financial-periods-return.test.tsx — Tests the financial periods anchor, and Back on the client page when the client cannot be opened
src/app/(staff)/companies/[id]/_components/RemovePeriodButton.tsx — Remove button for a stored period
src/app/(staff)/companies/[id]/_components/SetPeriodButton.tsx — Opens the "Set a period" dialog
src/app/(staff)/companies/[id]/_components/SetPeriodForm.tsx — Form to set a period by hand
src/app/(staff)/companies/[id]/_components/period-check-text.ts — Plain-English reason a period needs a check
src/app/(staff)/companies/[id]/_components/period-source-text.ts — Plain-English source label of a period
src/app/(staff)/companies/[id]/_components/money-text-or-not-set.test.ts — Its test (renamed)
src/app/(staff)/companies/[id]/_components/money-text-or-not-set.ts — MoneyTextOrNotSet (renamed from money-text.ts)

## src/app/(staff)/company-scope/clear
src/app/(staff)/company-scope/clear/route.ts — Clears the top-bar company choice and redirects to the page it came from

## src/app/(staff)/deadlines
src/app/(staff)/deadlines/page.test.tsx — Tests for the Deadlines page filter chips
src/app/(staff)/deadlines/page.tsx — Deadlines page; filter chips on the left, view switch and Filters menu on the right
src/app/(staff)/deadlines/drawer-back-link.test.ts — Tests that the drawer's way back is the list with the drawer closed

## src/app/(staff)/deadlines/_components
src/app/(staff)/deadlines/_components/CalendarChip.tsx — one filing chip in a calendar day
src/app/(staff)/deadlines/_components/DeadlineActiveFilters.test.tsx — Tests for the filter chips: each clears only its own filter; no date chips in matrix or workload
src/app/(staff)/deadlines/_components/DeadlineCheckChip.test.tsx — Tests that Date to check drops the Pending filing filter
src/app/(staff)/deadlines/_components/DeadlineCheckChip.tsx — the Date to check chip: every open deadline whose date needs checking, late or not; turning it on drops Pending filing
src/app/(staff)/deadlines/_components/CloseDeadlineForm.tsx — Form that marks a deadline filed (completed); the button can read "Confirm filed"
src/app/(staff)/deadlines/_components/CloseDeadlineForm.test.tsx — Tests the filed button label
src/app/(staff)/deadlines/_components/DeadlineActiveFilters.tsx — One removable chip per active deadline filter, and Clear filters
src/app/(staff)/deadlines/_components/DeadlineCalendarView.tsx — Month calendar view of deadlines; the card leaves out the month when the month links already show it
src/app/(staff)/deadlines/_components/DeadlineDetail.tsx — Drawer detail of one deadline: dates, owner, milestones and actions (Confirm filed when the client or an outside firm files it), with a note on the next step when it is not a plain filing
src/app/(staff)/deadlines/_components/DeadlineDetail.test.tsx — Tests the drawer's next-step notes, the filing card for each filer and the link to the financial periods
src/app/(staff)/deadlines/_components/DeadlineNextActionNote.tsx — Drawer note: the period to check, the status to record, or the firm that files
src/app/(staff)/deadlines/_components/DeadlineDrawerBody.tsx — Loads one deadline for the drawer
src/app/(staff)/deadlines/_components/DeadlineDrawerFrame.tsx — The deadline drawer
src/app/(staff)/deadlines/_components/DeadlineEmptyViews.test.tsx — Tests that the table, matrix and workload empty states name the filters and offer Clear
src/app/(staff)/deadlines/_components/DeadlineFilingChips.tsx — ECI, Form C, AGM and AR toggle chips
src/app/(staff)/deadlines/_components/DeadlineFilterFields.test.tsx — Tests for All clients clearing the header company, and the No owner choice
src/app/(staff)/deadlines/_components/DeadlineFilterFields.tsx — The fields inside the deadlines Filters popover, including No owner; All clients also clears the header company
src/app/(staff)/deadlines/_components/DeadlineFilterForm.tsx — "…" filters menu for deadlines, after the view switch
src/app/(staff)/deadlines/_components/DeadlineMatrixView.tsx — Matrix view: one row per company and one column per deadline type; its empty state names the active filters
src/app/(staff)/deadlines/_components/DeadlineOwnerForm.tsx — Form that sets the staff owner of a deadline
src/app/(staff)/deadlines/_components/DeadlineProof.tsx — The record of a closed or waived deadline: the note and file for a filing, or the reason for a waiver
src/app/(staff)/deadlines/_components/DeadlineResponsibilityForm.tsx — Form that sets who files a deadline (firm, client or provider); no filer set shows our firm
src/app/(staff)/deadlines/_components/DeadlineResponsibilityForm.test.tsx — Tests that no filer set shows our firm
src/app/(staff)/deadlines/_components/DeadlineStatRow.tsx — Four counts across all deadlines
src/app/(staff)/deadlines/_components/DeadlineStatRow.test.tsx — Tests the Overdue tile wording
src/app/(staff)/deadlines/_components/DeadlineTable.tsx — Table view of deadlines; the Action follows the next step, and its empty state names the active filters
src/app/(staff)/deadlines/_components/DeadlineTableView.test.tsx — tests the Deadlines table's pager
src/app/(staff)/deadlines/_components/DeadlineTable.test.tsx — Tests the Action column for each kind of next step and the phone-layout class
src/app/(staff)/deadlines/_components/DeadlineTableView.tsx — The table view: one page of deadlines, each row linking to its drawer
src/app/(staff)/deadlines/_components/DeadlineViewBody.test.tsx — tests a Deadlines page past the end
src/app/(staff)/deadlines/_components/DeadlineViewBody.tsx — Picks the matrix, table, calendar or workload body for the chosen view, with its empty-state words
src/app/(staff)/deadlines/_components/DeadlineViewSwitch.tsx — Segmented control that switches between the deadline views
src/app/(staff)/deadlines/_components/DeadlineWorkloadView.test.tsx — Tests for the workload rows linking to the owner-filtered table and reading as their visible text
src/app/(staff)/deadlines/_components/DeadlineWorkloadView.tsx — Open deadlines per owner; each row opens the table filtered to that owner
src/app/(staff)/deadlines/_components/ReopenDeadlineForm.tsx — Form that reopens a closed deadline
src/app/(staff)/deadlines/_components/ViewError.tsx — Shown in place of a view when its data cannot be loaded, such as a date range that is too long
src/app/(staff)/deadlines/_components/WaiveDeadlineForm.tsx — Form that waives a deadline with a reason
src/app/(staff)/deadlines/_components/DeadlineCalendarView.test.tsx — Tests the phone day count, today and holidays, and that the month is not printed twice
src/app/(staff)/deadlines/_components/DeadlineCalendarNav.tsx — Previous month, the month on show, next month, and a way back to this month
src/app/(staff)/deadlines/_components/DeadlineCalendarSection.test.tsx — Tests that the month is named once: by the month links, or by each card for a date range
src/app/(staff)/deadlines/_components/DeadlineCalendarSection.tsx — The calendar view: one month at a time (the month in the address, the current month by default), with month links and an
src/app/(staff)/deadlines/_components/DeadlineOverdueStrip.tsx — Late filings are due on days before today, so they may sit outside the month on show
src/app/(staff)/deadlines/_components/DeadlineOwnerForm.saved.test.tsx — the owner form shows a saved message and leaves the drawer's memory of other typing alone

## src/app/(staff)/deadlines/_lib
src/app/(staff)/deadlines/_lib/calendar-chip-tone.test.ts — test
src/app/(staff)/deadlines/_lib/calendar-chip-tone.ts — filed, overdue, pending or to-be-confirmed tone
src/app/(staff)/deadlines/_lib/day-label.ts — formats a YYYY-MM-DD day as a date
src/app/(staff)/deadlines/_lib/day-range.ts — Type for an inclusive from/to range of day keys
src/app/(staff)/deadlines/_lib/deadline-clear-href.ts — The deadlines address with every filter cleared
src/app/(staff)/deadlines/_lib/deadline-empty.test.ts — Tests for deadlineEmpty and deadlineClearHref
src/app/(staff)/deadlines/_lib/deadline-empty.ts — The words for an empty deadline list, naming the filters in effect
src/app/(staff)/deadlines/_lib/deadline-filter-items.ts — One item per active deadline filter, for the chips and the empty-state words
src/app/(staff)/deadlines/_lib/deadline-href.test.ts — Tests for deadlineHref
src/app/(staff)/deadlines/_lib/deadline-href.ts — The /deadlines address for the current search with some values changed
src/app/(staff)/deadlines/_lib/deadline-status-view.test.ts — Tests for deadlineStatusView
src/app/(staff)/deadlines/_lib/deadline-status-view.ts — The one status a deadline shows everywhere (Filed, Waived, Cancelled, Overdue with or without "date to check", To be confirmed, Due today, Pending filing)
src/app/(staff)/deadlines/_lib/deadline-window.test.ts — Tests for deadline window
src/app/(staff)/deadlines/_lib/filing-chips.ts — the four filing codes and labels
src/app/(staff)/deadlines/_lib/filing-order.ts — sort position of a filing type
src/app/(staff)/deadlines/_lib/first-search-value.ts — The first value of a search param, cut to 64 characters; undefined when blank
src/app/(staff)/deadlines/_lib/last-day-key.ts — The last day of a month (month index 0 to 11, may overflow into the next year) as "YYYY-MM-DD"
src/app/(staff)/deadlines/_lib/load-holiday-names.ts — holiday names for the calendar
src/app/(staff)/deadlines/_lib/matrix-cell-view.test.ts — unit tests for the matrix cell words, tone and "more open" count
src/app/(staff)/deadlines/_lib/matrix-cell-view.ts — matrix cell label and colour from the shared deadline status, plus the "+N more" note
src/app/(staff)/deadlines/_lib/month-bounds.ts — First and last day of one "YYYY-MM" month
src/app/(staff)/deadlines/_lib/month-grid.test.ts — Tests for monthGrid
src/app/(staff)/deadlines/_lib/month-grid.ts — Weeks start on Monday
src/app/(staff)/deadlines/_lib/month-keys-in.ts — The "YYYY-MM" keys a range touches, in order
src/app/(staff)/deadlines/_lib/month-label.ts — Month heading text such as "November 2026"
src/app/(staff)/deadlines/_lib/parse-deadline-search.test.ts — Tests for parseDeadlineSearch
src/app/(staff)/deadlines/_lib/parse-deadline-search.ts — Parses the deadlines URL search params into a view, status and filters; Date to check wins over Pending filing
src/app/(staff)/deadlines/_lib/period-label.test.ts — test
src/app/(staff)/deadlines/_lib/period-label.ts — "YA 2026" and "FY 2026" periods, also from YA and ANNUALLY period keys
src/app/(staff)/deadlines/_lib/read-day-key.ts — A "YYYY-MM-DD" search param, or undefined when it is missing or malformed
src/app/(staff)/deadlines/_lib/read-rules.test.ts — Tests for readRules and the readable rules address
src/app/(staff)/deadlines/_lib/read-rules.ts — reads the filing codes in the URL
src/app/(staff)/deadlines/_lib/responsibility-label.ts — The label for who files a deadline; no filer set is our firm
src/app/(staff)/deadlines/_lib/responsibility-label.test.ts — Tests the filer labels, including no filer set
src/app/(staff)/deadlines/_lib/short-filing-label.test.ts — test
src/app/(staff)/deadlines/_lib/short-filing-label.ts — rule code to short name
src/app/(staff)/deadlines/_lib/split-month.ts — "2026-11" to [2026, 11]
src/app/(staff)/deadlines/_lib/status-labels.ts — The on-screen words for each deadline status
src/app/(staff)/deadlines/_lib/to-table-row.ts — The fields a deadline list row needs, as the list service returns them

## src/app/(staff)/deadlines/actions
src/app/(staff)/deadlines/actions/assign-deadline-owner-action.ts — Sets the monitoring owner
src/app/(staff)/deadlines/actions/close-deadline-action.ts — Closes an open deadline with a note, an uploaded proof file, or both
src/app/(staff)/deadlines/actions/reopen-deadline-action.ts — Reopens a filed or waived deadline
src/app/(staff)/deadlines/actions/set-deadline-responsibility-action.ts — Records who files the deadline
src/app/(staff)/deadlines/actions/waive-deadline-action.ts — Waives an open deadline with a reason

## src/app/(staff)/deadlines/proof/[id]
src/app/(staff)/deadlines/proof/[id]/route.ts — GET route that streams the proof file of a closed deadline as a download; needs deadlines read

## src/app/(staff)/deadlines/proof/[id]/_lib
src/app/(staff)/deadlines/proof/[id]/_lib/build-proof-headers.test.ts — Tests for the proof download headers
src/app/(staff)/deadlines/proof/[id]/_lib/build-proof-headers.ts — Download headers for a proof file (attachment, nosniff, safe media type)
src/app/(staff)/deadlines/proof/[id]/_lib/text-response.ts — Plain-text error response for the proof route with a fixed, safe message

## src/app/(staff)/pipelines
src/app/(staff)/pipelines/loading.tsx — Loading note while the pipelines list loads
src/app/(staff)/pipelines/page.tsx — Pipelines page; the archived view says so and links back from the top

## src/app/(staff)/pipelines/[id]
src/app/(staff)/pipelines/[id]/loading.tsx — Loading note while one pipeline loads
src/app/(staff)/pipelines/[id]/page.tsx — Pipeline detail page: live version, draft builder and health

## src/app/(staff)/pipelines/[id]/_components
src/app/(staff)/pipelines/[id]/_components/DraftStageList.tsx — The stages of the draft in order, each with its own controls
src/app/(staff)/pipelines/[id]/_components/DraftStageRow.test.tsx — Test: the Edit button in a stage row is the same small size as the buttons beside it
src/app/(staff)/pipelines/[id]/_components/DraftStageRow.tsx — One stage row in the draft builder, with move and remove controls
src/app/(staff)/pipelines/[id]/_components/FormChoiceField.test.tsx — Test: the stage form picker labels and keeps the saved choice
src/app/(staff)/pipelines/[id]/_components/FormChoiceField.tsx — The stage's form picker, keeping the saved choice while the list loads
src/app/(staff)/pipelines/[id]/_components/StageDialog.test.tsx — Test: the stage dialog button takes a size
src/app/(staff)/pipelines/[id]/_components/StageDialog.tsx — A button that opens the stage form in a dialog, in a chosen size
src/app/(staff)/pipelines/[id]/_components/StageForm.tsx — Form to add or edit a draft stage
src/app/(staff)/pipelines/[id]/_components/VersionHistory.tsx — Published versions, newest first

## src/app/(staff)/pipelines/[id]/_lib
src/app/(staff)/pipelines/[id]/_lib/to-draft-rows.test.ts — Tests for toDraftRows
src/app/(staff)/pipelines/[id]/_lib/to-draft-rows.ts — Maps stored stages to the rows the draft builder shows

## src/app/(staff)/pipelines/_components
src/app/(staff)/pipelines/_components/ArchivedPipelineList.tsx — Archived pipelines, each with an Archived pill and an Unarchive button
src/app/(staff)/pipelines/_components/NewPipelineButton.tsx — The Create pipeline button and its dialog
src/app/(staff)/pipelines/_components/NewPipelineForm.tsx — Creates a pipeline, then opens its builder
src/app/(staff)/pipelines/_components/PipelineActionButton.tsx — Small form button for Unarchive (Duplicate and Archive ask first, in their own buttons) with its error line
src/app/(staff)/pipelines/_components/PipelineCard.tsx — One pipeline card with a Live pill and the "…" menu; no visible buttons
src/app/(staff)/pipelines/_components/PipelineChartCard.tsx — "Where tasks pile up" card
src/app/(staff)/pipelines/_components/PipelineStageChart.tsx — Stage time chart: bars measured against 8 days or the stage limit, red when over
src/app/(staff)/pipelines/_components/PipelinesViewSwitch.tsx — Quiet link to the archived pipelines and back

## src/app/(staff)/pipelines/_lib
src/app/(staff)/pipelines/_lib/bar-percent.test.ts — Tests for barPercent
src/app/(staff)/pipelines/_lib/bar-percent.ts — Width of a bar as a percentage of the largest value, between 0 and 100
src/app/(staff)/pipelines/_lib/branch-label.test.ts — Tests for branchLabel
src/app/(staff)/pipelines/_lib/branch-label.ts — A short description of a stage's branches, for the builder
src/app/(staff)/pipelines/_lib/build-stage-input.test.ts — Tests for buildStageInput
src/app/(staff)/pipelines/_lib/build-stage-input.ts — Builds the stage input for a server action from stage form values
src/app/(staff)/pipelines/_lib/form-choice-label.ts — A form's name, status and last change in the stage picker
src/app/(staff)/pipelines/_lib/kept-settings-for.test.ts — Tests for keptSettingsFor
src/app/(staff)/pipelines/_lib/kept-settings-for.ts — The settings a saved stage keeps
src/app/(staff)/pipelines/_lib/kept-settings-of.ts — The settings of a stage that are not its checklist or branches
src/app/(staff)/pipelines/_lib/later-stage-options.test.ts — Tests for laterStageOptions
src/app/(staff)/pipelines/_lib/later-stage-options.ts — The stages a branch can point at: every stage after the given position
src/app/(staff)/pipelines/_lib/parse-id-list.test.ts — Tests for parseIdList
src/app/(staff)/pipelines/_lib/parse-id-list.ts — Reads a JSON list of ids from a form field
src/app/(staff)/pipelines/_lib/parse-kept-settings.test.ts — Tests for parseKeptSettings
src/app/(staff)/pipelines/_lib/parse-kept-settings.ts — Reads the kept settings the builder form carries back
src/app/(staff)/pipelines/_lib/stage-type-labels.test.ts — Tests for stageTypeLabel
src/app/(staff)/pipelines/_lib/stage-type-labels.ts — Stage types a pipeline stage can take, in the order the builder offers them

## src/app/(staff)/pipelines/actions
src/app/(staff)/pipelines/actions/archive-pipeline-action.ts — Server action that archives a pipeline
src/app/(staff)/pipelines/actions/create-pipeline-action.ts — Creates a pipeline with an empty draft version 1
src/app/(staff)/pipelines/actions/duplicate-pipeline-action.ts — Server action that duplicates a pipeline as '<name> (copy)'
src/app/(staff)/pipelines/actions/move-stage-action.ts — Saves a new stage order for a draft
src/app/(staff)/pipelines/actions/open-draft-action.ts — Opens a new draft version, copied from the latest published one
src/app/(staff)/pipelines/actions/publish-pipeline-action.ts — Publishes the draft
src/app/(staff)/pipelines/actions/remove-stage-action.ts — Removes a stage from the draft
src/app/(staff)/pipelines/actions/save-stage-action.ts — Adds a stage to the draft, or saves changes to an existing draft stage
src/app/(staff)/pipelines/actions/unarchive-pipeline-action.ts — Server action that unarchives a pipeline

## src/app/(staff)/services
src/app/(staff)/services/page.test.tsx — Tests that Clear stays in the Archived view
src/app/(staff)/services/page.tsx — Services page, limited to the header company; ?assign=owner opens the client owner dialog; every view pages the matching services (by company, then name, unless a column sort is picked) and loads the full rows of just that page

## src/app/(staff)/services/_components
src/app/(staff)/services/_components/AssignClientOwnerDialog.test.tsx — Tests that the owner dialog states the client-wide scope before the field
src/app/(staff)/services/_components/AssignClientOwnerDialog.tsx — The Assign client owner dialog on the Services list; closing returns to the same list
src/app/(staff)/services/_components/AssignClientOwnerForm.tsx — Owner picker for a service's client, with its client-wide scope stated above the field
src/app/(staff)/services/_components/AssignServiceDialog.tsx — The "Add service" button and its dialog; with fixedCompany the company is filled in
src/app/(staff)/services/_components/AssignServiceForm.tsx — Picks a client (or shows the fixed one) and a service variant, then starts the service
src/app/(staff)/services/_components/EndServiceForm.tsx — Form that ends a client service
src/app/(staff)/services/_components/RosterBillingCell.tsx — Billing cell as plain ink text
src/app/(staff)/services/_components/RosterWarningsCell.test.tsx — Tests for the Assign client owner link beside No owner
src/app/(staff)/services/_components/RosterWarningsCell.tsx — Warnings cell of the services roster
src/app/(staff)/services/_components/ServiceCycles.tsx — One line per cycle period: how many deadlines it holds and how many are still open
src/app/(staff)/services/_components/ServiceDetail.tsx — Detail of one client service: parameters, cycles and rules
src/app/(staff)/services/_components/ServiceDrawerBody.tsx — Body of the service drawer that loads and shows the detail
src/app/(staff)/services/_components/ServiceDrawerFrame.tsx — The service drawer
src/app/(staff)/services/_components/ServiceNextDeadlines.tsx — The next open deadlines of the service, by rule name
src/app/(staff)/services/_components/ServiceNextDeadlines.test.tsx — Tests that a deadline shows its rule's name, never its stored key
src/app/(staff)/services/_components/ServiceParameterForm.tsx — A parameter field with its label, required flag and the value saved for this service ("" when none)
src/app/(staff)/services/_components/ServicesFamilyChips.tsx — family filter chips
src/app/(staff)/services/_components/ServicesSwitches.tsx — Status tabs with counts (Active, Paused, Ended, All); in the Archived view, a chip that names it and leads back
src/app/(staff)/services/_components/ServicesTable.test.tsx — Tests the No owner link, the archived empty words and the column widths
src/app/(staff)/services/_components/ServicesTable.tsx — Services table; the "…" Archived menu sits beside Columns

## src/app/(staff)/services/_lib
src/app/(staff)/services/_lib/applicability-view.ts — The word and colour for a rule's applicability on one service
src/app/(staff)/services/_lib/day-date.ts — day key to UTC date
src/app/(staff)/services/_lib/enum-options.ts — The ENUM choices of a parameter live in its validation JSON as { options: [...] }
src/app/(staff)/services/_lib/first-search-text.ts — The first value of a search param, trimmed and cut to max characters; undefined when blank
src/app/(staff)/services/_lib/group-service-cycles.test.ts — Tests for groupServiceCycles
src/app/(staff)/services/_lib/group-service-cycles.ts — Groups a service's deadlines by cycle period, earliest period first
src/app/(staff)/services/_lib/service-filter-labels.test.ts — Tests for serviceFilterLabels
src/app/(staff)/services/_lib/service-filter-labels.ts — The paused, ended or all status and the family that narrow the services list, in plain words, for the empty list
src/app/(staff)/services/_lib/service-status-view.test.ts — Tests for service status view
src/app/(staff)/services/_lib/service-status.ts — The word and colour for a service's status
src/app/(staff)/services/_lib/services-href.ts — The /services address with some values changed
src/app/(staff)/services/_lib/services-search.test.ts — Tests for services search
src/app/(staff)/services/_lib/services-search.ts — Reads the services address
src/app/(staff)/services/_lib/status-view.ts — Type for a status label and pill tone
src/app/(staff)/services/_lib/to-field-definitions.test.ts — Tests for toFieldDefinitions
src/app/(staff)/services/_lib/to-field-definitions.ts — The parameter fields a form needs, from the rule's definitions
src/app/(staff)/services/_lib/to-service-table-row.test.ts — test
src/app/(staff)/services/_lib/to-service-table-row.ts — formats a service row (short company name, cadence, next deadline) and the owner dialog link

## src/app/(staff)/services/actions
src/app/(staff)/services/actions/assign-client-owner-action.ts — Saves the Assign client owner dialog: sets the owner of the service's client
src/app/(staff)/services/actions/assign-service-action.ts — Starts a service from a variant, then generates its cycles and deadlines
src/app/(staff)/services/actions/convert-parameter-value.ts — Reads one trimmed form value as its parameter type; undefined when it cannot be read
src/app/(staff)/services/actions/end-service-action.ts — Ends a service on a date
src/app/(staff)/services/actions/read-parameter-values.test.ts — Tests for readParameterValues
src/app/(staff)/services/actions/read-parameter-values.ts — Converts the "param:<key>" fields of the parameter form to typed values
src/app/(staff)/services/actions/update-service-parameters-action.ts — Saves the filled-in parameters of one rule, then regenerates cycles so a rule that became applicable adds its deadlines

## src/app/(staff)/setup/calendar
src/app/(staff)/setup/calendar/page.tsx — Business calendar page; calendar picker only when more than one calendar

## src/app/(staff)/setup/calendar/_components
src/app/(staff)/setup/calendar/_components/AddCalendarDialog.tsx — Opens the add-calendar form
src/app/(staff)/setup/calendar/_components/AddCalendarForm.tsx — Creates a Singapore business calendar and opens it
src/app/(staff)/setup/calendar/_components/AddHolidayDialog.tsx — Opens the add-holiday form
src/app/(staff)/setup/calendar/_components/AddHolidayForm.tsx — A manual holiday: a Singapore calendar day, a name and an optional note
src/app/(staff)/setup/calendar/_components/CalendarPicker.tsx — Switches between business calendars
src/app/(staff)/setup/calendar/_components/HolidayList.tsx — Named holidays card; other years as a link line under the list
src/app/(staff)/setup/calendar/_components/HolidayRow.tsx — One holiday: its name, its day, where it came from, and a remove control
src/app/(staff)/setup/calendar/_components/ImportHolidaysButton.tsx — Loads the built-in Singapore public holiday list into the calendar and reports the result
src/app/(staff)/setup/calendar/_components/PublicHolidayCard.tsx — Where the public holidays come from, and how many this calendar holds from that list
src/app/(staff)/setup/calendar/_components/RemoveHolidayButton.tsx — Button that removes a manual holiday, after a confirmation dialog
src/app/(staff)/setup/calendar/_components/WeekendDaysCard.tsx — Weekend-day chips with an explicit Save that confirms how many open deadlines will move, and saves exactly the days counted
src/app/(staff)/setup/calendar/_components/YearChips.tsx — "Other years" links under the holiday list
src/app/(staff)/setup/calendar/_components/WeekendDaysCard.test.tsx — Test: chips save nothing until the confirmed Save; a chip changed during the count is not saved

## src/app/(staff)/setup/calendar/_lib
src/app/(staff)/setup/calendar/_lib/calendar-href.test.ts — Tests for calendarHref
src/app/(staff)/setup/calendar/_lib/calendar-href.ts — Link to the calendar screen for one calendar, optionally on one holiday year
src/app/(staff)/setup/calendar/_lib/group-holidays-by-year.test.ts — Tests for groupHolidaysByYear
src/app/(staff)/setup/calendar/_lib/group-holidays-by-year.ts — Holidays grouped by calendar year, earliest year first, each year in date order
src/app/(staff)/setup/calendar/_lib/holiday-day-label.test.ts — Tests for holidayDayLabel
src/app/(staff)/setup/calendar/_lib/holiday-day-label.ts — "9 Aug 2026" (no weekday)
src/app/(staff)/setup/calendar/_lib/parse-weekend-days.test.ts — Tests for parseWeekendDays
src/app/(staff)/setup/calendar/_lib/parse-weekend-days.ts — Chip values back to weekday numbers: whole numbers 0 to 6, unique and sorted
src/app/(staff)/setup/calendar/_lib/pick-holiday-year.test.ts — Tests for pickHolidayYear
src/app/(staff)/setup/calendar/_lib/pick-holiday-year.ts — The year to show
src/app/(staff)/setup/calendar/_lib/weekend-day-options.ts — Weekday chips, Monday first
src/app/(staff)/setup/calendar/_lib/weekend-move-text.ts — The confirmation sentence for how many open deadlines will move
src/app/(staff)/setup/calendar/_lib/weekend-move-text.test.ts — Test: the confirmation sentence for none, one and many

## src/app/(staff)/setup/calendar/actions
src/app/(staff)/setup/calendar/actions/add-holiday-action.ts — Adds a manual holiday to a calendar
src/app/(staff)/setup/calendar/actions/calendar-result.ts — What the calendar actions that report back return: id is set when a calendar is created, message is a short result line
src/app/(staff)/setup/calendar/actions/create-calendar-action.ts — Creates a Singapore business calendar and returns its id so the screen can open it
src/app/(staff)/setup/calendar/actions/import-public-holidays-action.ts — Loads the Singapore public holidays into a calendar
src/app/(staff)/setup/calendar/actions/remove-holiday-action.ts — Removes a holiday from a calendar
src/app/(staff)/setup/calendar/actions/update-weekend-days-action.ts — Saves the weekend days of a calendar
src/app/(staff)/setup/calendar/actions/preview-weekend-days-action.ts — Server action: how many open deadlines a weekend-day change would move

## src/app/(staff)/setup/catalog
src/app/(staff)/setup/catalog/page.tsx — Service catalog: families with their variants, scope of work and default fees, with a search over families and variants

## src/app/(staff)/setup/catalog/_components
src/app/(staff)/setup/catalog/_components/ArchiveButton.tsx — Button that archives a family or variant, after a confirmation dialog
src/app/(staff)/setup/catalog/_components/AttachRuleForm.tsx — Form that attaches a deadline rule to a variant with parameter defaults
src/app/(staff)/setup/catalog/_components/DetachRuleButton.tsx — Button that detaches a rule from a variant
src/app/(staff)/setup/catalog/_components/FamilyForm.tsx — Form to create or edit a service family
src/app/(staff)/setup/catalog/_components/FamilyFormDialog.tsx — Family form dialog; the trigger can be the family name (asTitle)
src/app/(staff)/setup/catalog/_components/FamilySection.tsx — Service family card: Add variant and Archive in the header, name opens Edit family
src/app/(staff)/setup/catalog/_components/FeeTemplateDialog.tsx — variant default fees dialog
src/app/(staff)/setup/catalog/_components/FeeTemplateForm.tsx — add or change a default fee, with tiers
src/app/(staff)/setup/catalog/_components/ParameterField.tsx — One parameter default input, shaped by the parameter type
src/app/(staff)/setup/catalog/_components/VariantForm.tsx — Form to create or edit a service variant
src/app/(staff)/setup/catalog/_components/VariantFormDialog.tsx — Variant form dialog; an Edit dialog also holds extras (rules, fee, archive)
src/app/(staff)/setup/catalog/_components/VariantRow.tsx — Variant row with Edit wording (its scope of work section, else the list) and Edit; rules, fee and archive sit inside Edit
src/app/(staff)/setup/catalog/_components/VariantRulesDialog.tsx — Dialog listing and managing the rules attached to a variant
src/app/(staff)/setup/catalog/_components/VariantRow.test.tsx — Test: Edit wording opens the scope of work section

## src/app/(staff)/setup/catalog/_lib
src/app/(staff)/setup/catalog/_lib/cadence-label.test.ts — Tests for cadenceLabel
src/app/(staff)/setup/catalog/_lib/cadence-label.ts — Cadence as the catalog shows it
src/app/(staff)/setup/catalog/_lib/filter-families-by-search.ts — the service families matching a search on family or variant name, code or description
src/app/(staff)/setup/catalog/_lib/filter-families-by-search.test.ts — Test: the catalog search
src/app/(staff)/setup/catalog/_lib/default-fee-text.test.ts — test
src/app/(staff)/setup/catalog/_lib/default-fee-text.ts — default fee text for a variant
src/app/(staff)/setup/catalog/_lib/describe-rule-defaults.test.ts — Tests for describeRuleDefaults
src/app/(staff)/setup/catalog/_lib/describe-rule-defaults.ts — One line for a rule link: whether it starts enabled, and its parameter defaults
src/app/(staff)/setup/catalog/_lib/enum-options.test.ts — Tests for enumOptions
src/app/(staff)/setup/catalog/_lib/enum-options.ts — The options of an ENUM parameter, read from its stored validation JSON
src/app/(staff)/setup/catalog/_lib/list-attachable-rules.ts — Lists the published rules that can be attached, with their parameters
src/app/(staff)/setup/catalog/_lib/monitoring-label.test.ts — Tests for monitoringLabel
src/app/(staff)/setup/catalog/_lib/monitoring-label.ts — Monitoring profile as a checkbox label
src/app/(staff)/setup/catalog/_lib/option-lists.ts — Choices the catalog forms offer
src/app/(staff)/setup/catalog/_lib/parse-parameter-defaults.test.ts — Tests for parseParameterDefaults
src/app/(staff)/setup/catalog/_lib/parse-parameter-defaults.ts — Turns the raw attach-form fields into typed parameter defaults
src/app/(staff)/setup/catalog/_lib/read-display-order.test.ts — Tests for readDisplayOrder
src/app/(staff)/setup/catalog/_lib/read-display-order.ts — Display order from a form field
src/app/(staff)/setup/catalog/_lib/read-parameter-fields.test.ts — Tests for readParameterFields
src/app/(staff)/setup/catalog/_lib/read-parameter-fields.ts — The raw values of the parameter fields in an attach form, keyed by parameter key
src/app/(staff)/setup/catalog/_lib/typed-parameter-value.test.ts — Tests for typedParameterValue
src/app/(staff)/setup/catalog/_lib/typed-parameter-value.ts — One parameter default as a typed value

## src/app/(staff)/setup/catalog/actions
src/app/(staff)/setup/catalog/actions/archive-family-action.ts — Archives a family
src/app/(staff)/setup/catalog/actions/archive-variant-action.ts — Archives a variant
src/app/(staff)/setup/catalog/actions/attach-rule-action.ts — Attaches a deadline rule to a variant with the parameter defaults typed in the form
src/app/(staff)/setup/catalog/actions/detach-rule-action.ts — Detaches a rule from a variant
src/app/(staff)/setup/catalog/actions/save-family-action.ts — Creates a service family, or updates it when the form carries a familyId
src/app/(staff)/setup/catalog/actions/save-fee-template-action.ts — save default fee action
src/app/(staff)/setup/catalog/actions/save-variant-action.ts — Creates a variant under a family, or updates it when the form carries a variantId

## src/app/(staff)/setup/rules
src/app/(staff)/setup/rules/page.tsx — Deadline rules: the rules table and the new-rule button; the due rule is described from the stored milestones
src/app/(staff)/setup/rules/page.test.tsx — Test: the rules list describes a from-scratch rule in plain words, never its code; an edited AGM rule loses the preset's sentence

## src/app/(staff)/setup/rules/[id]
src/app/(staff)/setup/rules/[id]/page.tsx — One deadline rule: its summary, version history, the open draft or the published milestones, and Preview dates

## src/app/(staff)/setup/rules/_components
src/app/(staff)/setup/rules/_components/CurrentMilestonesCard.tsx — The milestones of the published version
src/app/(staff)/setup/rules/_components/DraftEditor.tsx — Editor for a rule draft: parameters, recurrence and milestones
src/app/(staff)/setup/rules/_components/FormErrorList.tsx — Shows the form error and field errors not shown beside a field
src/app/(staff)/setup/rules/_components/InlineErrors.tsx — Messages for one field or one milestone
src/app/(staff)/setup/rules/_components/MilestoneEditor.tsx — Editor for one milestone of a rule draft
src/app/(staff)/setup/rules/_components/MilestoneExpressionField.tsx — The date rule of one milestone: simple fields, or JSON for rules the simple fields cannot show
src/app/(staff)/setup/rules/_components/MilestoneSimpleFields.tsx — Simple (non-expression) date fields of a milestone
src/app/(staff)/setup/rules/_components/NewRuleButton.tsx — Opens the New rule dialog
src/app/(staff)/setup/rules/_components/NewRuleForm.tsx — Form to start a rule from a preset or from scratch
src/app/(staff)/setup/rules/_components/NewRuleScratchFields.tsx — The fields for a rule built from scratch
src/app/(staff)/setup/rules/_components/ParameterEditor.tsx — The parameter list of the draft, with an add button
src/app/(staff)/setup/rules/_components/ParameterRow.tsx — One parameter of the rule: a value the person supplies when the rule is applied
src/app/(staff)/setup/rules/_components/PreviewDatesCard.tsx — Card that previews computed deadline dates for a draft
src/app/(staff)/setup/rules/_components/PreviewResults.tsx — The dates the preview produced, one block per cycle
src/app/(staff)/setup/rules/_components/PublishRuleButton.tsx — Button that publishes a rule draft
src/app/(staff)/setup/rules/_components/RecurrenceFields.tsx — How often the rule repeats
src/app/(staff)/setup/rules/_components/RuleDetail.tsx — right-hand rule detail card: authority, due date, how often, applies to, with Edit and Preview impact (facts from the published version)
src/app/(staff)/setup/rules/_components/RuleList.tsx — left rule list with published and draft pills
src/app/(staff)/setup/rules/_components/RulePageBody.tsx — Body of the rule page: published version, draft and history (facts from the published version)
src/app/(staff)/setup/rules/_components/RulePageBody.test.tsx — Test: the rule facts show the published version, and no rule code
src/app/(staff)/setup/rules/_components/RuleSummaryCard.tsx — The facts about a rule that do not change with each draft
src/app/(staff)/setup/rules/_components/StartDraftButton.tsx — Opens a draft of the published version so it can be edited
src/app/(staff)/setup/rules/_components/VersionHistoryCard.tsx — Every version of the rule, newest first

## src/app/(staff)/setup/rules/_lib
src/app/(staff)/setup/rules/_lib/build-draft-definition.test.ts — Tests for buildDraftDefinition
src/app/(staff)/setup/rules/_lib/build-draft-definition.ts — Builds the stored rule definition from editor draft inputs
src/app/(staff)/setup/rules/_lib/build-new-rule-definition.test.ts — Tests for buildNewRuleDefinition
src/app/(staff)/setup/rules/_lib/build-new-rule-definition.ts — The definition for a rule created from scratch: one milestone, no parameters
src/app/(staff)/setup/rules/_lib/build-recurrence.test.ts — Tests for buildRecurrence
src/app/(staff)/setup/rules/_lib/build-recurrence.ts — The stored recurrence for a draft
src/app/(staff)/setup/rules/_lib/build-simple-expression.test.ts — Tests for buildSimpleExpression
src/app/(staff)/setup/rules/_lib/build-simple-expression.ts — The stored date rule for the simple fields, or null when a number is missing or out of range
src/app/(staff)/setup/rules/_lib/describe-applicability.test.ts — Tests for describeApplicability
src/app/(staff)/setup/rules/_lib/describe-applicability.ts — Who a rule applies to
src/app/(staff)/setup/rules/_lib/describe-expression.test.ts — Tests for describeExpression, including the period end
src/app/(staff)/setup/rules/_lib/describe-expression.ts — A plain sentence for a stored date rule, for read-only views (a preset's period end reads as "Period end")
src/app/(staff)/setup/rules/_lib/describe-recurrence.ts — A short label such as "Annually" or "Every 3 months"
src/app/(staff)/setup/rules/_lib/errors-under.test.ts — Tests for errorsUnder
src/app/(staff)/setup/rules/_lib/errors-under.ts — The messages for field keys that start with the prefix
src/app/(staff)/setup/rules/_lib/format-preview-occurrences.test.ts — Tests for formatPreviewOccurrences
src/app/(staff)/setup/rules/_lib/format-preview-occurrences.ts — Engine output as plain display text, one entry per cycle
src/app/(staff)/setup/rules/_lib/is-whole-in-range.ts — True for a stored whole number within [min, max]
src/app/(staff)/setup/rules/_lib/milestone-draft-from-stored.test.ts — Tests for milestoneDraftFromStored
src/app/(staff)/setup/rules/_lib/milestone-draft-from-stored.ts — Turns a stored milestone into an editor draft
src/app/(staff)/setup/rules/_lib/milestone-draft.ts — Types for a milestone draft in the editor
src/app/(staff)/setup/rules/_lib/milestone-options.ts — Select options for milestone type, business-day mode and expression mode
src/app/(staff)/setup/rules/_lib/milestone-to-definition.test.ts — Tests for milestoneToDefinition
src/app/(staff)/setup/rules/_lib/milestone-to-definition.ts — One milestone in the stored definition shape
src/app/(staff)/setup/rules/_lib/new-milestone-draft.ts — A blank milestone: statutory, on a day of the month, not adjusted for business days
src/app/(staff)/setup/rules/_lib/new-parameter-draft.ts — Creates an empty parameter draft
src/app/(staff)/setup/rules/_lib/new-rule-values.ts — What the New rule form sends for a rule built from scratch
src/app/(staff)/setup/rules/_lib/parameter-draft-from-stored.test.ts — Tests for parameter drafts
src/app/(staff)/setup/rules/_lib/parameter-draft-from-stored.ts — The editor draft for a stored parameter
src/app/(staff)/setup/rules/_lib/parameter-draft.ts — Types and type options for a parameter draft
src/app/(staff)/setup/rules/_lib/parameter-to-definition.ts — One parameter in the stored definition shape
src/app/(staff)/setup/rules/_lib/parse-expression-json.ts — Parses the JSON editor text
src/app/(staff)/setup/rules/_lib/parse-whole-number.test.ts — Tests for parseWholeNumber
src/app/(staff)/setup/rules/_lib/parse-whole-number.ts — A whole number from typed text, or null when it is not a whole number within [min, max]
src/app/(staff)/setup/rules/_lib/plain-rule-of.test.ts — Tests for plainRuleOf
src/app/(staff)/setup/rules/_lib/plain-rule-of.ts — The plain sentence for a rule's dates: the preset's while its milestones are unedited, else described from the stored milestones
src/app/(staff)/setup/rules/_lib/pick-option.ts — The option whose value matches the raw text, or the fallback when none does
src/app/(staff)/setup/rules/_lib/preset-round-trip.test.ts — Tests for draft editor round trip
src/app/(staff)/setup/rules/_lib/preview-cycle.ts — Types for the previewed cycles and milestone dates
src/app/(staff)/setup/rules/_lib/recurrence-draft-of.test.ts — Tests for recurrenceDraftOf
src/app/(staff)/setup/rules/_lib/recurrence-draft-of.ts — The editor draft for a stored recurrence
src/app/(staff)/setup/rules/_lib/recurrence-draft.ts — Types and kind options for a recurrence draft
src/app/(staff)/setup/rules/_lib/rule-authority.test.ts — Tests for ruleAuthority
src/app/(staff)/setup/rules/_lib/rule-authority.ts — The authority of a rule, from its reviewed preset; PresetSummary also carries the preset's milestones
src/app/(staff)/setup/rules/_lib/rule-list-row.ts — One row of the deadline rules list, as plain data for the client table (the due rule is never the code)
src/app/(staff)/setup/rules/_lib/simple-expression-draft.ts — Text as typed
src/app/(staff)/setup/rules/_lib/simple-expression-from.test.ts — Tests for simpleExpressionFrom
src/app/(staff)/setup/rules/_lib/simple-expression-from.ts — The simple fields that show a stored date rule exactly
src/app/(staff)/setup/rules/_lib/simple-source-from.ts — The simple source a stored date source maps to, or null when the simple fields cannot show it
src/app/(staff)/setup/rules/_lib/switch-expression-mode.test.ts — Tests for switchExpressionMode
src/app/(staff)/setup/rules/_lib/switch-expression-mode.ts — Moves a milestone between the simple fields and the JSON editor, keeping the rule where it can
src/app/(staff)/setup/rules/_lib/to-date-source.ts — The stored date source for a simple source choice
src/app/(staff)/setup/rules/_lib/to-preset-summaries.ts — The reviewed presets as the plain fields (with milestones) the pages and forms need
src/app/(staff)/setup/rules/_lib/use-milestone-drafts.ts — The milestone rows in the draft editor: add, change and remove, keeping the order
src/app/(staff)/setup/rules/_lib/use-parameter-drafts.ts — The parameter rows in the draft editor: add, change and remove, keeping the order

## src/app/(staff)/setup/rules/actions
src/app/(staff)/setup/rules/actions/create-rule-action.ts — Creates a rule from scratch, or stages a reviewed preset as the rule's draft, then opens the rule
src/app/(staff)/setup/rules/actions/parse-definition-json.test.ts — Tests for parseDefinitionJson
src/app/(staff)/setup/rules/actions/parse-definition-json.ts — The definition the draft editor sent as JSON
src/app/(staff)/setup/rules/actions/preview-rule-action.ts — Runs the date engine on sample inputs
src/app/(staff)/setup/rules/actions/publish-rule-action.ts — Publishes the open draft as the rule's next version
src/app/(staff)/setup/rules/actions/read-new-rule-values.test.ts — Tests for readNewRuleValues
src/app/(staff)/setup/rules/actions/read-new-rule-values.ts — Reads the New rule form
src/app/(staff)/setup/rules/actions/read-preview-sample.test.ts — Tests for readPreviewSample
src/app/(staff)/setup/rules/actions/read-preview-sample.ts — The sample inputs for Preview dates
src/app/(staff)/setup/rules/actions/revalidate-rules.ts — Refreshes the rules list and, when given, one rule's page
src/app/(staff)/setup/rules/actions/rule-id-from-result.test.ts — Tests for ruleIdFromResult
src/app/(staff)/setup/rules/actions/rule-id-from-result.ts — The rule id from a service result
src/app/(staff)/setup/rules/actions/start-draft-action.ts — Opens a draft of a rule by copying its published version
src/app/(staff)/setup/rules/actions/update-draft-action.ts — Saves the open draft
src/app/(staff)/setup/rules/actions/code-conflict.ts — Builds the code-field error result

## src/app/(staff)/setup/_components
src/app/(staff)/setup/_components/TableTools.tsx — toolbar with left slot and Columns chooser

## src/app/(staff)/tasks
src/app/(staff)/setup/ssic/_components/SsicArchiveButton.test.tsx — Tests for SsicArchiveButton
src/app/(staff)/setup/ssic/_components/SsicArchiveButton.tsx — Archive or Restore button for one SSIC code
src/app/(staff)/setup/ssic/_components/SsicForm.test.tsx — Tests for SsicForm
src/app/(staff)/setup/ssic/_components/SsicForm.tsx — Add or edit an SSIC code (code and description)
src/app/(staff)/setup/ssic/_components/SsicFormDialog.tsx — Dialog (with its button) holding the SSIC code form
src/app/(staff)/setup/ssic/_components/SsicImportDialog.tsx — Import CSV button and dialog for the SSIC list
src/app/(staff)/setup/ssic/_components/SsicImportForm.test.tsx — Tests for SsicImportForm
src/app/(staff)/setup/ssic/_components/SsicImportForm.tsx — CSV file form that loads SSIC codes and shows what changed
src/app/(staff)/setup/ssic/_components/SsicTable.test.tsx — Tests for SsicTable
src/app/(staff)/setup/ssic/_components/SsicTable.tsx — Table of SSIC codes with Edit and Archive or Restore
src/app/(staff)/setup/ssic/actions/archive-ssic-action.ts — Server action: archives an SSIC code
src/app/(staff)/setup/ssic/actions/import-ssic-csv-action.ts — Server action: imports SSIC codes from an uploaded CSV file
src/app/(staff)/setup/ssic/actions/restore-ssic-action.ts — Server action: restores an archived SSIC code
src/app/(staff)/setup/ssic/actions/save-ssic-action.ts — Server action: adds or changes an SSIC code
src/app/(staff)/setup/ssic/page.test.tsx — Tests for page
src/app/(staff)/setup/ssic/page.tsx — SSIC codes: the workspace's list of activity codes with search, add, edit, archive and CSV import
src/app/(staff)/tasks/page.tsx — Tasks page; board toolbar has only chips, the view switch and the "…" menu

## src/app/(staff)/tasks/[id]
src/app/(staff)/tasks/[id]/page.tsx — Task detail page: stages, checklist, status and editing

## src/app/(staff)/tasks/[id]/_components
src/app/(staff)/tasks/[id]/_components/CancelTaskButton.tsx — Cancel task: asks for a reason in a confirmation first
src/app/(staff)/tasks/[id]/_components/ChecklistTick.tsx — One checklist item with a box (switched off while the task is paused)
src/app/(staff)/tasks/[id]/_components/CompleteStageForm.tsx — Form that completes a task stage with its outcome
src/app/(staff)/tasks/[id]/_components/CompleteStageForm.test.tsx — Tests for the record picker on an E-signing stage
src/app/(staff)/tasks/[id]/_components/CompleteStageNotes.test.tsx — Tests for the complete-stage confirmation text
src/app/(staff)/tasks/[id]/_components/CompleteStageNotes.tsx — Confirmation text before completing a stage: unticked items and last-stage warning
src/app/(staff)/tasks/[id]/_components/CurrentStageCard.test.tsx — Tests for CurrentStageCard: complete button and checklist boxes off while the task is paused
src/app/(staff)/tasks/[id]/_components/CurrentStageCard.tsx — The stage the task is on now: its checklist and the form that completes it
src/app/(staff)/tasks/[id]/_components/EditTaskForm.tsx — Form to edit task title, owner, due date and priority
src/app/(staff)/tasks/[id]/_components/MarkFailedForm.saved.test.tsx — "Mark failed" reports success while its form is still on the page
src/app/(staff)/tasks/[id]/_components/MarkFailedForm.tsx — Mark failed button and small form that asks for the reason
src/app/(staff)/tasks/[id]/_components/StageList.tsx — Every stage of the task in order
src/app/(staff)/tasks/[id]/_components/StageRow.tsx — One stage in the stage list: its place, type, checklist progress and status
src/app/(staff)/tasks/[id]/_components/TaskFailureNote.tsx — Failure reason on a failed task, with Retry
src/app/(staff)/tasks/[id]/_components/TaskStatusActions.test.tsx — Tests that Cancel task and Mark failed sit under More
src/app/(staff)/tasks/[id]/_components/TaskStatusActions.tsx — Buttons to pause, resume, cancel or reopen a task

## src/app/(staff)/tasks/[id]/_lib
src/app/(staff)/tasks/[id]/_lib/allowed-task-actions.test.ts — Tests for allowedTaskActions
src/app/(staff)/tasks/[id]/_lib/allowed-task-actions.ts — The status changes a task in this state can take
src/app/(staff)/tasks/[id]/_lib/find-current-stage.test.ts — Tests for findCurrentStage
src/app/(staff)/tasks/[id]/_lib/find-current-stage.ts — The stage a task is working on: the first one that is not completed or skipped
src/app/(staff)/tasks/[id]/_lib/outcome-for-action-type.test.ts — Tests for outcomeForActionType
src/app/(staff)/tasks/[id]/_lib/outcome-for-action-type.ts — The outcome a stage type produces, or null for a manual stage
src/app/(staff)/tasks/[id]/_lib/outcome-kind.ts — The record a stage outcome links to: a company, a generated document or an e-signing envelope
src/app/(staff)/tasks/[id]/_lib/outcome-label.ts — The name of the outcome shown in the complete-stage form
src/app/(staff)/tasks/[id]/_lib/record-label.ts — The label of the field that takes the linked record ("E-signing envelope ID" only when it has to be typed)
src/app/(staff)/tasks/[id]/_lib/record-label.test.ts — Tests for recordLabel
src/app/(staff)/tasks/[id]/_lib/load-envelope-stage-choices.ts — The E-signing stage's envelope picker, or why the ID is typed, and the link to start an envelope (Cancel returns to the task)
src/app/(staff)/tasks/[id]/_lib/load-envelope-stage-choices.test.ts — Tests for it
src/app/(staff)/tasks/[id]/_lib/envelope-typed-hint.ts — The line under the typed envelope ID, worded by reason
src/app/(staff)/tasks/[id]/_lib/envelope-typed-hint.test.ts — Tests for it
src/app/(staff)/tasks/[id]/_lib/task-detail-types.ts — Types for the task detail and its stages
src/app/(staff)/tasks/[id]/_lib/unticked-labels.test.ts — Tests for untickedLabels
src/app/(staff)/tasks/[id]/_lib/unticked-labels.ts — The labels of the checklist items that are not ticked
src/app/(staff)/tasks/[id]/_lib/with-current-option.test.ts — Tests for withCurrentOption
src/app/(staff)/tasks/[id]/_lib/with-current-option.ts — Adds the current value to a select when the list does not include it, for example a capped list or an inactive member

## src/app/(staff)/tasks/_components
src/app/(staff)/tasks/_components/NewTaskButton.tsx — Create task button and dialog; passes the top-bar company as default, or a fixed company when opened from a company page
src/app/(staff)/tasks/_components/NewTaskForm.test.tsx — Tests that Create task leaves the title optional from both entry points, preselects by id and describes the chosen pipeline
src/app/(staff)/tasks/_components/NewTaskForm.tsx — Create task form with an optional Title, Company (or the fixed one), Pipeline with a summary of what starts, Owner, Due; priority is defaulted
src/app/(staff)/tasks/_components/PipelineSummary.tsx — Under the Pipeline field: its stages in order, what starts now and when anything is sent
src/app/(staff)/tasks/_components/TaskActiveFilters.tsx — Removable chips for active filters, now including Overdue and Waiting on client
src/app/(staff)/tasks/_components/TaskBoard.tsx — Board view: one column per stage, with a card per task
src/app/(staff)/tasks/_components/TaskBoardCard.test.tsx — Tests that a board card is headed by the company, without a repeated title, and marks late work
src/app/(staff)/tasks/_components/TaskBoardCard.tsx — One task on the board, headed by its company
src/app/(staff)/tasks/_components/TaskDrawerBody.test.tsx — Tests the drawer header: a long company name is cut with a hover title, and a late task says Overdue
src/app/(staff)/tasks/_components/TaskDrawerBody.tsx — loads a task into the drawer: header row with title and X, stage list, one action row, failure note
src/app/(staff)/tasks/_components/TaskDrawerFrame.tsx — task drawer shell (Escape or the scrim closes it)
src/app/(staff)/tasks/_components/TaskFilterBar.tsx — "…" filters menu for the task list (Show, Status, Company, Owner; plus search on the board), with a no-JS form
src/app/(staff)/tasks/_components/TaskFilterFields.tsx — Selects inside the filters menu, now including a Show (quick filter) select
src/app/(staff)/tasks/_components/TaskQuickChips.tsx — The four mockup quick chips (All, Owned by me, Due this week, In progress)
src/app/(staff)/tasks/_components/TaskStageSegs.tsx — Stage progress bar, one segment per stage (at most eight)
src/app/(staff)/tasks/_components/TaskTable.tsx — Task list card (search left, "…" filters and Columns right); late tasks show an Overdue pill
src/app/(staff)/tasks/_components/TaskViewToggle.tsx — Switches between the table and the board, keeping every other filter in the URL
src/app/(staff)/tasks/_components/TaskDrawerActions.test.tsx — Test: Open task page is a labelled button; Cancel and Mark failed sit below a divider; no empty More menu

## src/app/(staff)/tasks/_lib
src/app/(staff)/tasks/_lib/build-pipeline-choices.test.ts — Tests for the Create task pipeline choices and the preselected id
src/app/(staff)/tasks/_lib/build-pipeline-choices.ts — Builds the Create task pipeline choices: version, stages, and the created date for same-named copies
src/app/(staff)/tasks/_lib/build-stage-outcome.test.ts — Tests for buildStageOutcome
src/app/(staff)/tasks/_lib/build-stage-outcome.ts — Turns the outcome type and the linked record id from the form into the outcome the service takes
src/app/(staff)/tasks/_lib/clean-id.ts — A trimmed id from the URL, or undefined when it is blank
src/app/(staff)/tasks/_lib/board-column-index.ts — The board column an open task sits in: by its stage name, then by position
src/app/(staff)/tasks/_lib/describe-pipeline-start.test.ts — Tests for describePipelineStart
src/app/(staff)/tasks/_lib/describe-pipeline-start.ts — What Create task starts now and when anything is sent, in plain words
src/app/(staff)/tasks/_lib/group-tasks-for-board.test.ts — Tests for groupTasksForBoard
src/app/(staff)/tasks/_lib/group-tasks-for-board.ts — Open tasks sit in columns named after their current stage, in pipeline order
src/app/(staff)/tasks/_lib/latest-note.test.ts — Tests for latest-note
src/app/(staff)/tasks/_lib/latest-note.ts — The one-line note under a task: failure reason, stage or created text
src/app/(staff)/tasks/_lib/load-pipeline-choices.ts — Loads the pipeline choices both Create task entry points use; none without permission to read pipelines
src/app/(staff)/tasks/_lib/one-of.ts — The value when it is one of the allowed values, otherwise undefined
src/app/(staff)/tasks/_lib/pick-default-pipeline-id.ts — The pipeline version Create task starts on, picked by id
src/app/(staff)/tasks/_lib/pipeline-choice.ts — Types for the pipeline choices of Create task
src/app/(staff)/tasks/_lib/read-task-list-filters.test.ts — Tests for readTaskListFilters
src/app/(staff)/tasks/_lib/read-task-list-filters.ts — Reads task list filters from URL search params
src/app/(staff)/tasks/_lib/stage-status-view.test.ts — Tests for stageStatusView
src/app/(staff)/tasks/_lib/stage-status-view.ts — Label and pill tone for a stage status (NOT_STARTED, WAITING, ...)
src/app/(staff)/tasks/_lib/task-drawer-href.ts — builds the `?task=` link
src/app/(staff)/tasks/_lib/task-filter-href.test.ts — Tests for buildTaskListHref
src/app/(staff)/tasks/_lib/task-filter-href.ts — The /tasks link for a set of filters
src/app/(staff)/tasks/_lib/task-filter-labels.test.ts — Tests for taskFilterLabels
src/app/(staff)/tasks/_lib/task-filter-labels.ts — Every task filter that is on, in plain words, for the empty list
src/app/(staff)/tasks/_lib/task-status-view.test.ts — Tests for taskStatusView
src/app/(staff)/tasks/_lib/task-status-view.ts — Label and pill tone for a task status (NOT_STARTED, IN_PROGRESS, ...)
src/app/(staff)/tasks/_lib/to-task-view.test.ts — Tests for toTaskView
src/app/(staff)/tasks/_lib/to-task-view.ts — What the task table and board show for one task, including whether it is late and its stage count

## src/app/(staff)/tasks/actions
src/app/(staff)/tasks/actions/cancel-task-action.ts — Cancels a task with the typed reason
src/app/(staff)/tasks/actions/complete-task-stage-action.ts — Completes one stage with its outcome (when the stage type has one) and any notes
src/app/(staff)/tasks/actions/create-task-action.ts — Creates a task from the Create task dialog, with a company or an explicit no-company choice; the title may be empty
src/app/(staff)/tasks/actions/is-status-change.ts — Type guard for a valid task status change name
src/app/(staff)/tasks/actions/mark-task-failed-action.ts — Server action that marks a task failed with a reason
src/app/(staff)/tasks/actions/set-task-status-action.ts — Pauses, resumes, completes, marks waiting on the client, retries or reopens a task (cancel has its own action because it needs a reason)
src/app/(staff)/tasks/actions/task-status-changes.ts — Map of task status change names to their service calls
src/app/(staff)/tasks/actions/tick-checklist-action.ts — Ticks or unticks one checklist item of a stage
src/app/(staff)/tasks/actions/update-task-action.ts — Saves the details form of a task

## src/app/(staff)/preview
src/app/(staff)/preview/page.tsx — "Client link on a phone" page
src/app/(staff)/pipelines/_components/AddStageChips.tsx — The "Add a stage" chips on the pipelines list page
src/app/(staff)/pipelines/_components/PipelineBuilder.tsx — Builder card plus stage chips on the pipelines list page
src/app/(staff)/pipelines/_components/PipelineCardMenu.tsx — Per-card "…" menu: Open, Duplicate, Archive
src/app/(staff)/pipelines/_components/PublishVersionButton.test.tsx — Tests for the Publish version button
src/app/(staff)/pipelines/_components/PublishVersionButton.tsx — Publish on a draft: confirms first, and is off with no stages
src/app/(staff)/pipelines/_components/ArchivePipelineButton.test.tsx — Tests for ArchivePipelineButton
src/app/(staff)/pipelines/_components/ArchivePipelineButton.tsx — Archive for one named pipeline: asks first, then a "Pipeline archived" toast
src/app/(staff)/pipelines/_components/ArchivedPipelineList.test.tsx — Tests the Archived pill on each archived pipeline
src/app/(staff)/pipelines/_components/DuplicatePipelineButton.test.tsx — Tests for DuplicatePipelineButton
src/app/(staff)/pipelines/_components/DuplicatePipelineButton.tsx — Duplicate for one named pipeline: asks first, then a "Copy created" toast
src/app/(staff)/pipelines/_components/PipelineCard.test.tsx — Tests the task count wording on a pipeline card
src/app/(staff)/pipelines/_lib/parse-limit-days.ts — Reads and validates a stage's time limit in days
src/app/(staff)/pipelines/_lib/parse-limit-days.test.ts — Tests for the stage time limit parser
src/app/(staff)/pipelines/_lib/stage-chart-line.ts — Chart line text: average days and the stage limit
src/app/(staff)/pipelines/_lib/stage-chart-line.test.ts — Tests for the chart line text
src/app/(staff)/pipelines/actions/add-stage-chip-action.ts — Adds a stage from a chip, opening a draft first when none exists
src/app/(staff)/setup/rules/_components/PreviewImpactButton.tsx — Preview impact modal listing open deadlines a rule change would recalculate
src/app/(staff)/setup/rules/_components/ImpactRow.tsx — One impact row
src/app/(staff)/setup/rules/_components/rule-wording.test.tsx — Test: no rule codes on screen, "How often", and the draft pill
src/app/(staff)/setup/rules/_lib/to-impact-rows.ts — Text for the rule impact rows
src/app/(staff)/setup/rules/_lib/to-impact-rows.test.ts — Tests for the impact rows
src/app/(staff)/tasks/[id]/_lib/can-mark-failed.ts — Whether a task can be marked failed
src/app/(staff)/tasks/_lib/board-column-label.ts — Label of a task board column (stage name when shared, else "Stage n")
src/app/(staff)/tasks/_lib/custom-task-title.test.ts — Tests which task titles are the filled-in ones
src/app/(staff)/tasks/_lib/custom-task-title.ts — A task's own title, or nothing when it was filled in from the pipeline and company
src/app/(staff)/tasks/_lib/pick-board-pipeline.test.ts — Tests for it
src/app/(staff)/tasks/_lib/pick-board-pipeline.ts — Picks the pipeline the board shows and lists the options
src/app/(staff)/tasks/_lib/task-board-pipeline-href.test.ts — Link and filter tests
src/app/(staff)/tasks/_lib/drawer-note.test.ts — Tests for it
src/app/(staff)/tasks/_lib/drawer-note.ts — Drawer line that gives the reason, not the status again
src/app/(staff)/tasks/_lib/is-quick-chip-status.test.ts — Tests for is-quick-chip-status
src/app/(staff)/tasks/_lib/is-quick-chip-status.ts — True when the status filter is just what a quick chip shows as on (the "In progress" chip), so it needs no second removable chip
src/app/(staff)/tasks/_lib/task-quick-chips.ts — The quick filter chips above the list (the other two quick filters live in the "..." filters menu)
src/app/(staff)/services/_components/EditServiceDialog.tsx — Edit service button and its dialog
src/app/(staff)/services/_components/EditServiceForm.tsx — Edit service form: status change and the hint
src/app/(staff)/services/_components/ServicesArchivedMenu.tsx — "…" menu in the services card toolbar holding the Archived view link
src/app/(staff)/services/_components/ServicesSwitches.test.tsx — Tests that the Archived view is named and leads back
src/app/(staff)/services/_components/SetupDeadlinesButton.tsx — "Set up deadlines for this service": opens a dialog that first shows what would be added and linked (a dry run, nothing is saved)
src/app/(staff)/services/actions/change-service-status-action.ts — saves the Edit service dialog: resume, pause or end a service
src/app/(staff)/services/actions/preview-service-deadlines-action.ts — What setting up a service's deadlines would do, for the confirm dialog
src/app/(staff)/services/actions/setup-service-deadlines-action.ts — The panel's "Set up deadlines for this service" after the person confirmed: adds the service's deadlines and links the client's
src/app/(staff)/services/actions/owner-changed.test.ts — Tests for owner-changed
src/app/(staff)/services/actions/owner-changed.ts — True when the Edit service form carried an Owner field and it now differs from the owner the form opened with
src/app/(staff)/services/_lib/next-deadline-label.ts — Next deadline cell text: "AGM, 31 Dec 2026", "AR overdue" or "None"
src/app/(staff)/services/_lib/count-phrase.ts — "1 deadline" or "3 deadlines"
src/app/(staff)/services/_lib/service-owner-options.test.ts — Tests for service-owner-options
src/app/(staff)/services/_lib/service-owner-options.ts — The Owner choices on Edit service and the Assign client owner dialog: "No owner" (the word the warning uses) then every workspace member
src/app/(staff)/services/_lib/page-sorted-service-ids.ts — One page of the Services list: sort keys of every match, sorted by the picked column or else by company then service name, cut to the page's ids
src/app/(staff)/services/_lib/service-sort-value.test.ts — Tests for service-sort-value
src/app/(staff)/services/_lib/service-sort-value.ts — What a service row sorts on under a column key: the words the table shows (status, cadence), days for the two date columns, and
src/app/(staff)/services/_lib/setup-outcome-text.test.ts — Tests for setup-outcome-text
src/app/(staff)/services/_lib/setup-outcome-text.ts — The toast after setting up a service's deadlines: what was done, or that nothing needed doing
src/app/(staff)/services/_lib/setup-preview-lines.test.ts — Tests for setup-preview-lines
src/app/(staff)/services/_lib/setup-preview-lines.ts — What setting up a service's deadlines will do, one plain line each (only what is not zero)
src/app/(staff)/setup/rules/_lib/describe-business-day.test.ts — Tests for describeBusinessDay
src/app/(staff)/setup/rules/_lib/describe-business-day.ts — The Business-day adjustment line of a rule
src/app/(staff)/setup/rules/_lib/derive-milestone-key.test.ts — Test for it
src/app/(staff)/setup/rules/_lib/derive-milestone-key.ts — Milestone key made from the milestone name
src/app/(staff)/setup/rules/_lib/derive-rule-code.test.ts — Test for it
src/app/(staff)/setup/rules/_lib/derive-rule-code.ts — Rule code made from the rule name
src/app/(staff)/setup/rules/_lib/choose-rule-code.test.ts — Tests the rule code choice
src/app/(staff)/setup/rules/_lib/choose-rule-code.ts — Picks a unique rule code and reports typed-code conflicts
src/app/(staff)/tasks/[id]/_lib/task-action-label.ts — Button wording of each task status change
src/app/(staff)/tasks/_components/TaskDrawerActions.tsx — Drawer action row: one primary, Mark waiting, Hand to Score, Open task page, and More (Pause; Cancel and Mark failed below a divider)
src/app/(staff)/tasks/_components/TaskMoreMenu.tsx — More menu of the task drawer (only rendered when it holds something)
src/app/(staff)/tasks/_components/TaskBoardPipelinePicker.tsx — Pipeline chips above the board
src/app/(staff)/tasks/_components/TaskCapNote.test.tsx — Tests for TaskCapNote
src/app/(staff)/tasks/_components/TaskCapNote.tsx — Shown when sorting by a column the database cannot order cut the list at the cap
src/app/(staff)/tasks/_components/TaskDueValue.tsx — A task's due date, with a red Overdue pill beside it when late
src/app/(staff)/tasks/_components/TaskStageSegs.test.tsx — Tests that the stage bar follows the number of stages
src/app/(staff)/tasks/_components/TaskTable.test.tsx — Tests the Overdue pill, the stage bar and the column widths
src/app/(staff)/deadlines/_lib/stat-tile-view.ts — the view a stat tile opens in: the current one when it applies the tile's filters, else the table
src/app/(staff)/deadlines/_lib/stat-tile-view.test.ts — tests which views each stat tile keeps
src/app/(staff)/deadlines/_lib/check-deadline-hint.ts — What the "Check this deadline" badge means, shown as its hover text
src/app/(staff)/deadlines/_lib/shift-month.test.ts — Tests for shift-month
src/app/(staff)/deadlines/_lib/shift-month.ts — The "YYYY-MM" month this many months after (or, when negative, before) the given one
src/app/(staff)/tasks/[id]/_lib/is-last-required-stage.ts — true when finishing the current stage finishes the task (optional and skipped stages ignored)
src/app/(staff)/tasks/[id]/_lib/is-last-required-stage.test.ts — tests isLastRequiredStage
src/app/(staff)/pipelines/[id]/_components/StageSettingsFields.tsx — the builder's settings fields for the new stage types (form, documents, approver, service, date, instruction)
src/app/(staff)/pipelines/_lib/pick-options.ts — select options from id and label pairs with a first "choose" entry
src/app/(staff)/pipelines/_lib/read-form-settings.test.ts — tests readFormSettings and that saving replaces a type's old settings
src/app/(staff)/pipelines/_lib/read-form-settings.ts — reads the type-specific cfg_* fields of the stage form into stored settings
src/app/(staff)/pipelines/_lib/setting-text.ts — a saved setting as text for a form field
src/app/(staff)/pipelines/_lib/stage-setting-keys.ts — the settings each new stage type owns, so clearing a field removes the setting
src/app/(staff)/pipelines/_lib/stage-type-tone.ts — the mockup colour (pill tone) for a stage type
src/app/(staff)/pipelines/_lib/without-own-settings.ts — kept settings of a stage minus the ones its type owns
src/app/(staff)/pipelines/actions/load-stage-options-action.ts — server action: the forms, services, members and roles the stage builder can pick
src/app/(staff)/tasks/[id]/_components/ApprovalForm.tsx — the approver's Approve and Reject buttons with a note
src/app/(staff)/tasks/[id]/_components/StageActionPanel.tsx — the progress note and one action of a request, approval, service or agent stage
src/app/(staff)/tasks/[id]/_lib/stage-run-status-text.ts — the line a stage card shows about what the stage has done so far
src/app/(staff)/tasks/actions/create-stage-service-action.ts — server action: Create service stage creates the client service
src/app/(staff)/tasks/actions/decide-stage-approval-action.ts — server action: the approver approves or rejects an Approval stage
src/app/(staff)/tasks/actions/hand-stage-to-score-action.ts — server action: Agent step stage hands the task to Score
src/app/(staff)/tasks/actions/send-stage-form-action.ts — server action: Form request stage sends the form link
src/app/(staff)/tasks/actions/send-stage-request-action.ts — server action: Document request stage sends the request
src/app/(staff)/tasks/actions/confirm-agent-stage-report-action.ts — Server action behind "Confirm and complete" on an Agent step stage
src/app/(staff)/tasks/actions/new-task-errors.test.ts — Test for the Create task form checks
src/app/(staff)/tasks/actions/new-task-errors.ts — Checks the Create task form: a company or an explicit no-company choice
src/app/(staff)/tasks/[id]/_lib/stage-run-status-text.test.ts — Tests the stage card status lines (no due date, approved but not completed)
src/app/(staff)/tasks/[id]/_lib/archived-company-option.test.ts — Tests for it
src/app/(staff)/tasks/[id]/_lib/archived-company-option.ts — Edit task company options; archived company shown with "(archived)"
src/app/(staff)/tasks/[id]/_lib/task-action-done-text.test.ts — Tests that every task status button has a plain toast message
src/app/(staff)/tasks/[id]/_lib/task-action-done-text.ts — Toast message shown once each task status change has worked
src/app/(staff)/tasks/[id]/page.test.tsx — Tests the task page's Overdue pill and stage count wording
src/app/(staff)/pipelines/[id]/_components/RemoveStageButton.tsx — Remove button with confirm dialog for a draft stage.
src/app/(staff)/pipelines/page.test.tsx — Tests that the archived pipelines view is labelled and leads back from the top
src/app/(staff)/setup/catalog/_lib/load-scope-partials.ts — Cached once-per-request section load
src/app/(staff)/setup/catalog/_lib/read-scope-field.test.ts — Tests for the above
src/app/(staff)/setup/catalog/_lib/read-scope-field.ts — Reads the scope field (undefined, null or id)
src/app/(staff)/setup/catalog/_lib/scope-label.ts — Section label with an "(archived)" mark
src/app/(staff)/setup/catalog/_lib/scope-select-options.test.ts — Tests for the above
src/app/(staff)/setup/catalog/_lib/scope-select-options.ts — Select options that keep the variant's archived section
src/app/(staff)/setup/rules/_lib/choose-rule-code.bugs.test.ts — Property tests that a chosen rule code never takes a preset or used code (fixed bug)
src/app/(staff)/_home/HomeScoreStripJobs.tsx — Asks Score how the jobs stand, then shows the strip
src/app/(staff)/_home/HomeItemScoreTag.tsx — The Score tag of a row: at once for a draft, for a job once Score was asked
src/app/(staff)/_home/HomeJobScoreTag.tsx — The tag of a row with a Score job, gone once the job has ended
src/app/(staff)/_home/HomeItemScoreTag.test.tsx — Tests for the tag of drafts, open and ended jobs
src/app/(staff)/_home/HomeScoreStripSlot.tsx — The "With Score" strip behind Suspense, so Home never waits for Score
