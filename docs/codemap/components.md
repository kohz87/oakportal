# Components and styles (src/components, src/styles)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/components/auth
src/components/auth/AuthCard.tsx — White card used by auth and public pages
src/components/auth/AuthNotice.tsx — Tone-coloured notice box for auth pages
src/components/auth/PasswordRules.tsx — Live password rule checklist

## src/components/public
src/components/public/CertificateResult.tsx — Certificate check result view
src/components/public/NotActiveCard.tsx — "Not active yet" card for unbuilt client links

## src/components/shell
src/components/shell/AppShell.tsx — Staff frame: dock, top bar, tabs, content, Ask Score, search
src/components/shell/AskScore.tsx — Ask Score window state (Ctrl J); knows the open company from the path
src/components/shell/CompanySelect.tsx — Top-bar company picker; the choice is kept in the op_company cookie and filters the Companies, Tasks, Deadlines and Billing lists; "Search all companies" opens /companies
src/components/shell/Dock.tsx — Left section dock (icon and label, no collapse control, as in the mockup) / mobile bottom bar
src/components/shell/NewMenu.tsx — "New" dropdown in the top bar
src/components/shell/Notifications.tsx — Bell popover listing notification items; each item links to its record when it has an href
src/components/shell/PlaceholderPage.tsx — Header + empty state for unbuilt screens
src/components/shell/ProfileMenu.tsx — Profile popover with sign-out
src/components/shell/ScoreFab.tsx — Floating "Ask Score" pill
src/components/shell/ScorePanel.tsx — Ask Score window with the question form
src/components/shell/SearchPalette.tsx — Ctrl K jump palette
src/components/shell/SearchTrigger.tsx — Search pill that opens the palette
src/components/shell/SectionTabs.tsx — Underline tabs for the current section
src/components/shell/SetupTabs.tsx — Setup group tabs plus sub-page pills
src/components/shell/SubPagePills.tsx — Pill switcher for pages in a Setup group
src/components/shell/ThemeScript.tsx — Inline script that applies the saved theme before first paint
src/components/shell/ThemeToggle.tsx — Light/dark toggle, remembered locally
src/components/shell/TopBar.tsx — Top bar: brand, pickers, search, New, theme, bell, profile
src/components/shell/WorkspaceSwitcher.tsx — Workspace picker calling a switch action
src/components/shell/apply-theme.ts — Sets the theme on the document
src/components/shell/new-menu-items.ts — New-menu entries resolved against nav map
src/components/shell/page-badge.ts — Live badge count for a nav page
src/components/shell/palette-items.ts — Search palette filtering over nav pages + extras
src/components/shell/placeholder-href.ts — fillPath(): fills [id] segments in route paths
src/components/shell/placeholder-phase.ts — Maps nav section to workplan phase number
src/components/shell/resolve-tab-page.ts — Resolves hidden pages to their visible tab ancestor
src/components/shell/shell-keys.ts — Theme storage key and company cookie names
src/components/shell/stored-theme.ts — Reads the saved theme from local storage
src/components/shell/system-theme.ts — Reads the operating-system theme preference
src/components/shell/theme-type.ts — Theme type (light or dark)
src/components/shell/toIconName.ts — Narrows nav icon name to a known IconName
src/components/shell/types.ts — Shell types: ShellUser, WorkspaceOption, CompanyOption, BadgeInfo
src/components/shell/useDismiss.ts — Hook: close popover on outside click, Escape, route change

