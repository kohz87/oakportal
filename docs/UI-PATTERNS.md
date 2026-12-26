# UI patterns

The shared classes and components every screen uses. Each one mirrors a class or helper in the approved mockup (prototype-v14/index.html). Use these; do not add a second class for the same job. Shared CSS lives in src/styles/{tokens,base,layout,controls,data,nav,overlays}.css, utilities.css and touch.css (imported last); module CSS files hold only what is specific to one module.

## The round-4 rule: default look matches the mockup

The default look of every screen matches the mockup. A working feature the mockup does not show is not deleted; it moves behind a control the mockup already has:

- a row "..." menu where the mockup has one, otherwise one More menu per card or page head;
- a row click into the drawer or detail page;
- the toolbar's Filters popover where the mockup has a popover.

Nothing users can do today is removed; only where it sits changes. Use MoreMenu (src/components/ui/MoreMenu.tsx, exported from "@/components/ui"): <MoreMenu label="More actions for X">{(close) => ...items...}</MoreMenu>. It is a small "..." button that opens a .pop menu and closes on an outside click or Escape. A rarely used form field the mockup lacks goes in a <details> fold inside its card (the workspace settings page folds Firm address, UEN and Time zone).

Every popover (menus, Filters, Columns, pickers in the top bar) closes through useDismiss: an outside press, Escape, a page change, or focus moving outside it (Tab out). Do not write another listener for it.

A value that is changed from a short list (the client stage and the relationship owner in the client header) uses ValueMenu (src/components/ui/ValueMenu.tsx, exported from "@/components/ui"): <ValueMenu label="Change client stage" value="Active" items={[{ value, label, current }]} onPick={...} />. It shows the value in bold with a down chevron, opens the same .pop under it, marks the current item with a tick, and Escape, an outside click or picking closes it. For a person who may not change the value, show the plain bold text with no chevron. Do not use it for actions: those go in MoreMenu.

## Tables

- DataTable (src/components/ui/DataTable.tsx) mirrors the mockup's table(). It is a server component: pass plain props, not client hooks.
  - rowHref makes the whole row clickable (mockup tr.click). The first cell holds a link with class row-link: bold ink text, no underline, and its ::after stretches over the row (tr.click is position:relative). Other links, buttons and inputs in the row sit above it automatically. A table that renders its own first-cell link uses the same class: <a class="row-link"> inside a td of <tr class="click">.
  - column.sub gives the muted second line under a cell (mockup <span class="mut">UEN</span> under the name, or <div class="mut">source</div> under a document). The cell content and the line sit in one .cell-stack element, so a phone card (td is a flex row) keeps them stacked. Do not write a name-stack component.
  - scroll={false} keeps the page scroll position when a row link opens a drawer (?task=, ?service=).
  - rowActions fills the last cell, class "num act". Put EditRowLink there: its label sits in span.lbl, hidden at 761-1180px so only the pen icon shows (mockup .t td.act .lbl).
  - emptyText and emptyHint: the empty row is the mockup's table empty state (inbox icon, bold emptyText, the hint under it). Give a hint only when it helps, for example "Change the filters or the company selector to see more." on a filterable table.
  - ColumnsChooser and useColumnVisibility: a column option with defaultHidden: true stays off until ticked (defaultColumnKeys gives the starting keys; pass defaultKeys only to override).
- Phone or wide: two media queries, copied exactly (styles/tablet-layout.test.ts pins them). PHONE `(max-width:767.98px),(max-width:900px) and (max-height:560px)` is the bottom dock and card rows; WIDE `(min-width:768px) and (min-height:561px),(min-width:901px)` is the side rail and real tables. Never write a second card layout in a module file. A colspan empty-state cell is centred automatically.
- Tables from 768px stay tables. DataTable's box (ScrollBox) hides columns from the right until the rest fit, names them under the table with "Show all columns", and scrolls sideways only when nothing else can go. With columnWidths it goes by estimated widths; without them by the table's measured width, drawing it tight (wrapped headings, closer cells) before hiding anything. Pass hideFirst (least important first) and keepKeys (never hidden: the status, the date people act on); the tick box, the row-link column, actions and unlabelled columns are always kept. A hand-written table.t goes in `<ResizableTableBox>` (it draws the `t-own` box and gives each header cell with a `data-col` a column grip).
- Exception: the e-signing Signers table keeps every column (all in keepKeys) and never scrolls sideways: below 1440px the email stands under the name and Signed under Viewed, each time with its label (src/styles/esigning-envelope.css; tests/envelope-signers-browser.test.ts). CC people are in their own "Copies (CC)" card.
- Row colours (768px and up; phone cards keep their hairlines): every body row alternates a faint tint (`--stripe`), a clickable row (`tr.click`) darkens on hover (`--rowHover`; a row that does nothing does not look clickable), and a row whose tick box is on shows the selected tint (`--chosenBg`). They are one custom property, `--row-bg`, on the row, so the pinned action cell paints the same colour. Header and foot rows are never striped. Colours come from tokens; they mix the ink and card colours, so they work in the dark theme.
- Column widths can be dragged. Every labelled column of every table has a grip on its header cell's right edge (a line shown on hover and keyboard focus, `cursor: col-resize`): drag it, or focus it and press Left/Right (16px, Shift 64px), double-click it or press Home to reset the whole table. The column next to it gives or takes the width, so the table keeps its card's width and never scrolls sideways because of a drag; if a column then comes or goes (the Columns chooser, Show all columns, select mode, a wider window) the dragged widths stop applying until the next drag or reset, so no column is squeezed to nothing; no column goes under 64px (or its own minimum). The tick box, the actions column and unlabelled columns have no grip. Phone cards have none. Pass `tableId` (the same id as the column choices) to `DataTable` to save the widths in this browser with those choices (`oakportal.colwidths.<id>`); without it they last for the visit. MergeCompareDialog and the Ask Score answer tables are striped but not resizable (a fixed side-by-side comparison; generated text).
- Tablets (768 to 1279px): compact rail, Ask Score in the top bar. Pickers fold into one button up to 1099px; the top bar is one row from 768px.
- Main and side column: a `.row` with a `.side-col` sits side by side from 960px (side column narrower); nothing to add on the page. A stepper with long labels goes in `<div className="steps-line">` so each label stays on one line.
- .mut: muted text anywhere (colour only). Inside a table it is also 13px (.t .mut).

