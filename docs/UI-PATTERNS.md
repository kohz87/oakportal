# UI patterns

The shared classes and components every screen uses. Each one mirrors a class or helper in the approved mockup (prototype-v14/index.html). Use these; do not add a second class for the same job. Shared CSS lives in src/styles/{tokens,base,layout,controls,data,nav,overlays}.css, utilities.css and touch.css (imported last); module CSS files hold only what is specific to one module.

## The round-4 rule: default look matches the mockup

The default look of every screen matches the mockup. A working feature the mockup does not show is not deleted; it moves behind a control the mockup already has:

- a row "..." menu where the mockup has one, otherwise one More menu per card or page head;
- a row click into the drawer or detail page;
- the toolbar's Filters popover where the mockup has a popover.

Nothing users can do today is removed; only where it sits changes. Use MoreMenu (src/components/ui/MoreMenu.tsx, exported from "@/components/ui"): <MoreMenu label="More actions for X">{(close) => ...items...}</MoreMenu>. It is a small "..." button that opens a .pop menu and closes on an outside click or Escape. A rarely used form field the mockup lacks goes in a <details> fold inside its card (the workspace settings page folds Firm address, UEN and Time zone).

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
- Row colours (768px and up; phone cards keep their hairlines): every body row alternates a faint tint (`--stripe`), a clickable row (`tr.click`) darkens on hover (`--rowHover`; a row that does nothing does not look clickable), and a row whose tick box is on shows the selected tint (`--chosenBg`). They are one custom property, `--row-bg`, on the row, so the pinned action cell paints the same colour. Header and foot rows are never striped. Colours come from tokens; they mix the ink and card colours, so they work in the dark theme.
- Column widths can be dragged. Every labelled column of every table has a grip on its header cell's right edge (a line shown on hover and keyboard focus, `cursor: col-resize`): drag it, or focus it and press Left/Right (16px, Shift 64px), double-click it or press Home to reset the whole table. The column next to it gives or takes the width, so the table keeps its card's width and never scrolls sideways because of a drag; if a column then comes or goes (the Columns chooser, Show all columns, select mode, a wider window) the dragged widths stop applying until the next drag or reset, so no column is squeezed to nothing; no column goes under 64px (or its own minimum). The tick box, the actions column and unlabelled columns have no grip. Phone cards have none. Pass `tableId` (the same id as the column choices) to `DataTable` to save the widths in this browser with those choices (`oakportal.colwidths.<id>`); without it they last for the visit. MergeCompareDialog and the Ask Score answer tables are striped but not resizable (a fixed side-by-side comparison; generated text).
- Tablets (768 to 1279px): compact rail, Ask Score in the top bar. Pickers fold into one button up to 1099px; the top bar is one row from 768px.
- Main and side column: a `.row` with a `.side-col` sits side by side from 960px (side column narrower); nothing to add on the page. A stepper with long labels goes in `<div className="steps-line">` so each label stays on one line.
- .mut: muted text anywhere (colour only). Inside a table it is also 13px (.t .mut).

## Lists and rows

- ListRow (src/components/ui/ListRow.tsx) mirrors li(): bold ink title, muted subtitle, right slot; with href the whole row is the link. boxed adds the .li.boxed look (padding 12px 14px, radius 14px, no bottom hairline, 8px gap between rows), the class form of the mockup's .li[style*="background"] and .li[style*="border:"] rules. Give a boxed row its own background or border through a module class (the mockup sets them inline). Rows that still carry the mockup's inline-style selectors keep working, but new code uses boxed.
- CompanyMark (src/components/ui/CompanyMark.tsx) mirrors .cmk: a solid-colour tile with white initials, 28px; inside .irow (the dashboard rows, HomeItemRow) it is 36px with radius 11px. The colour is stable per id.

## Toggle pill