## src/components/ui
src/components/ui/Avatar.tsx — Initials circle
src/components/ui/Badge.tsx — Small count badge
src/components/ui/Button.tsx — Button with variants and sizes
src/components/ui/ButtonLink.tsx — Link styled as a button
src/components/ui/Card.tsx — Card with title, subtitle, actions
src/components/ui/Chip.tsx — Toggle chip
src/components/ui/ChipGroup.tsx — Single or multi-select chip set
src/components/ui/ColumnsChooser.tsx — Columns n/total button and checkbox popover
src/components/ui/CompanyMark.tsx — Coloured company initials tile
src/components/ui/EditRowLink.tsx — Small Edit button for the last cell of a table row
src/components/ui/column-class.test.ts — Tests for column-class
src/components/ui/column-class.ts — Class names for a DataTable column (numeric, nowrap, grow)
src/components/ui/DataTable.tsx — Generic table with column defs, visible-keys filter and row actions
src/components/ui/Dialog.tsx — Modal dialog
src/components/ui/Drawer.tsx — Side drawer
src/components/ui/EmptyState.tsx — Empty-state block with icon
src/components/ui/Field.tsx — Labelled form field wrapper
src/components/ui/Icon.tsx — Renders an icon by name
src/components/ui/KeyValue.tsx — Label/value pair list
src/components/ui/ListRow.tsx — List row with title, subtitle, right slot, optional link
src/components/ui/PageHead.tsx — Page header: breadcrumb, title, actions
src/components/ui/Pill.tsx — Tone-coloured pill
src/components/ui/ProgressBar.tsx — Percent bar
src/components/ui/SearchBox.tsx — Search input
src/components/ui/SegmentedControl.tsx — Segmented button group
src/components/ui/SelectInput.tsx — Select element from options
src/components/ui/Stat.tsx — KPI tile (hero, active, link)
src/components/ui/StatRow.tsx — Responsive row of Stat tiles
src/components/ui/StatusPill.tsx — Pill coloured by status
src/components/ui/Stepper.tsx — Step indicator
src/components/ui/Tabs.tsx — Tab bar
src/components/ui/TextArea.tsx — Styled textarea
src/components/ui/TextInput.tsx — Styled text input
src/components/ui/Toast.tsx — ToastProvider and toast display
src/components/ui/ToastContext.ts — Toast context and ToastApi type
src/components/ui/buttonClasses.ts — Button variant/size to class names
src/components/ui/cell-content.ts — Renders a table cell value, with a dash for empty
src/components/ui/column-storage-key.ts — localStorage key for a table's saved columns
src/components/ui/companyPalette.ts — Stable colour pair per company id
src/components/ui/cx.ts — Class-name joiner
src/components/ui/data-table-types.ts — Column type for DataTable (label, numeric, width)
src/components/ui/icons.ts — ICONS map of SVG markup from the prototype
src/components/ui/index.ts — Barrel: import UI from "@/components/ui"
src/components/ui/initials.ts — Initials from a name
src/components/ui/pick-visible-columns.test.ts — Tests for pickVisibleColumns
src/components/ui/pick-visible-columns.ts — Filters DataTable columns to the visible keys
src/components/ui/read-stored-columns.test.ts — Tests for readStoredColumns
src/components/ui/read-stored-columns.ts — Reads saved column keys for a table
src/components/ui/default-storage.ts — The browser localStorage, or null when unavailable
src/components/ui/resolve-visible-columns.test.ts — Tests for resolveVisibleColumns
src/components/ui/resolve-visible-columns.ts — Works out which column keys to show (required ones stay)
src/components/ui/statusLabel.ts — Readable label for a status key
src/components/ui/statusTone.ts — Status word to pill tone
src/components/ui/use-column-visibility.ts — Hook: visible columns for a table, saved in the browser
src/components/ui/useFocusTrap.ts — Hook that keeps Tab focus inside a panel and makes the rest of the app inert
src/components/ui/useOverlay.ts — Hook shared by Drawer/Dialog: Escape and focus
src/components/ui/useToast.ts — Hook to show a toast

## src/styles
src/components/ui/write-stored-columns.ts — Saves column keys for a table
src/components/ui/with-search-param.ts — Returns a query string with one parameter set, or removed when blank
src/components/ui/with-search-param.test.ts — Tests for withSearchParam
src/components/ui/use-url-filter.ts — Hook returning setFilter(key, value): changes one URL search parameter with router.replace
src/components/ui/InlineSearch.tsx — Compact search box for the .tools row; submits to the URL on Enter
src/components/ui/FilterPopover.tsx — The "Filters" pill button with an active count that opens a small popover of filter fields
src/components/ui/ActiveFilterChips.tsx — Row of removable chips for active filters; each chip links to the same page without that filter
src/styles/auth.css — Sign-in and public page styles
src/styles/base.css — Reset, typography, focus, reduced motion
src/styles/companies.css — Client page head (co-head, co-meta, pills, owner line), company form grid and fields, Companies list split layout with sticky side column and phone table cards
src/styles/contacts.css — Contact page hint, error and layout helpers
src/styles/controls.css — buttons, inputs, pills (including .pill-wrap), toggles and other controls
src/styles/data.css — Tables, lists, stats, bars, empty states, steppers
src/styles/documents.css — Viewer, signing, wizard, PDF preview styles
src/styles/index.css — Entry: fonts, then all sheets in cascade order
src/styles/layout.css — App shell, main column, grids, page head
src/styles/nav.css — Dock, top bar, section tabs, search palette
src/styles/overlays.css — Scrim, modal, drawer, toast
src/styles/score.css — Ask Score window, hand-to-Score button and working strip
src/styles/tokens.css — Design tokens (light-dark colours, radii)
src/styles/utilities.css — Small shared layout and card utility classes
src/styles/esigning.css — `touch-action` overrides for the field page and field boxes.
src/styles/esigning-sign.css — styles for the signing document pages and field boxes.