## Lists and rows

- ListRow (src/components/ui/ListRow.tsx) mirrors li(): bold ink title, muted subtitle, right slot; with href the whole row is the link. boxed adds the .li.boxed look (padding 12px 14px, radius 14px, no bottom hairline, 8px gap between rows), the class form of the mockup's .li[style*="background"] and .li[style*="border:"] rules. Give a boxed row its own background or border through a module class (the mockup sets them inline). Rows that still carry the mockup's inline-style selectors keep working, but new code uses boxed.
- A plain list in a card is `<ul className="list">` with `.li` rows: no indent, icons keep their size, a link about a row stands under its text inside `.a`.
- A select shows the saved choice after a save by itself (SelectInput); do not give it a `key` for that.
- To pick a contact on a page use ContactSearchPicker, a company CompanyPicker (both in `_shared`): they search the server and give an id.
- CompanyMark (src/components/ui/CompanyMark.tsx) mirrors .cmk: a solid-colour tile with white initials, 28px; inside .irow (the dashboard rows, HomeItemRow) it is 36px with radius 11px. The colour is stable per id.

## Responses list (forms)

- The search box and the status chips are plain GET links and a GET form, so they work with script off. The filter lives in the address (`status`, `q`, `tag`, `notTag`, `from`, `to`, `page`); `parse-response-filter` reads it and the list, the export and the bulk actions share it.
- Answer columns come from the form's own table settings and the column chooser (`useColumnVisibility`); the fixed columns are respondent, company, submitted, status, tags, files and flagged.
- Paging uses the shared `Pager` in link mode, which includes "Go to page". The foot note says "Showing N of total".
- Ticking rows opens the shared `BulkBar` (export, delete, clear). Deleting asks for a reason in a `ConfirmDialog`. Selection is pruned when the filter changes.
- An empty result names the filters that are on (`describeEmpty`); a form with no responses says so plainly.
- Review state is one `SegmentedControl` that saves at once, with Undo and a "set by" line. Tags show as pills with an Edit dialog.

## Toggle pill

- TogglePill (src/components/ui/TogglePill.tsx): an on/off switch with its label, for every setting or option that is on or off (settings pages, connector forms, wizard options, builder options, on/off filters and view modes).
- A checkbox stays only for: picking rows or several things from a list (including the role permission grid and the checklist ticks), a consent or acknowledgement, and yes/no fields on forms and PDFs. A yes or no that a document asks is a dropdown, so an unanswered one is seen to be open. tests/no-stray-checkboxes.test.ts lists the files allowed one.
- Props: label, checked with onChange(next), or defaultChecked; description (muted second line), disabled, name and value (posted by the checkbox itself), id, className, title, hideLabel (label for screen readers only), aria-label.
- It is a label around a real checkbox with role="switch", so forms post, reset and report changes natively, and Space and Enter toggle it. Never put it inside another label or a Field. Focus ring, disabled state and dark theme come from controls.css; touch screens get 44px.

## Width picker and canvas widths

- The question panel's Width is a `.seg.frm-width` radio group (FieldLayoutFields): six real radio inputs (25, 33, 50, 66, 75, 100 %) named `layoutWidth`, drawn as `.frm-width-opt` pills, the chosen one `.on`, arrow keys move as in any radio group, focus ring on `:focus-within`. Beside it a TogglePill "Start on a new row". The hidden `layoutPosted` marks that the panel posted its layout.
- The builder canvas grid (`.frm-canvas`, one per section) sits in a CSS container (`.frm-section`): one column below 640px of its own width, a 12-column grid from 640px (`@container`; 768px left a 1280px laptop in one column), with `.frm-w-N` spans and `.frm-new` starting a row. Use a container query, not a media query, so a narrowed preview stacks like a phone. A page break row is always full width.

## Public form pages: progress, review, stop block
- Progress: "Page 2 of 3" with the shared `ProgressBar` and the page heading under it (`PublicFormProgress`); nothing for a one-page form.
- Buttons: one primary action rightmost (Continue, Review answers or Submit), Save and continue later beside it, Back on the left; on a phone they stack, primary first. Back never checks the page.
- Review: one card per page with its heading, an Edit link and a label and answer list (two columns from a 640px form width); blank answers say "Not provided" in muted text.
- Stop block: an info block that stops progress sits in an amber frame with an alert icon and the note "You cannot go on while this message shows."; Continue and Submit are not offered.
- Side by side: the form is a container; widths apply only when it is 640px wide or more, so a phone and a narrowed preview stack.

## Stats, heads, tabs