- TogglePill (src/components/ui/TogglePill.tsx): an on/off switch with its label, for every setting or option that is on or off (settings pages, connector forms, wizard options, builder options, on/off filters and view modes).
- A checkbox stays only for: picking rows or several things from a list (including the role permission grid and the checklist ticks), a consent or acknowledgement, and yes/no fields on forms, PDFs and document values. tests/no-stray-checkboxes.test.ts lists the files allowed one.
- Props: label, checked with onChange(next), or defaultChecked; description (muted second line), disabled, name and value (posted by the checkbox itself), id, className, title, hideLabel (label for screen readers only), aria-label.
- It is a label around a real checkbox with role="switch", so forms post, reset and report changes natively, and Space and Enter toggle it. Never put it inside another label or a Field. Focus ring, disabled state and dark theme come from controls.css; touch screens get 44px.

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
- Tabs: .tabs with buttons or links (.tabs a matches .tabs button). Section tabs are .ssn / .subnav. Segments: .seg with buttons or links (.seg a lives in controls.css).
- Many items with long names (the documents of an envelope on the signing page): a picker button "Document 1 of 3: <name>" that opens a list, not tabs. Names are one line with an ellipsis and the full name as a tooltip.
- Searchable code picker: a long reference list (the SSIC codes) is a combobox, not a select. SsicCombobox is one text box (role combobox) with a .cpick-list listbox of "62011 · Software development" rows; it searches on the server (200 ms after typing, 20 rows), matches code and description, and shows Searching…, No code matches and a failure line. Choosing fills the sibling description box, which stays editable; a code typed in full (5 digits) is kept even when the list does not have it. Arrows, Enter, Escape and Tab work; the list never grows wider than the screen.
- Wizard step 3 (Place fields) is the exception: the tester asked for panel tabs there (DocumentTabs), which wrap into rows; a tab without a Signature field shows a warning icon with a tooltip.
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
- Every date field is a DateInput (src/components/ui/DateInput.tsx), a date and time field a DateTimeInput. They show and accept "1 Dec 2026" and day-first "01/12/2026" (never month first), and short years ("1/12/26", "28sep25": the 100 years ending 20 years from now, so 85 is 1985 and 46 is 2046). A click anywhere in the box, or on the calendar button, opens our own calendar (DateCalendar, not the browser's); ArrowDown opens it and moves in, arrows move a day or week, PageUp and PageDown a month (Shift: a year), Home and End the week, Enter or Space picks, Escape closes (one press closes only the calendar, even in a dialog) and focus returns to the box, Tab moves on. They post YYYY-MM-DD (or YYYY-MM-DDTHH:mm), so servers are unchanged. Text that is not a date is posted as typed so the server refuses it. A native type="date" or "datetime-local" input is banned (tests/no-native-date-inputs.test.ts).
- Codes never reach the screen (audit 1.10). Turn a code into words with codeLabel (src/lib/labels/code-label.ts; corrections in code-label-map.ts); services write words into audit summaries. tests/no-raw-codes-in-ui.test.ts fails on an ALL_CAPS code written as JSX text.

## Typed values and people (Generate documents)

- A value's control comes from its field type (src/lib/templates/fields): DateInput, TimeInput (free typing plus a list of times, never a native time input), a number or "S$" amount box, a tick box for yes or no, a textarea, or a dropdown with "Choose…". A type is set on the template's "Field types" card; a type only guessed from the name picks the control and never refuses a value. FieldInput draws all of them.
- A long pick list that stays on the page (no reload) is 20 to a page with `Pager` and its `onPage`; keep what is chosen in view (removable chips and a "Selected (N)" view). The lists in the e-signing "Add documents" card and the SharePoint folder dialog are 10 to a page: rows are two lines, inside a card or dialog.
- A control's problem sits inside its `Field`, linked with `aria-describedby`. With `onPage`, `Pager` keeps both buttons (aria-disabled at the ends) so keyboard focus stays.
- A folder path is `PathCrumbs` (src/components/ui/PathCrumbs.tsx): every part but the current one is a button, a part above where the person may go is plain text, and on a narrow screen the middle folds into a "…" menu. A clickable path part or folder name is underlined (always, and on hover and focus); the current folder and text-only parts are not.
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
- A card that holds what the person has chosen (documents in the envelope, signers) takes `className="card-chosen"`: an accent tint from the tokens (`--chosenBg`). Cards to choose from stay white.
- A list of people with long details shows name and address closed, in a native `<details>` (`.esg-who`), so it opens by click, Enter or Space.