## src/styles
src/styles/work.css — Work screens: tasks, pipelines, deadlines, services, and the Setup > Services screens (rules, catalog, calendar)
src/styles/filters.css — Styles for the Filters popover, inline search and active filter chips

## Phase 3: documents (vault, requests, templates, generation)

src/components/editor/editor-extensions.ts — The editor's nodes and marks. Everything it can produce is rendered by src/lib/templates/render-node.ts
src/components/editor/EditorToolbar.tsx — The formatting toolbar. Placeholders and partials are inserted as tokens the renderer fills in later
src/components/editor/heading-value.ts — The paragraph style at the cursor, for the style select
src/components/editor/paragraph-node.ts — A paragraph holding one line of text, such as a partial reference or a repeat-block line
src/components/editor/PartialMenu.tsx — Insert menu for partial references ({{> name}}). Each partial is inserted as its own paragraph
src/components/editor/PlaceholderMenu.tsx — Insert menu for field placeholders and repeat blocks, from the same catalogue the data builder uses
src/components/editor/RichEditor.tsx — The Word-style editor: a sticky toolbar above an A4-width page. The page scrolls with the screen;
src/components/editor/set-heading.ts — Applies a paragraph style to the cursor's block
src/components/editor/text-node.ts — A plain text node for inserting a token or a line of text
src/components/editor/ToolbarButton.tsx — One toolbar command. Active state is shown with aria-pressed, which the stylesheet turns into the dark pill
src/styles/templates.css — Templates
src/styles/vault.css — Vault

## Forms and intake (added with the forms and intake build)
src/styles/intake.css — Intake inbox and BizFile upload
src/styles/billing.css — banner tints (import it in `src/styles/index.css`)
src/styles/money.css — Styles for the money screens (agreements, exchange rates, chart of accounts); imported in src/styles/index.css.
src/styles/home.css — new: Home-only classes (hero, summary card, rows, day groups, Score strip)
src/styles/people.css — Users and roles screens (five-column permission matrix, roles list) and the signature specimen cards and drawing pad
src/components/score/HandToScoreButton.tsx — Secondary button that hands a record to Score and shows the result.
src/components/score/HandToScoreSlot.tsx — Server slot that shows the hand-to-Score button only when its trigger is on and the person is not an agent.
src/components/score/ScoreWorkingSlot.tsx — Server slot that loads the recent Score jobs for a record and shows the working strip.
src/components/score/ScoreWorkingStrip.tsx — "Score is working on" strip of recent jobs.
src/components/score/home/HomeApproveButton.tsx — Approve and send button for Score's draft on the Start here card.
src/components/score/home/HomeHandButton.tsx — Let Score prepare it button on the Start here card.
src/components/score/home/HomeManualButton.tsx — Do it myself button that remembers the choice per person and item.
src/components/score/home/ScoreDraftBox.tsx — Start here box for Score's draft: summary, approve, edit, do it myself.
src/components/score/home/ScoreOfferBox.tsx — Start here box offering Let Score prepare it or Do it myself.
src/components/score/home/ScorePlainBox.tsx — Start here plain box with the Open link and, when Score is off, the connect line.
src/components/score/home/ScoreWorkingBox.tsx — Start here box while Score is preparing, with Do it myself instead.
src/components/score/home/StartHereScoreBox.tsx — picks the Start here box from the Score state.
src/components/shell/ask-score/AskScoreAskedNote.tsx — "Asked Score" note with a link to Score.
src/components/shell/ask-score/AskScoreQuestionForm.tsx — Ask Score question form that calls the action.

## src/components/shell

## Preview as client
src/components/public/PreviewBanner.tsx — Banner and Back button on a staff preview of a client page
src/components/public/PreviewFreeze.tsx — Switches off every control inside a previewed client page