- Stat: hero (the ringed .stat.hero tile), on (.stat.on), tone "red", "amber", "violet" or "blue" for the number. Do not wrap the value in a coloured span.
- Card takes an id, so a link such as #comments scrolls to it. Do not wrap a Card in a div just to give it an id.
- InfoTip: an (i) icon with a short tooltip for a card header; the text is what the old subtitle said. In a row inside a panel, anchor the tooltip to the row in CSS (as `.esg-cc-sub` does) so it fits the panel.
- SectionLabel: a small uppercase muted heading for a group of rows inside a card (Email delivery, Document filing), shown in sentence case in the source.
- E-signing pages are two independent columns: `WizardColumns({ main, side })` for wizard steps 1 and 2, one `.row` with a `.grow` main stack and a `.side-col` side stack on every other step and the envelope page. Never pair a wide card with a narrow one in a row: it leaves a gap under the shorter card. On a phone the main stack comes first, then the side stack.
- Card padding is the whole space round the content, equal above the header and under the last line: the last child, the last list row and the last table row of a card add no space of their own (data.css, pinned by `src/styles/card-padding.test.ts`). Do not give a card's last child a bottom margin or padding, or its heading a top margin.
- A document tab shows its name on one line with an ellipsis; the whole name is in its title and accessible name. The Pinned signers card is compact: pin icon, title, count and an InfoTip in the header; each row has the name over the email, a "+" to add (a check mark once added) and a "⋮" menu holding Unpin.
- EmptyState: outside a table it is one muted line, with the title and the description as two sentences ("No stages yet. Add the first stage."), so write both as sentences and never repeat the title in the description. Inside a table use table (DataTable does it for you): icon, bold title and hint.
- Company names follow the mockup per screen: the Companies list shows the full legal name; other lists, boards and pickers show shortCompanyName(name) (src/lib/labels/short-company-name.ts, no Pte. Ltd. and similar); a company's own page and its crumbs keep the full name.
- Toolbar: a .tools row holds the search and chips on the left and the right group (Filters, Columns) after it; a bare ColumnsChooser or a .tools-r keeps to the right when the toolbar wraps.
- PageHead: the breadcrumb shows only when it holds a link (a detail page's parent). A plain-text crumb is ignored, as in the mockup's head().
- Back: every sub-page passes `back="/parent"` to PageHead (a page without that heading draws `<BackLink fallback>`), and has exactly one: no "Back to …" link of its own. BackLink leads to a safe `?back=`, else the page before this one in the tab's trail (with its filters, page, tab and scroll), else the parent. A `fallback` that is the same place as `?back=` wins, so its `#row-…` is kept. A delete or merge of a record forgets its page (`forgetWhileDeleting`, `forgetVisit`). `every-hidden-page-has-back.test.ts` checks this. Back pressed by keyboard moves focus to the main area of the page it arrives at. A wizard passes `back` only on step 1; from step 2 its own Back is the only one.
- Past the end: a list with `?page=` never shows empty. Cut in memory: `paginateRows`. Cut by the database: `readClampedPage` in the page (or clampPage before the read, when the total is known first).
- A list that keeps its page or filter in memory (not in the address) uses `usePagedRows` with a `useTabKey` memory key, or `useTabMemory`, so Back brings it back.
- Tabs: .tabs with buttons or links (.tabs a matches .tabs button). Section tabs are .ssn / .subnav. Segments: .seg with buttons or links (.seg a lives in controls.css).
- Many items with long names (the documents of an envelope on the signing page): a picker button "Document 1 of 3: <name>" that opens a list, not tabs. Names are one line with an ellipsis and the full name as a tooltip.
- Searchable code picker: a long reference list (the SSIC codes) is a combobox, not a select. SsicCombobox is one text box (role combobox) with a .cpick-list listbox of "62011 · Software development" rows; it searches on the server (200 ms after typing, 20 rows), matches code and description, and shows Searching…, No code matches and a failure line. Choosing fills the sibling description box, which stays editable; a code typed in full (5 digits) is kept even when the list does not have it. Arrows, Enter, Escape and Tab work; the list never grows wider than the screen.
- Documents one works on, one at a time, are tabs joined to the panel below (`DocumentTabs`: Generate documents, "Place fields" and the page of an envelope). Each is a shape of its own, at most 230px wide; a complete one is green with a check mark. Up to three have two lines (the name, "2 to fill in" or "Complete"); from four on, or under 130px each, they are one low line with the number or mark before the name, and what does not fit is behind "+3", a list with each document's state. Never a scroller and never two rows. The arrow keys, Home and End go through all of them. On the page of an envelope the state is "1 of 3 signed", "Signed" (green) or "To read" (grey); the certificate is the last tab, and the one that is open once it exists. Only the chosen document is loaded, and its pages stand in the page itself, without a scroller of their own.
- Public cards: AuthCard is narrow for forms; pass `wide` when the content is a record to read (the certificate check page).
- Company overview card grid: `.ov-grid` (companies.css) has 4 columns from 1280px, 2 on a tablet and 1 on a phone. A card's width is set by a class on the Card, not by the grid: `ov-2` (2 columns), `ov-3` (3 columns), `ov-last` (the closing card). Cards in a row stretch to one height; when Tasks or Billing hides itself (no permission), OverviewTab gives the neighbour `ov-2` (Compliance when Tasks hides, Services when Billing hides, both when both hide), so the row stays full. A card under 360px wide stacks each label above its value (container query).
- Grids: .grid with --min; the classes .grid.min-120 / 160 / 200 / 230 / 260 / 280 / 300 / 340 / 420 replace inline --min styles. Do not add helper files that return a style object.

## Text

- .form-error: red 13px error text; add .full inside a flex row to make it take its own line. It hides when empty. (Replaces work-error, svc-error, co-error, contact-error.)
- .foot-note: muted 13px hint text (mockup .foot-note). Replaces work-note, svc-hint, co-hint, contact-hint. For a checkbox label add .row-center.
- .row-center: flex row, centred, 8px gap, wraps (replaces esg-inline-center).
- .acts: the page-head and card button row; .fs and .tgl for fieldsets and checkbox rows; .stack for a tight column.
- Pills are always 24px high and one line (no pill-wrap).

## Brand green

- --oaktreeGreen is the firm brand green for the signing certificate and the completion email (ESIGN_COLORS.oaktree, which cannot read CSS variables); --green stays the status colour.

## Dates

- One display format everywhere (UX audit 1.9): dates are "25 Nov 2026", date and time "25 Nov 2026, 11:24" (24-hour, Singapore time), money "S$1,234.00". formatRelativeDate and formatRelativeDateTime are the same as formatDate and formatDateTime: no "Today", no weekday, the year always shown. CSV exports and Ask Score answers use the same formats.
- Every date field is a DateInput (src/components/ui/DateInput.tsx), a date and time field a DateTimeInput. They show and accept "1 Dec 2026" and day-first "01/12/2026" (never month first), and short years ("1/12/26", "28sep25": the 100 years ending 20 years from now, so 85 is 1985 and 46 is 2046). A click anywhere in the box, or on the calendar button, opens our own calendar (DateCalendar, not the browser's); ArrowDown opens it and moves in, arrows move a day or week, PageUp and PageDown a month (Shift: a year), Home and End the week, Enter or Space picks, Escape closes (one press closes only the calendar, even in a dialog) and focus returns to the box, Tab moves on. A Today button in the box fills in Singapore's today without opening the calendar, as typing "today" or "t" does. It shows while the box is empty or holds another day, today is inside min and max, and the box is wide enough (over 219px). A date that is past or future by nature (birth, incorporation, expiry, a year end) passes todayShortcut={false} and is listed in tests/date-boxes-without-today.test.ts; where the firm writes the question, asksPastOrFutureDay reads its words. The closing time of a form has none either: a day with no time is 00:00, so today has always passed. A stored word "today" is posted as it was until the person changes the box. A pick reaches native input and change listeners and React's onChange on a parent (announceDatePick). They post YYYY-MM-DD (or YYYY-MM-DDTHH:mm), so servers are unchanged. Text that is not a date is posted as typed so the server refuses it. A native type="date" or "datetime-local" input is banned (tests/no-native-date-inputs.test.ts), except the public form's date box (see "Public form inputs and the Rules tab").
- Codes never reach the screen (audit 1.10). Turn a code into words with codeLabel (src/lib/labels/code-label.ts; corrections in code-label-map.ts); services write words into audit summaries. tests/no-raw-codes-in-ui.test.ts fails on an ALL_CAPS code written as JSX text.

## Public form inputs and the Rules tab

- A short-text question shows the box its answer type calls for: email, phone, number, date, or time with a time zone. The rules the question stores (length, text checks, number and date bounds) become the browser's own limits and are checked again on the server by one shared checker, so both always agree. Imported answers are never checked when shown.
- The public date box is the one place a native date input is allowed (`tests/no-native-date-inputs.test.ts` names it): it is native on the first draw and with script off, because the house calendar cannot post its value without script and the public form must work without it. Once script runs it becomes the house DateInput (a half-typed native date keeps the browser's box until the person leaves it complete). A date that is always today is a read-only box.
- A phone with a separate country code is a code select beside the number box; a time is the house time box beside a time zone select. Both stack under 480px.
- A file question lists each kept file with its size and a Remove button (a plain form button, so it works without script), takes several files only when the question allows it, and says which types and size it takes.
- The builder's Rules tab sits in the same question panel and the same Save. It sends only what changed, so a plain save never rewrites an imported rule. Imported rules the tab cannot edit are listed in plain words and kept.

## Typed values and people (Generate documents)

- A value's control comes from its field type (src/lib/templates/fields): DateInput, TimeInput (free typing plus a list of times, never a native time input), a number or "S$" amount box, a textarea, or a dropdown with "Choose…" for a choice and for yes or no (an unanswered one is still blank, never No). A type is set on the template's "Field types" card; a type only guessed from the name picks the control and never refuses a value. FieldInput draws all of them. When the template prints directors' fees, the card's last row, "Financial year of the document", names the question that holds the year (Automatic, or one answered with a date, a text or a choice).
- A long pick list that stays on the page (no reload) is 20 to a page with `Pager` and its `onPage`; keep what is chosen in view (removable chips and a "Selected (N)" view). The lists in the e-signing "Add documents" card and the SharePoint folder dialog are 10 to a page: rows are two lines, inside a card or dialog.
- A control's problem sits inside its `Field`, linked with `aria-describedby`. `Pager` also draws "Go to page" (`PagerJump`); a list does not add its own. Keep the Pager inside the list's card: after a page jump the card's start is scrolled into view. With `onPage`, `Pager` keeps both buttons (aria-disabled at the ends) so keyboard focus stays.
- A folder path is `PathCrumbs` (src/components/ui/PathCrumbs.tsx): every part but the current one is a button, a part above where the person may go is plain text, and on a narrow screen the middle folds into a "…" menu. A clickable path part or folder name is underlined (always, and on hover and focus); the current folder and text-only parts are not.
- Generate documents has three steps: "Documents", "Companies" and "Fill in and edit", which is the document editor with live fields (below) on documents that are not made yet. The two that pick are alike (`.pick-step`): the list at the left with its search and filters, one line for each (`PickRow`: the name, what it is in small grey, Add or Added; only what needs attention is said), and at the right "Selected" (`SelectedCard`): how many, in order, each with × to take it out, and one quiet line when there is none. On a phone it stands under the list, and the bar at the foot has the count. A page opens at the first step that needs something (`openingState`). The bar says before Generate how many orange fields are still blank and how many documents were not opened. There is no second editor and no second set of questions: both pages draw `LiveDesk`.
- A person or a fee is a dropdown that starts with "Choose", groups people under Directors, Secretaries, Shareholders, Other officers and Contacts, and ends with "Someone else" (search contacts or type a name) or "Type another amount". The only person who fits, or the named service's single fee, is filled in already; "Choose" picked on purpose stays empty. A picked person's other details go to the page and are never asked. A person who may not see fees gets a plain amount box.
- An answer goes to every document of the batch that asks it. The line under its box (`SharedLine`) is one short quiet line, there only when there is more than one document or company ("For all 2 companies, also in Consent to act"; from three on "Also in 5 other documents", named in its title; what does not fit is cut off and is in its title), with "Only here"; an answer of one document alone says "Only in this document" with "Same as the others". Lists of people and section switches have the same line. A value of the record that was changed offers "Use the record’s: …".
- Above the page stand a list of the companies, when there are several (`CompanySwitch`; it says "3 blanks" or "✓ Complete" and has a dot), and the documents as tabs, when there are several (`DocumentTabs`). "Next blank" goes on to the next document.
- After Generate there is no bar at the foot: the way on is one main button in the head of the result card, "Create envelope in e-signing". It makes a draft envelope for each company and sends nothing. One line in the same head says before the press that it finalises the documents. One company opens its envelope at once, at the first step that needs somebody (`?check=1`; Signers for a signature block nobody signs, which is named there), else at the check before sending; of several each has its link. A company without its envelope says why in one sentence, with its ways on beside it (`envelopeActions`).
- What changed without the person's doing (a template saved in Setup, somebody who left) is a line above the page with the one thing to do about it (`SetupNotices`); nothing is read again silently. Taking out a document or company somebody wrote in asks first and names it.
- Resolutions are one list everywhere (`ResolutionItems`): in Generate documents beside the page (`SetupResolutionsCard`, where words are changed in the text) and in the template editor (`TemplateResolutionsCard`, with Edit and a Save of its own). A row is a switch with its number and heading and a "…" menu; "Add item" opens a dialog with the standard clauses, searched, or "Write your own". Every change says so with Undo.
- A Word template has its questions at the right and a plain note at the left.
- A question that only decides sections is a tick for Yes, and its rule offers Yes and No at once, until its type is set to something else. A person question without a name of its own is named after the person ("New director").
- Questions follow the ticks at once. What was typed is kept while its section is off, but not checked or sent.
- People are picked, not listed: choose the source (officers, shareholders, any contact), then tick; only picked people are asked their details.

## Deferred features

DECISIONS.md still defers ACRA sync, MAS sync, mailbox ingestion and Sentroweb (SharePoint folders and filing are built: the folder card's Link a folder button says why it is off) (overwrite restore, CSV export and DOCX were built on 27 and 28 Nov). The mockup shows their controls, so keep them where the mockup puts them, disabled, with the note as its tooltip. Use DeferredControl (src/components/ui/DeferredControl.tsx):

    <DeferredControl label="Export CSV" icon="docs" />                   // note: "Comes after launch"
    <DeferredControl label="Sync from MAS" connector="MAS" size="sm" />  // note: "Needs the MAS connector"

The note is the tooltip and the accessible description (aria-describedby), not a visible line, so the head keeps the mockup's one row of buttons. Never leave a silent dead button, and never hide the control.

## Shell (already done; modules rely on it)

- Profile menu: name and role header (.pop-head), Signature specimen, Business Assistant (off), Preview a client link, Dark mode toggle, Change password, red Log out (.pop-out). Paths are in src/components/shell/profile-menu-links.ts: /profile/assistant and /preview. Both pages exist (the Business Assistant stub and the client-link preview start page) with hidden entries in src/lib/nav/pages.ts.
- Workspace switcher (.cosel.ws-sel) shows only when the user belongs to 2 or more workspaces. The top bar is one row from 768px; the brand name hides where the bar is tight and on phones.
- Search palette (Ctrl K): visible pages first (the home entry reads "Dashboard"), then hidden jump pages, plus clients and people, fetched as you type through searchPaletteAction (permission-checked, uses listCompanies and listContacts).
- Dock and tab badges: loadDockBadges (src/app/(staff)/_shared/load-dock-badges.ts) fills the dock (work, docs) and the page tabs by badgeKey (overdue, envelopes, forms, intake, mcp). A page that shows tab counts of its own calls loadTabCounts(ctx) from _shared/load-tab-counts.ts (cached per request): overdue, envelopes (sent or in progress), envelopeAttention (declined), forms (still drafts), intake (pending items), mcp (pending agent items). Documents dock badge = the intake count, as in the mockup.
- Ask Score window: not connected it is one block (Connect Score); connected it shows the intro, the questions asked with Score's note, question chips by page and the question box (Enter sends). Score's answer shows under the question as formatted Markdown (ScoreMarkdown: tables, lists, headings, bold, code, http/https/mailto links; raw HTML stays text; tables wrap, no sideways scroll; five columns or fewer draw as a table, wider or longer-worded tables as stacked rows, and the Maximise button in the header makes the same floating window fill most of the viewport (clear of the dock, same layer, Esc unchanged, remembered for the session) where up to ten columns draw as a real table when their estimated width fits). The notifications popover is a .card.notif-card with a .list of .li rows; the bell has no count badge. The workspace picker is .cosel.ws-sel.
- Ask Score: openAskScore() (src/components/shell/open-ask-score.ts) opens the window from any client component; do not dispatch a Ctrl J keydown.
- Ask Score history: Clear in the window header asks for a one-line confirm in the window ("Clear these questions from the window? They stay in Earlier questions."), never a browser confirm, and only hides the person's questions; the window shows the last 20 not-hidden ones. "Earlier questions" at the bottom of the window opens /score/questions: a Card with a plain GET search (question or answer text), 25 questions a page through the Pager, each with asked time, status pill, answered time and the answer as ScoreMarkdown (no nested or sideways scroll), and Download Markdown / Download CSV links in the page head that keep the search.
- Nav: profile pages (/profile/*) belong to the "profile" section, which is not in the dock, so no dock item is active there and no tabs show. The client-link preview (/preview, "Client link on a phone") belongs to Clients, so the Clients tabs show.
- Controls that every module may use and must not copy: .field>.filter, .tools-search, .tools-l.fill, .input[type=file] (controls.css).
- Touch screens (pointer: coarse): every control is at least 44px, set in touch.css; DataTable puts a row's tick box in label.tick-hit. A new control class, or a rule that makes a control smaller, needs its line there.
- Theme: useTheme (src/components/shell/use-theme.ts) is the one source for every toggle. Public pages (the pub-frame in the public layout) ignore the stored theme and follow the device setting, light when it gives none.

## Floating action bar, chosen card, collapsed person rows

- A multi-step screen keeps its actions in `FloatingBar` (`@/components/ui`): Back on the left with why the next button is off right beside it, then the saved note, a red (danger) Discard, Save & Exit and one primary button. Below 600px it is two rows; give long button words a `.floatbar-long` and a `.floatbar-short` span and keep the full name in `aria-label`. The e-signing wizard and Document generation's batch use it; Document generation saves a resumed draft on each step and a new batch only on Save & Exit.
- Messages (`toast`) stand above a `FloatingBar` or a sticky save bar (`tpl-save-row stuck`) when they would cover it (`useToastLift`); a page does nothing for that.
- A card that holds what the person has chosen (documents in the envelope, signers) takes `className="card-chosen"`: an accent tint from the tokens (`--chosenBg`). Cards to choose from stay white.
- A list of people with long details shows name and address closed, in a native `<details>` (`.esg-who`), so it opens by click, Enter or Space.


## Public form content (hints, tips, info blocks, saved link)
- **Hint**: a question's subtext, a quiet line under its label (`PublicFormHint`). Help text is never printed as a line: it shows only as a tip, and only when the question's tooltip is on (hover tip, or a click-open "More information" block tinted by a token). Staff see a note in the preview when help text is hidden.
- **Tip**: the shared `InfoTip` for hover and keyboard focus; click mode is a native `details`, so both work with script off. A stored colour is mapped to one of the six tints (`pub-tint-*`, tokens only) and is never printed into CSS.
- **Info blocks**: text, image and link blocks sit on the page (`pub-info`); a heading (h2 to h4 under the page title) starts a card (`pub-group` + `pub-card`) holding the questions after it. Bare blocks have no box. Content is sanitised on the server (`sanitizeFormHtml`) and drawn as it comes.
- **FAQ**: native `details`; the search box and Expand all / Collapse all appear only once script has run.
- **Saved link card**: the link in a read-only box, a Copy button that script adds, the real expiry day (day-first) and a plain "Email me this link" form (secondary look; the page's Submit stays the one primary action). It sits outside the answers form. On a phone the buttons stack full width.
- **Drawn signature (staff)**: `.frm-signature`, an image on the paper token with alt text; never base64 text.

## Choice option editor

A choice question's options are edited as one row per option (wording, tooltip, detail text, Other box, nested picks), not as a text box with a line each. Rewording a row keeps the stored value because each row remembers which stored option it came from. Choices show as List, Buttons or Side by side (a segmented control); answer beside the label, minimum ticks and own option are toggle pills. Beside the label, choices take only the width they need unless one has a box to fill in or nested choices (then half and half). Option lists are managed in the "Option lists" dialog on the forms page; built-in lists show a lock and cannot be renamed or deleted.

## Signature box on public forms

A signature question shows a box that opens the e-signing draw, type and upload pads in a dialog, with the consent text. The saved picture is posted in a hidden field and shown in the box. The typed-name input stays as the fallback when scripts are off, and a typed name wins over a picture.
## Repeating sections on the public form, the response page and the builder

A repeating section is the questions between a start and an end marker. On the public page it is a heading and one bordered card per entry (`.pub-rep`, `.pub-rep-entry`), each titled "Director 1" by the section's entry label ("Entry 1" when it has none). Add and Remove are plain submit buttons that post the whole page to the entries route, so no answer is lost and no script is needed; Remove is not offered at the fewest entries and Add is not offered at the most. The running total sits under the entries in the quiet colour and turns to the warning tone with "This should add up to 100%." when it differs from its target (advice only). Uploads, signatures and name checks are not drawn inside a section. At 390px the entries stack and the buttons fill the width. Staff see the same entries as one card each (`.rsp-entry`) on the response and draft pages. In the builder a section is framed (`.frm-rep`), its questions carry an "In Directors" pill, and removing a marker asks first and removes both markers while the questions stay.

## Forms builder

- A question opens in a side panel with tabs General, Setup, Conditions, Record mapping, Options and (text, file and dropdown questions) Rules. It closes by its X, and asks first only when something is unsaved: changes made with plain buttons (move, remove, add, segmented choices) call `markDialogDirty`, and a save that worked sends FORM_SAVED_EVENT (useSavedToast with a ref that outlives the form). Its form is sent by hand, so a refused save keeps what was typed.
- Forms panels and cards take `frm-space` for form spacing between fields and buttons; `stack tight` keeps a label with its list.
- A file name box (`FileNameBox`) has an Insert menu (`InsertNameMenu`) of plain question labels that inserts `[key]` at the cursor.
- The shared `MenuPop` moves between its choices with the arrow keys, Home and End.
- An open menu inside a dialog or panel takes Escape first (useDismiss registers it as the top layer). Setup holds hint, tooltip, placeholder, hide label, read only, show on summary, answer key and type. Information blocks have their own fields on the General tab (the Setup tab has the shared settings); text uses the rich text editor, or an HTML source box when the stored text has formatting the editor cannot hold.
- Each canvas row has a grip (drag, or focus it and press the up and down arrow keys) and a row menu (duplicate, add question below, move up and down, remove). The canvas shows a search box when a form has more than 5 questions.
- Show or hide rules are edited as groups matched all or any, one `condition-group` per group; a rule the editor cannot hold shows a plain notice and can only be removed.
- The builder shows the publish readiness card (blockers stop publishing, warnings do not) and a Preview button; preview has a phone-width mode.
- Form page settings tab is a stack of settings cards (the shared `Card`), each saving on its own and writing its own audit entry. Form cards on the list have a `FormCardMenu` and a sort menu.

## Template editor: sections

- Two columns (`.tpl-two`, SideBySide): the section list and the chosen section's settings at the left, the text at the right. At 1100px and narrower a Sections | Text switch shows one at a time.
- The chosen section is the one the cursor is in, so list, settings and text always agree. Picking a row (`.tpl-sec-pick`, name over a muted line of its use) puts the cursor there and scrolls to it, but leaves focus on the row.
- Settings are part of the document: they are saved with the text, undone with Ctrl+Z, and sit outside the details form.
- Preview PDF of a template with sections opens a dialog with a tick for each. The ticks start as the rules and defaults decide for the sample company, one click changes one, and the preview prints exactly what is ticked. A note names each question the sample company has no answer for.
- Save template sits in a bar that stays at the foot of the editor (`.tpl-save-row.stuck`), beside what it will do: "Not saved yet. Saving makes version 5.", or "All saved. Documents already made never change." A refused save says why in the same bar.
- A rule on a field with a fixed list of answers (yes or no, a choice, the entity type, the status) picks from that list; other fields get a test and a text box. A stored code always shows as its words.
- The parts of the page that save on their own (text, field types, Word file) go through `TemplateVersionContext`'s `save`, so they wait for each other.
- A Word template's page has "Make an Oakportal version". It opens a page of its own that says what will happen, with one button, and lists the versions already made.
- A conversion report (`/convert` of the new template) goes from what matters most to least: whether both print the same words, Not carried over, Needs your eye, Carried over. Each note is a plain sentence with the places it was found under it (three, then how many more).
- Two PDFs side by side sit in a `.grid` of two cards, each with Open PDF. On a narrow screen they stack.
- The row menu of the template list: Edit (may change templates, not a Word template), Duplicate (may create them), History (everyone who sees the list), Turn on or Turn off (may change templates). A template that is off opens its own page, also while the switch says Use template.
- Turning a template on or off always goes through one dialog (TemplateSwitchDialog) and takes one press. It is named after what it does: "Use this one" (a version takes its Word template's place), "Go back to the Word template", "Turn on", "Turn off". It shows What moves or What uses it (presets, automations with an On pill, runs under way), then what the conversion from Word reported. When something stops it, the reason is in red at the top and Close is the only button.
- "Use this one" is a button on the conversion report (the primary one) and on the new template's page. The other three are in the "…" menu there.
- A Word template that is off can be downloaded but takes no new file; its page says to turn it on first.
- A field in a template or partial shows its plain name in the letters it prints in, on the green ground of a filled in field (`.oak-field-filled`, one style for both), with its code in the tooltip; the code shows while the cursor touches it (`token-decorations.ts`). A date with a look of its own shows an example: "Resolution date (25)", "(December)", "(2026)" (`fieldPlaceholder`); a leading zero ("05") is named in the tooltip only (`leadingZeroWords`). One that prints for each person has a dotted line, a selected one an edge; a repeat or a partial, which is no field, is grey. The preview PDF names a blank the same way. A field that prints only under a condition looks like any other (decided 25 Dec 2026): the condition belongs to its section, and the Sections list says it.
- The ground and edge of a field never reach to the left of it, where they would paint over the letter before; the ground reaches 2px to the right.
- The paper beside the sections keeps the width it prints on (A4 or Letter), and the left column gives way from 400 to 300px. Only on a narrower screen does the paper get smaller.
- "Details" of a template folds to one line: name, category, page size, font (`TemplateDetailsCard`). It is folded for a template that is there and open for a new one, opens by itself on a refused field, and stays as each person left it in this browser.
- What belongs together in a toolbar is one `.tpl-group`: it moves to the next row as a whole, and room, not a line, parts two groups.
- A signature block looks as it prints, line for line (`signatures/signature-lines.ts` draws both).
- On a phone the template's toolbar is one row that scrolls sideways (a library section's wraps), and its menus open at the foot of the screen.
- A reference shows its section's number, or its name when it has none, underlined with dashes; one to a deleted section is amber, and a save says how many there are.
- "Number this section" and "Start on a new page" are switches in the section's settings. A numbered section's heading (else its first paragraph) gets the number and its numbered lists count 1.1, 1.2, then (a), (i), (A). The stylesheet draws them (`.tpl-num`, `data-number`), so nobody can type in them; every section counts, on or off. A section that starts a new page has a dashed line with "New page" above it.
- A printed reference to a section the document does not have is amber, and finalising is refused until its words are changed.
- The section library is the second tab of Setup › Templates. Its list has a search at the left and the kind at the right; "Used in 4 templates" is a link in the row that names them. The page of a section (`LibraryEditor`) has its settings and where it is used at the left, a short sheet at the right, and Publish at the foot; rare things are in "…", older versions behind a History button. The left column follows the page and never scrolls by itself; on a small screen "Used in" stands under the wording. A section's name is never cut, in the list, over its page or in its box. Publish asks first only when something uses the section.
- A section that is still a Word file has an amber "Word file" beside its name, in the list and on its page. Its page has the same two columns: the wording of the file on the sheet, and Convert at the foot in the place of Publish. When it can't be converted, or a draft is open, a card over the editor says why and what to do. "Convert all Word sections" is in the "…" of the list, only while there are any.
- People read "section"; "partial" is a stored name only.
- A section that is a standard clause says so in its settings, with *Make my own copy*: the clause's wording goes into the section as an edit, saved with the template.
- Publishing a standard clause that templates use asks first and names every template it changes, also those that print it through another clause.

## New from sections

- Two equal columns (SideBySide `even`): a card per template at the left, one open at a time, with a tick per section; "Your template" at the right. A small screen shows Pick or Your template.
- A picked row (`.tpl-picked`) has its name, "From …", the choice Own copy | Standard clause, and Up and Down. Where there is no choice, one plain sentence says why. Making a clause warns in amber that the source template will use it too.
- Templates without text are left out; one quiet line says how many. Word templates sit together in one greyed card at the end.
- On a wide screen "Your template" stays in view while the list scrolls, and scrolls by itself when it is long.
- The bar at the foot says the one thing that is missing, or "3 sections ready."

## Drawers, dialogs and focus

- A drawer's content starts with `DrawerHead` (title, two lines at most, and the X), in one row that stays in view. It is the only way to close shown in the drawer: no Close button of its own, and every "not found" body draws it too. It must be a direct child of the drawer, or it stops staying in view.
- A dialog or drawer returns focus to the button that opened it, so no field it shows on opening uses `autoFocus` (the overlay focuses the first field itself). A field revealed later, by a button inside it, may.
- A button that goes away after it is used hands focus to the button that takes its place, else to its row. Do not switch a focused button off with `disabled` while it works; use `aria-disabled`.
- A wizard's Back that disappears or is switched off hands focus to the step's heading (`useFocusHeadingAfterBack`).
- `UnsavedChangesGuard` catches links, not `router.push`. An action that opens another page from a page that may hold unsaved work goes through a link it presses itself (`TemplateMoreMenu`). With `saveFirst`, a link to a History page saves the text and then opens it, without asking; when the save fails, or more was typed meanwhile, the person stays and is told why (the generated document editors).
- A choice question with its choices on the right stacks at 25% and 33% width, and whenever the form is narrower than 640px (a container query, not the screen's width).

## The document editor with live fields

- Two columns (`.live-two`): the document with its toolbar at the left; section switches, people, the questions the sections that are on need and the folded "Record details" at the right, which stay in sight and scroll by themselves. Below 860px the page is a small window that stays on top (`--live-pane`) down to the last question and follows the box one is in; `keepBoxClear` moves a box one enters out from under it and from under the bar at the foot. The bar has Save document, or "Generate" for documents not made yet. A made document's title is its own, with "Made from X, version N. No longer linked to it."
- From a box, Escape goes to its place on the page; the field menu's button goes from the page to its box.
- Every change (an answer, a tick, typing) is one step of the text editor, so Undo takes back any of them, and nothing is stored before Save. One answer's letters are one step.
- Every question says under it where its answer came from and how many places use it, or that it decides a section. The box is `LiveAnswer` (FieldInput, PersonQuestion or FeeQuestion).
- A blank in the text is orange with a dashed underline and the field's name, a value has a light green ground. The questions say the same (`answerMark`): an orange dot, an orange edge and "No answer yet", or a green dot. A question without an answer that leaves no blank, because it only decides a section, has a hollow grey dot and "No answer yet". Never colour alone. One line above the page says what the colours and the violet line mean. The marks are decorations of the editor and styles of the screen: never in what is stored, printed, sent or made into a Word file. Clicking one opens `.live-pop`: change it everywhere, or only here as my own text. A violet line stands beside a paragraph somebody rewrote. "Next blank" walks through the blanks. A detail of a person that is empty and prints nothing is no blank: "Left blank: Director address" beside the count says so and stops nothing, as do the line of the document after generating and its Details card.
- When an answer switches a section by its rule, a message says which and offers Undo. A switch somebody moved by hand is never moved for them. Text of a section that is off is kept with its edits.
- When the answer that holds the financial year changes, directors' fees read from the record turn into a marked blank; they come back when the saved year does.
- The paper of every editor (`.tpl-paper`) has the printed page's font (Gelasio, `--font-gelasio`), its level figures and its heading sizes; a test compares the two. A template with a font and spacing of its own sets them as `--doc-…` values on it (`letterVars`).
- Font and size stand after the paragraph style in every editor's toolbar (`LetterControls`): blank when the selection has several, "Template default" takes them away. The keyboard stays in the control while somebody steps through it or leaves it with Tab; Enter or a pick with the mouse goes back to the text. Those of the whole template stand beside its page size.
- "Page margins" stand under the page's font and size in the template editor (`PageMarginFields`): the workspace's, as "Workspace (25, 20, 25, 20 mm)" for top, right, bottom and left, until somebody chooses the template's own, then one box a side, in millimetres from 0 to 100; anything else puts the old margin back and says so under the box. The paper on screen takes them, or the workspace's, at once, and the width of A4 or Letter, so its lines break as in print; the letterhead stays where the workspace has it.
- The Spacing menu (`SpacingMenu`) sets the selected paragraphs: space above and under, line height, a line to sign or part the text with, and "Tab stops (pt)" from the edge of the text. What is typed counts when the menu closes, except with Escape; stops that can't be set are told in a toast. "Insert tab" puts one in, for the Tab key moves the keyboard on. A tab reaches to the next stop, then to every half inch, on screen as in print.
- Sections and the people of a list are switches (`ToggleRow`, as in e-signing), here and on a document that is not made yet; choosing templates and companies stays a tick. A required section is a switch that is on and cannot be changed, with "Required" under it. Under any other stands only what decides it, a rule; never "Template default".
- A document with only required sections lists none of them.
- A document with nothing to switch or ask takes the full width: the side must then draw nothing at all (`.live-side:empty`, `.tpl-side:empty`).
- Why a save was refused is shown inside the save bar (`EditorSaveBar` `error`), never below the document.

## History pages

- Every history page (template, standard clause, generated document) is `VersionHistory` from src/components/history under the usual page head with Back. Versions are at the left, the compare at the right, the restore bar at the foot; on a phone a Versions / Compare switch shows one half at a time.
- The state is in the address (`readHistoryView`, `historyHref`), so Back and a shared link work.
- A compare always reads from the older version to the newer, whichever was picked first: `diffHtml(older, newer)`. Removed and added words are `del` and `ins`, marked by line as well as colour. Settings are listed above the wording in plain words, never codes.
- Restore never removes anything: it saves the old version as a new one, and says so beside the button. A refused restore says why in the bar.
- A section that was a Word file is compared by the wording read from it (`readVersionWording`), and restores while its file is here.
- A Word document is compared by its words (`wordToBlocks`), and a line above the compare says that its layout is not compared.

## People and signature blocks

- In the editor of a made document each list of people has its own card ("Directors who sign" when its section has a signature block) with a switch for each person (`LivePeople`). Switching one off keeps their text for later, and a note marks who is no longer on the company record. A click on a signature block opens `.live-pop` for what its person signs as.
- A person picked by the system must match by record or by a name only one of each has. Everything else is asked: "Who signs here?" on the fields step lists each signature block with who the document says signs there, the document and the page, and a choice of signer. The card is not there when there is nothing to ask. A block nobody signs is also a warning on the review step.
- Another name typed for a listed person asks "Same person?" in the same `.live-pop`: "Same person, name corrected" or "Another person". Nothing changes until one is chosen.
- A letter that lacks somebody who joined the company says so in one sentence, with "Add them to the letter" under it and, when sending, "Prepare without them".
- A page that shows a document as it was before says so in one sentence with a "Reload the page" button beside it, and saves nothing.
- Settings of a piece in the text (a signature block) open in the side column while the piece is selected, in the place of the section's settings.
- A rule per person reads as whom the section is for ("For each director, companies only"), never as when it is on.
- Moving templates or sections to the recycle bin: `MoveToBinDialog` for one row's menu, `useTickedRows`, `TickRow` and `MoveToBinBar` for ticked rows (src/app/(staff)/setup/bin). The dialog says what stops it with links, or what is touched, and the toast has Undo. The card of such a list has the class `tick-list`: on a phone the box stands before the name and the "…" after it.
