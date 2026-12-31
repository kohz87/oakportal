# Components and styles (src/components, src/styles)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/components/auth
src/components/auth/AuthCard.tsx — White card used by auth and public pages; `wide` for a page-width card, `size="form"` for a public form (logo beside the title and subtext), `brand` for a logo or no mark
src/components/auth/AuthCard.test.tsx — Test: the card's size, brand and mark options
src/components/auth/AuthNotice.tsx — Tone-coloured notice box for auth pages
src/components/auth/PasswordInput.test.tsx — Tests for the Show / Hide password box
src/components/auth/PasswordInput.tsx — A password box with a Show / Hide button
src/components/auth/PasswordRules.test.tsx — Tests for the password rules checklist
src/components/auth/PasswordRules.tsx — Live password rule checklist

## src/components/editor
src/components/editor/fields/FieldDialog.tsx — Makes a field, or changes one: its name, what is asked, and under More what stands under its box and its usual answer
src/components/editor/fields/FieldList.tsx — What Insert field offers: a new field first, then those of this text, then what the records fill in
src/components/editor/fields/PersonGroupsField.tsx — Who may be picked for a question that asks for a person
src/components/editor/fields/add-fields.ts — The same step, with these fields made in the text too
src/components/editor/fields/date-look-example.ts — How a date prints in a look, by an example
src/components/editor/fields/FieldClashDialog.tsx — Asks what to do with a section of the library, or with copied words, that have a field of the same name for something else
src/components/editor/fields/PasteFields.tsx — Lets the fields made in a text go along with its words when they are copied into another template or section, and asks when one clashes
src/components/editor/fields/copied-fields.ts — The fields that came with copied words, read as strictly as a text that is saved
src/components/editor/fields/date-in-look.ts — A day as it prints in one of the looks a date can have
src/components/editor/fields/keep-menu-in-window.ts — For the ref of a menu that opens under its button: moves it up as far as it has to so that all of it is in the window
src/components/editor/fields/clear-of-mark.ts — How far a menu moves sideways so that it does not lie over the place it is opened for
src/components/editor/fields/clear-of-mark.invariants.test.ts — Property test: never over that place, always in the window
src/components/editor/fields/FieldCard.tsx — What the field under the mouse or the cursor is, beside it: where it comes from, needed or not, used how often
src/components/editor/fields/insert-place.ts — Where a field goes in: the selected words, else the cursor, but never the middle of a word or of another field
src/components/editor/fields/word-end.ts — Where the word ends that a place is in the middle of; an amount, a date or an address counts as one word
src/components/editor/fields/place-words.ts — Where a field goes in, in words, for a narrow window
src/components/editor/fields/insert-place.invariants.test.ts — Property tests of that place
src/components/editor/fields/insert-marker.ts — Editor extension: shows that place while the field menu or New field is open
src/components/editor/fields/go-to-insert-place.ts — The way of the cursor there, for the step that puts the field in, and the space that goes before a field that came out of a word
src/components/editor/fields/paste-with-fields.ts — Copied words that go in where the cursor is, with what the fields made in their text are, in one step for Undo
src/components/editor/fields/field-form.ts — What the box for a field holds while somebody fills it in
src/components/editor/fields/editor-field-names.ts — What the fields of the text in an editor are called, worked out once for each text
src/components/editor/fields/field-places.ts — Where a field is used in a text: in how many places of its words (a signature's line counts as one), the names of the sections they stand in, and the sections it turns on
src/components/editor/fields/field-tokens.ts — Where a field stands in the words of a text, first to last
src/components/editor/fields/field-used-text.ts — Where a field is used, in words
src/components/editor/fields/fields-in-text.test.ts — Tests: fields made, renamed, changed and removed in the editor, each one step for Undo
src/components/editor/fields/kind-of-words.ts — What somebody most likely means to ask when they make a field of these words, with the words as its usual answer the way its box holds it: "S$1,200" is an amount, "3" a number, "5 January 2027" a date, which keeps the look it is written in
src/components/editor/fields/remove-field.ts — Takes a field out of a text: what it is, each place of it in the words, and the rules that read it, whose sections then start as they are set
src/components/editor/fields/selected-words.ts — The selected words when they can become a field: some of one line, without a field or a piece among them
src/components/editor/fields/write-field.ts — Keeps what a field is with the text, in the place of what it was, and with put puts it where the cursor is (a date in the look that was picked), in the place of the selected words, of which before stays: one step for Undo
src/components/editor/library-document.ts — The top of a section of the library: plain blocks, and the fields made in it (own-fields/)
src/components/editor/live-problems.ts — Shows a value that can’t be used as a blank is shown, with why in its tooltip
src/components/editor/live-problems.test.ts — Test: a value that can’t be used is orange with why, on the paper and beside it
src/components/editor/piece-rows.ts — The rows of the list of sections: each section with the parts that stand under its heading (group-parts.ts), as they are in the editor
src/components/editor/pasted-fields.invariants.test.ts — Property test over pasted texts: a known field becomes the field, an unknown one stays words and is named, none is a link
src/components/editor/row-of-piece.ts — The row of the list a section belongs to, by id: its own, or that of the heading it stands under
src/components/editor/set-section.ts — Gives a section of the list, with what stands under its heading, other settings (parts, from set-group-attrs.ts)
src/components/editor/EditorHistoryButtons.tsx — Undo and Redo buttons of the document editor
src/components/editor/TableEditButtons.tsx — Add or delete rows, columns and the table, shown inside a table
src/components/editor/editor-document-buttons.test.tsx — Tests the undo, redo and table buttons
src/components/editor/editor-extensions.test.ts — Tests that only document mode keeps pictures, colours and font sizes
src/components/editor/field-node.ts — A live field in the text: holds only its key and shows the document's value
src/components/editor/flatten-pasted-sections.ts — What is pasted into a live document arrives as text: the frame of a section it came in is taken off, because the document's sections are set
src/components/editor/insert-signature.ts — Puts a signature block after the paragraph the cursor is in, and selects it so that its settings open
src/components/editor/keep-live-sections.ts — After an edit that took a section away (everything selected and deleted or typed over) or split one, puts the sections back that the document has on: each once, in its order
src/components/editor/live-decorations.ts — What the editor of a live document draws over the text
src/components/editor/live-document-node.ts — The top of a live document: sections only, or plain blocks when its template had none, so a section that comes back always has one place between its neighbours
src/components/editor/live-editing.invariants.test.ts — Property tests: whatever is typed, ticked, answered or undone, a live document can be saved; undo, own text, next blank
src/components/editor/live-people-editing.test.ts — Tests people and signature blocks in the live editor: Undo, own wording, blanks
src/components/editor/live-signature-node.ts — The signature block of a made document, drawn as it prints
src/components/editor/live-upkeep.ts — Draws the values, opens a clicked field, keeps the sections whole and signature blocks apart, copies and pastes fields
src/components/editor/keep-signature-ids.ts — Gives a signature block that was pasted, dragged or joined into a section an id of its own
src/components/editor/keep-signature-ids.test.ts — Tests the ids of signature blocks through deleting, pasting, Undo and switching sections
src/components/editor/signatures-by-section.ts — The ids of the signature blocks of each section, and where each stands
src/components/editor/made-text-keys.ts — How every line of the document read when it was made, sections that were off too
src/components/editor/next-blank-pos.ts — Where the next field without a value stands after the cursor, starting again at the top after the last one; null when none is left
src/components/editor/node-fields.ts — The fields a piece of a live document shows: its own, or those in what a signature block signs as
src/components/editor/put-live-document.ts — One change to the editor that brings it to this document: sections come, go and move, the values follow, and the cursor stays with its words
src/components/editor/put-live-document.invariants.test.ts — Property tests: a document read again, and any change made from the list of sections, stands on the page as it is
src/components/editor/date-look.invariants.test.ts — Property test: a date shows as it prints in every look
src/components/editor/put-node-after.ts — Puts a block after the one the cursor is in, at the nearest level that may hold it
src/components/editor/read-field-attrs.ts — The field a pasted or printed element stands for, or null
src/components/editor/read-live-editor.ts — The editor's document as it is stored: the text, and beside it the values the editor keeps on its top node
src/components/editor/read-signature-attrs.ts — The settings of a pasted signature block, or false when they are not valid: the block is then left out
src/components/editor/selected-signature.ts — The signature block that is selected as one piece in the editor, with its place and settings, or null
src/components/editor/set-signature-attrs.ts — Changes settings of one signature block, and keeps it selected so that its settings stay open
src/components/editor/settle-pasted-fields.ts — Pasted HTML with only the fields this document has too
src/components/editor/shown-field-text.ts — The words a field shows, for copying it as text: its value, or its name in brackets while it is blank
src/components/editor/signature-editing.test.ts — Tests adding, selecting, changing and pasting a signature block in the editor
src/components/editor/live-signature-lines.ts — The lines of a signature block of a made document, with its person and blanks
src/components/editor/signature-node.ts — The signature block as an editor node: one piece between the paragraphs
src/components/editor/text-block-key.ts — What a line of text says, for telling whether it is still as it was made
src/components/editor/text-ink.ts — Editor extension of the template editor: keeps the few colours of words a Word file may give a template
src/components/editor/text-ink.test.ts — Tests that a colour of our list stays through a save and a copy, and that no other gets in
src/components/editor/write-own-text.ts — Puts these words in the place of the field at pos, looking as the field did, so that place no longer follows the value
src/components/editor/agreement-node.ts — The services, fee table or companies of an engagement letter as an editor node: one piece, drawn as it prints
src/components/editor/agreement-editing.test.ts — Tests adding, changing, deleting and pasting an agreement block in the editor
src/components/editor/insert-agreement.ts — Puts an agreement block in the standard layout after the paragraph the cursor is in, and selects it
src/components/editor/read-agreement-prints.ts — What a pasted agreement block prints, or false when it is not valid: the block is then left out
src/components/editor/selected-agreement.ts — The agreement block that is selected as one piece in the editor, or null
src/components/editor/set-agreement-prints.ts — Changes what one agreement block prints, and keeps it selected so that its settings stay open
src/components/editor/DocumentFontsProvider.tsx — Tells every document editor inside which fonts it can offer
src/components/editor/document-fonts-context.ts — The context behind DocumentFontsProvider: the fonts whose files are on this server
src/components/editor/FontSelect.tsx — The list of fonts; one in use stays in it even when its file is not on this server
src/components/editor/SizeBox.tsx — A size in points: typed, picked from the list, or stepped through with the arrow keys
src/components/editor/LetterControls.tsx — The font and size of the selected words, in the toolbar of every document editor
src/components/editor/letter-controls.test.tsx — Tests how the font list and size box are drawn: fonts offered, mixed selections, Template default
src/components/editor/letter-decorations.ts — Draws a paragraph, heading or list item in the font and size all its words share, so its number follows; never stored
src/components/editor/letter-editing.test.ts — Tests setting and showing fonts and sizes, typed sizes, Undo, and text pasted from Word
src/components/editor/read-typed-size.ts — A size a person typed ("10,5", "11 pt") as the nearest one text can have, or null
src/components/editor/selection-letter.ts — The font and size of the selected words or of what is typed next; null when there are several
src/components/editor/set-letter.ts — Gives the selected words, or what is typed next, a font or size, or takes it away
src/components/editor/set-page-letter.ts — Sets the font and spacing of the whole template, as one step for Undo
src/components/editor/settle-pasted-letter.ts — Pasted HTML with only the fonts and sizes Oakportal has, put on the words themselves
src/components/editor/text-letter.ts — Editor extension: keeps the font and size of words, and cleans those of pasted text
src/components/editor/field-place.ts — Where the text first shows this question, or null when it does not
src/components/editor/live-editor-json.ts — A live document as the editor would hand it back untouched. The editor fills in what a stored text leaves out, so two documents are compared only in this form
src/components/editor/live-place.ts — Give a transaction this with a field's key, or null, to mark the places of the box somebody is in

## src/components/public
src/components/public/NotActiveCard.tsx — Plain card shown on a signing link that is not active (unknown, voided or expired)
src/components/public/PublicFooter.test.tsx — Tests that the client page footer names the firm only when given one
src/components/public/PublicFooter.tsx — Footer of client pages: Oakportal, then the workspace's firm name when the page knows it

## src/components/shell
src/components/shell/AppShell.tsx — Staff frame: dock, top bar, tabs, content, Ask Score, search
src/components/shell/AskScore.tsx — Ask Score window owner (Ctrl J or the open event, ignored while a dialog is open); state in askScoreWindowReducer; knows the open company from the path
src/components/shell/BackFromMissing.test.ts — tests Back on the not-found page
src/components/shell/BackFromMissing.tsx — Back on the not-found page, which also forgets that address
src/components/shell/BackScopeProvider.tsx — tells the pages below whose trail and list memory these are
src/components/shell/BackTrail.tsx — records addresses, scroll and Back clicks, and restores scroll
src/components/shell/CompanySelect.tsx — Top-bar company picker (full names); the choice is kept in the op_company cookie and filters the Companies, Tasks, Deadlines, Billing, E-signing, Services, Contacts and Generated documents lists; listed A to Z, type to search every company, arrow keys move, Enter or a click picks, and emptying the box does not change the choice
src/components/shell/sort-company-options.ts — sortCompanyOptions(): companies A to Z by name for the company selector
src/components/shell/sort-company-options.test.ts — Tests for sortCompanyOptions (A to Z, capitals ignored, steady order)
src/components/shell/Dock.tsx — Left section dock (icon and label, no collapse control, as in the mockup) / mobile bottom bar; lit by dockSection (profile pages light nothing); a badge may give its own link
src/components/shell/Dock.test.tsx — Tests that the dock follows a badge's link, and where the Work badge goes for late tasks, filings and both
src/components/shell/NewMenu.tsx — "New" dropdown in the top bar with the entries this person may create; hidden when there are none; the e-sign entry carries the company and the way back
src/components/shell/NewMenu.test.tsx — Tests that the New button hides with nothing to create and the e-sign link carries the way back
src/components/shell/new-menu-href.ts — adds the company and the way back to the New menu's e-sign link
src/components/shell/new-menu-href.test.ts — Tests that link
src/components/shell/Notifications.tsx — bell with an unread count badge and a popover; items and "Mark all as read" are remembered as read in this browser, per person and workspace
src/components/shell/ProfileMenu.test.tsx — Tests that the profile menu always lists Saved conversations
src/components/shell/ProfileMenu.tsx — Profile popover: name and role, signature specimen, Saved conversations, client-link preview, dark-mode toggle, change password and a red Log out
src/components/shell/ScoreFab.tsx — Round "Ask Score" button shown while the window is hidden (words on hover or focus)
src/components/shell/ScoreTopButton.tsx — Ask Score button in the top bar for narrow screens, where the round button is not drawn
src/components/shell/ScoreTopButton.test.tsx — Tests for the top-bar Ask Score button (connected and not connected)
src/components/shell/focus-score-opener.ts — focusScoreOpener(): hands focus to whichever Ask Score opener is on screen
src/components/shell/ScorePanel.tsx — Ask Score window: header with Settings, Maximise/Restore, minimise (keeps the typed question) and Close (discards it); sits below the top bar and keeps it usable beside the side sheet; modal (focus trap, rest of the page inert, Escape minimises) when it covers the page; hides itself when minimised; one not-connected block with Connect Score, or the connected body (AskScoreConnected)
src/components/shell/SearchPalette.tsx — Ctrl K jump palette over pages, plus clients and people found on the server as you type
src/components/shell/SearchTrigger.tsx — Search pill that opens the palette
src/components/shell/TopBarPickers.tsx — Workspace and company pickers: inline from 1100px, one icon button below that (a popover on tablets, a row under the bar on phones and at high zoom; closes on Escape, outside click, page change and after a pick)
src/components/shell/TopBarPickers.test.tsx — Tests the narrow-screen company button icon
src/components/shell/company-scope-cookie.test.ts — Tests for the company choice cookie text
src/components/shell/company-scope-cookie.ts — Cookie text that keeps the top-bar company choice, or removes it for all companies
src/components/shell/open-ask-score.ts — openAskScore(): opens the Ask Score window from any client component through a window event
src/components/shell/profile-menu-links.ts — Paths the profile menu and the search palette link to (signature, Business Assistant, client-link preview, change password)
src/components/shell/SectionTabs.tsx — Underline tabs for the current section (none on Home and profile pages)
src/components/shell/SetupTabs.tsx — Setup group tabs plus sub-page pills
src/components/shell/SubPagePills.tsx — Pill switcher for pages in a Setup group
src/components/shell/TabBadge.tsx — the count on a tab or pill, with a tooltip and accessible name saying what it counts
src/components/shell/TabBadge.test.tsx — tests for TabBadge
src/components/shell/ThemeScript.tsx — Inline script that applies the saved theme before first paint
src/components/shell/ThemeToggle.tsx — Sun/moon button in the top bar (hidden on phones, where the profile menu toggle is used), in step with the profile menu toggle

src/components/shell/TopBar.tsx — Top bar: brand, pickers (inside TopBarPickers; workspace picker only with 2+ workspaces), search icon on phones, New (only what the person may create), theme, bell, profile
src/components/shell/TopBarHeight.tsx — Publishes the sticky top bar's height as --top-h so the Ask Score sheet and sticky side cards start below it
src/components/shell/sticky-bar-height.ts — stickyBarHeight(): the height a sticky bar takes from the top (0 once it scrolls away)
src/components/shell/sticky-bar-height.test.ts — Tests for stickyBarHeight
src/components/shell/TruncationTitles.tsx — Gives text the page cuts short (and table cells that carry data-full) (long names, details, menu lines) its full text as a hover title only while the pointer is on it
src/components/shell/is-text-cut.ts — isTextCut(): true when an element's text does not fit its box
src/components/shell/is-text-cut.test.ts — Tests for isTextCut
src/components/shell/WorkspaceSwitcher.tsx — Workspace picker (the narrow .cosel.ws-sel select, so search keeps its row at 768) calling a switch action
src/components/shell/apply-theme.ts — Sets the theme on the document
src/components/shell/back-trail-wiring.test.ts — Tests Back from the shell's recorder to the button
src/components/shell/read-theme.ts — The page theme: the data-theme attribute, else the system preference
src/components/shell/save-theme.ts — Applies and remembers a theme choice and tells every toggle
src/components/shell/new-menu-items.ts — New-menu entries resolved against nav map, each with the permissions it needs
src/components/shell/new-menu-items.test.ts — Tests the New menu targets and permissions
src/components/shell/page-badge.ts — Live badge count for a nav page
src/components/shell/priority-scroll-left.ts — priorityScrollLeft(): the scrollLeft that brings a tab fully into view in a sideways-scrolling strip, clear of the scroll arrows by an inset
src/components/shell/priority-scroll-left.test.ts — Test: sideways tab scrolling moves the least needed
src/components/shell/priority-scroll-edges.ts — priorityScrollEdges(): which sides of a sideways-scrolling tab strip still hide tabs
src/components/shell/priority-scroll-edges.test.ts — Test: the left and right scroll cues
src/components/shell/PriorityCue.tsx — The arrow button at either end of a sideways-scrolling tab strip; it scrolls the strip
src/components/shell/PriorityCue.test.tsx — Tests: the arrow buttons and where they sit
src/components/shell/palette-items.ts — palette items: visible pages first ("Dashboard"), then hidden jump pages, then found clients and people
src/components/shell/resolve-tab-page.ts — Resolves hidden pages to their visible tab ancestor
src/components/shell/shell-keys.ts — Theme storage key and change event, company cookie names, and the open-search and open-Score events
src/components/shell/subscribe-theme.ts — Subscribes to theme changes for useSyncExternalStore
src/components/shell/system-theme.ts — Reads the operating-system theme preference
src/components/shell/theme-type.ts — Theme type (light or dark)
src/components/shell/use-palette-search.ts — Hook: clients and people for the typed text, fetched after a short pause, newest answer wins
src/components/shell/use-theme.ts — Hook: the current theme and a toggle, shared by every toggle on the page
src/components/shell/useDismiss.escape.test.ts — Tests that Escape closes an open menu before the panel around it
src/components/shell/toIconName.ts — Narrows nav icon name to a known IconName
src/components/shell/types.ts — Shell types: ShellUser, WorkspaceOption, CompanyOption, BadgeInfo, NotificationItem, SearchExtraItem
src/components/shell/useDismiss.ts — Hook: close popover on outside press (pressedOutside), focus moving outside (focusLeft), Escape, route change; while open it takes Escape before a drawer or dialog
src/components/shell/count-unread-notifications.ts — countUnreadNotifications(): how many bell items are not marked read
src/components/shell/dock-section.ts — dockSection(): the dock item lit for a path (profile pages light nothing)
src/components/shell/dock-section.test.ts — Test: dock highlight for profile (none), Home, preview, edit and unknown pages
src/components/shell/mark-notifications-read.ts — markNotificationsRead(): remembers notification keys as read in this browser and tells every bell
src/components/shell/notification-key.ts — notificationKey(): what read is remembered by (item id and a short hash of its wording, never the wording)
src/components/shell/notification-read-keys.ts — Storage key prefix (one key per person and workspace), change event name and size limit for the bell's read marks
src/components/shell/notification-read.test.ts — Test: read marks (key, unread count, parse, save, limit, storage failure)
src/components/shell/parse-notification-marks.ts — parseNotificationMarks(): stored read marks (one per line) as a set
src/components/shell/read-notification-marks.ts — readNotificationMarks(): the stored read marks as text (empty when storage fails)
src/components/shell/subscribe-notification-marks.ts — subscribeNotificationMarks(): listens for read-mark changes in this and other tabs
src/components/shell/clear-notification-marks.ts — clearNotificationMarks(): forgets every bell read mark in this browser (sign-out)
src/components/shell/notification-storage-key.ts — notificationStorageKey(): the storage key for one person and workspace's read marks
src/components/shell/short-hash.ts — shortHash(): short non-secret fingerprint of a text

## src/components/ui
src/components/ui/ActiveFilterChips.test.tsx — Tests for the Filtered by line
src/components/ui/Avatar.tsx — Initials circle
src/components/ui/Badge.tsx — Small count badge
src/components/ui/Button.tsx — Button with variants and sizes
src/components/ui/ConfirmDialog.test.tsx — Tests for ConfirmDialog
src/components/ui/ConfirmDialog.tsx — The one confirmation dialog: title, what happens, Cancel and the confirm button (left out when there is nothing to confirm)
src/components/ui/DeferredControl.tsx — Disabled control for a feature decided for later; the note ("Comes after launch" or "Needs the X connector") is a tooltip and the accessible description, never a visible line
src/components/ui/ButtonLink.tsx — Link styled as a button
src/components/ui/Card.tsx — Card with title, subtitle, actions and an optional id
src/components/ui/Chip.tsx — Toggle chip
src/components/ui/ChipGroup.tsx — Single or multi-select chip set
src/components/ui/ColumnsChooser.tsx — Columns n/total button and checkbox popover (an empty-label option is the counted, unlisted action column)
src/components/ui/CompanyMark.tsx — Solid-colour company initials tile with white text (mockup .cmk)
src/components/ui/EditRowLink.tsx — Small Edit button for the last cell of a table row; the label hides at 761-1180px to leave the pen icon
src/components/ui/EmptyClear.test.tsx — Tests for the Clear button under an emptied list
src/components/ui/EmptyClear.tsx — The Clear button under a list that a search or filter emptied
src/components/ui/FloatingBar.test.tsx — Tests the order of the floating bar parts and the bar without hint or note
src/components/ui/FloatingBar.tsx — The action bar at the foot of a multi-step screen: a notice above it all, Back and hint left, saved note and buttons right; two rows on a phone
src/components/ui/FootBarHeight.tsx — Publishes how much of the foot of the window the floating bar takes (--foot-h), so nothing scrolled into view stops under it
src/components/ui/SearchField.test.tsx — Tests for the search box: clear button and spinner
src/components/ui/SearchField.tsx — The one search box: aria-labelled input, spinner, Clear search button that refocuses, and a status line for screen readers
src/components/ui/use-pdf-tab.ts — Makes a PDF first and opens the tab only when there is one, else gives the reason in words
src/components/ui/PdfLink.tsx — A button that opens a PDF of the server that way, with the reason under it
src/components/ui/PdfReadyLink.tsx — The link to a PDF that is made, for a browser that kept its tab shut
src/components/ui/TogglePill.test.tsx — Tests the toggle pill
src/components/ui/TogglePill.tsx — On/off switch with a label: a real checkbox drawn as a pill (role="switch")
src/components/ui/column-class.test.ts — Tests for column-class
src/components/ui/column-class.ts — Class names for a DataTable column (numeric, nowrap, grow)
src/components/ui/DataTable.tsx — Generic table (sortable headers, totals row, always in a ScrollBox, which hides the least important columns until the rest fit (keepKeys, hideFirst), data-col on every col and cell, hover titles on cut-off cells, long text cut so the row buttons stay in reach, action column pinned when the box scrolls): column defs, visible-keys filter, whole-row link (row-link, optional scroll off), secondary line (sub) in the same cell element, row actions, the row tick box in a tap-size label, and the mockup table empty state (icon, bold emptyText, emptyHint); linkKey picks the cell that carries the row link, tableId saves dragged column widths with the column choice, every table has column grips and striped rows
src/components/ui/wrap-cell.tsx — wrapCell(): cuts plain text in a table cell at three lines and wraps other content in a limited width
src/components/ui/wrap-cell.test.tsx — Tests for wrapCell
src/components/ui/Dialog.tsx — The one modal dialog: X button, and Escape, the X or a click outside ask "Discard what you typed?" when a form inside it was changed
src/components/ui/Drawer.tsx — Side drawer with the same discard question as Dialog; its X is in the content's DrawerHead
src/components/ui/EmptyState.tsx — Empty state: one muted line (title and description as two sentences) for lists, or with table the mockup table empty state (inbox icon, bold title, hint)
src/components/ui/count-search-results.ts — How many results the page shows now, for the screen reader announcement
src/components/ui/describe-empty.test.ts — Tests for describeEmpty
src/components/ui/describe-empty.ts — The words for an empty list: names the active search and filters and says to clear them, or the first-use text
src/components/ui/empty-line.ts — The one-line empty text: title and description as two sentences
src/components/ui/Field.tsx — Labelled form field wrapper
src/components/ui/Icon.tsx — Renders an icon by name
src/components/ui/InfoTip.tsx — An (i) icon button with a short tooltip under it: shows on hover, keyboard focus or a click, closes on Escape (and stays closed until focus leaves and returns) or an outside click; an optional id names the tip text for a field
src/components/ui/InfoTip.test.tsx — Tests the InfoTip button, its tooltip markup and the style that hides it after Escape
src/components/ui/InfoTip.state.test.tsx — Tests that Escape hides the tip while the button keeps focus, and a blur or click shows it again
src/components/ui/KeyValue.tsx — Label/value pair list
src/components/ui/ListRow.tsx — List row with title, subtitle, right slot, optional link and a boxed variant
src/components/ui/MoreMenu.tsx — shared button (three dots, or words via `text`) that opens a small .pop menu
src/components/ui/SectionLabel.tsx — A small uppercase muted heading for a group of rows inside a card
src/components/ui/SectionLabel.test.tsx — Tests the section label markup and its style
src/components/ui/ValueMenu.tsx — a bold value with a chevron that opens a short list to change it (client stage, owner); arrow keys, Home, End, Escape
src/components/ui/value-menu-step.test.ts — Tests arrow, Home and End steps
src/components/ui/value-menu-step.ts — Which item a key moves to in an open value menu
src/components/ui/ValueMenu.test.tsx — Tests the value menu button, hidden items and disabled state
src/components/ui/BackLink.tsx — The Back button above a sub-page's title
src/components/ui/PageHead.back.test.tsx — Tests that a sub-page's header draws Back
src/components/ui/PageHead.tsx — Page header: Back, title, subtitle, actions; the breadcrumb shows only when it holds a link
src/components/ui/Pill.tsx — Tone-coloured pill
src/components/ui/ProgressBar.tsx — Percent bar
src/components/ui/SearchBox.tsx — Search input
src/components/ui/SegmentedControl.tsx — Segmented button group (compact: left-packed pill on phones; thirds: three tabs to a line on phones; grid: two equal cells to a line), each with an optional count
src/components/ui/SegmentedControl.test.tsx — Test: the thirds, grid and compact classes, and the plain pill without them
src/components/ui/DocumentTabs.tsx — The documents of a batch or an envelope as tabs joined to the panel below; shared by Generate documents and Place fields
src/components/ui/DocumentTabs.test.tsx — Tests the chosen tab, names, notes, marks, equal names and what +N says
src/components/ui/DocumentTabsMore.tsx — "+3" at the end of the tabs: the documents that did not fit, in a list with how each stands
src/components/ui/DocumentTabMark.tsx — The mark before a document's name: how much is still to do, or a check mark
src/components/ui/document-tab-types.ts — A document of the tabs: its name, state, note and number
src/components/ui/fit-document-tabs.ts — Which documents are tabs in a strip of a given width, and which are behind +N
src/components/ui/fit-document-tabs.invariants.test.ts — Property tests: what is shown fits, the chosen one is shown, no document is lost
src/components/ui/number-equal-names.ts — The whole names of documents, equal ones numbered
src/components/ui/number-equal-names.test.ts — Tests that names stay whole and equal ones are numbered
src/components/ui/tab-key-target.ts — The tab an arrow, Home or End key moves to
src/components/ui/tab-key-target.test.ts — Tests the tab keys
src/components/ui/use-element-width.ts — How wide an element is, kept up to date
src/components/ui/move-default-option.ts — Marks the option of a value as the select's own default, so the form's reset after a save shows it
src/components/ui/SelectInput.tsx — Select element from options; after a save it shows the saved choice
src/components/ui/Stat.tsx — KPI tile with hero ring, active ring, red, amber, violet or blue number, link or button
src/components/ui/StatRow.tsx — Responsive row of Stat tiles
src/components/ui/StatusPill.tsx — Pill coloured by status
src/components/ui/Stepper.tsx — Step indicator; a closed step says why
src/components/ui/Stepper.test.tsx — Tests the reason shown on a closed step
src/components/ui/Tabs.tsx — Tab bar
src/components/ui/TextArea.tsx — Styled textarea; takes every textarea prop, including ref
src/components/ui/TextInput.tsx — Styled text input
src/components/ui/Toast.tsx — ToastProvider and toast display; an action toast stays about 8 seconds, is held while its button is hovered or focused, and has a close button
src/components/ui/use-toast-lift.ts — Hook: lifts the messages above the floating bar or the save bar of a page when they would lie over it
src/components/ui/toast-hold.ts — Toast timings and the hold step: an action toast is held while its button is hovered or focused, up to 30 seconds
src/components/ui/toast-hold.test.ts — Tests for toastHoldStep
src/components/ui/toast-timers.ts — The toast clock: when each toast goes and how a hover holds it (testable with fake timers)
src/components/ui/toast-timers.test.ts — Tests: an action toast lasts about 8 seconds, with or without a pointer brush
src/components/ui/should-ask-before-closing.ts — Whether closing a dialog must first ask "Discard what you typed?"
src/components/ui/escape-asks-when-typed.test.ts — Tests: Escape with typed text asks before closing
src/components/ui/date-message-once.test.tsx — Tests: one wording for a bad date, and one message when the box and the server both speak
src/components/ui/ToastContext.ts — Toast context, ToastApi type and the optional action (Undo)
src/components/ui/buttonClasses.ts — Button variant/size to class names
src/components/ui/cell-content.ts — Renders a table cell value, with a dash for empty
src/components/ui/column-storage-key.ts — localStorage key for a table's saved columns
src/components/ui/companyPalette.ts — Stable solid colour per company id
src/components/ui/cx.ts — Class-name joiner
src/components/ui/data-table-types.ts — Column type for DataTable (label, numeric, width, render, sub)
src/components/ui/default-column-keys.test.ts — Tests for default-column-keys
src/components/ui/default-column-keys.ts — Column keys shown before the person chooses (those not marked defaultHidden)
src/components/ui/icons.ts — ICONS map of SVG markup from the prototype, plus the pin and info icons
src/components/ui/index.ts — barrel of the shared UI components; ResizableTableBox is exported here too
src/components/ui/initials.ts — Initials from a name
src/components/ui/is-company-scope-href.test.ts — Tests for isCompanyScopeHref
src/components/ui/is-company-scope-href.ts — True for a link through the route that clears the top-bar company, which must be a plain link
src/components/ui/is-search-stale.test.ts — Tests for isSearchStale
src/components/ui/is-search-stale.ts — True while the results on screen do not match the text in the search box
src/components/ui/live-search-href.test.ts — Tests for liveSearchHref
src/components/ui/live-search-href.ts — The address after a search change: search set or removed, page dropped, other filters kept
src/components/ui/mark-search-scope.ts — Dims the list and makes rows, tabs, tiles, chips and pager inert while search results are out of date
src/components/ui/pick-visible-columns.test.ts — Tests for pickVisibleColumns
src/components/ui/pick-visible-columns.ts — Filters DataTable columns to the visible keys
src/components/ui/read-jump-page.test.ts — tests reading a typed page number
src/components/ui/read-jump-page.ts — reads a typed "Go to page" number; a page from 1 to the last, or null
src/components/ui/read-paged-memory.ts — reads a list's remembered page and the filter it belonged to
src/components/ui/read-stored-columns.test.ts — Tests for readStoredColumns
src/components/ui/read-stored-columns.ts — Reads saved column keys for a table
src/components/ui/default-storage.ts — The browser localStorage, or null when unavailable
src/components/ui/kept-choices.ts — How somebody likes to see things, by key, kept in this browser and told to whoever listens
src/components/ui/use-kept-choice.ts — Hook: one such choice, the same in every component that asks for it
src/components/ui/reconcile-live-search.test.ts — Tests for reconcileLiveSearch
src/components/ui/reconcile-live-search.ts — What the search box does when the address changes from outside: follow it, or keep typing that is still waiting
src/components/ui/resolve-visible-columns.test.ts — Tests for resolveVisibleColumns
src/components/ui/resolve-visible-columns.ts — Works out which column keys to show (required ones stay); column option type with defaultHidden
src/components/ui/schedule-live-search.test.ts — Tests for scheduleLiveSearch
src/components/ui/schedule-live-search.ts — Applies a search change after a pause; a cleared box applies at once; returns a cancel function
src/components/ui/statusLabel.ts — Readable label for a status key (Finalised spelling)
src/components/ui/statusTone.ts — Status word to pill tone
src/components/ui/tab-memory.test.ts — Tests remembering and reading per-tab list memory
src/components/ui/use-column-visibility.ts — Hook: visible columns for a table, saved in the browser; columns marked defaultHidden start off
src/components/ui/use-live-search.ts — State of a search box that lives in the address: debounced typing, instant clear and Enter, follows outside changes, announces results
src/components/ui/useFocusTrap.ts — Hook that keeps Tab focus inside a panel and makes the rest of the app inert (through holdInert, so overlapping panels cannot leave it inert) (steps aside while focus is in an open date calendar)
src/components/ui/hold-inert.ts — holdInert(): makes elements inert and returns a release function; counted, so overlapping panels closing in any order never leave the menu inert
src/components/ui/hold-inert.test.ts — Test: nested panels closing in either order leave the elements usable
src/components/ui/useOverlay.ts — Hook shared by Drawer/Dialog: Escape, focus trap; focus goes to the first field, with no ring when opened by a click
src/components/ui/useToast.ts — Hook to show a toast
src/components/ui/PopDivider.tsx — PopDivider: thin line inside a menu that sets destructive items apart
src/components/ui/PopDivider.test.tsx — Test: the menu divider is a separator; MoreMenu shows dots or words on its button

## src/components/ui (filters and URL state)
src/components/ui/write-stored-columns.ts — Saves column keys for a table
src/components/ui/with-search-param.ts — Returns a query string with one parameter set, or removed when blank
src/components/ui/with-search-param.test.ts — Tests for withSearchParam
src/components/ui/use-url-filter.ts — Hook returning setFilter(key, value): changes one URL search parameter with router.replace
src/components/ui/use-paged-rows.tsx — Pages a list that is already in the browser, and returns the pager
src/components/ui/use-tab-key.ts — builds a memory key from person, workspace, path and name
src/components/ui/use-tab-memory.ts — page state kept across the tab's pages
src/components/ui/use-paged-rows.test.tsx — Tests for usePagedRows
src/components/ui/paged-state.ts — The page a paged list is on, back to page 1 when its reset key changes
src/components/ui/paged-state.test.ts — Tests for pagedState
src/components/ui/InlineSearch.tsx — The search box above a list: live as you type, clear button resets the list, spinner and blocked clicks while results catch up
src/components/ui/FilterPopover.tsx — The "Filters" pill button with an active count that opens a small popover of filter fields
src/components/ui/ActiveFilterChips.tsx — The "Filtered by" line: removable chips for active filters and a Clear filters link

## src/styles
src/styles/auth.css — Sign-in and public page styles
src/styles/answer-marks.test.ts — Tests the contrast of the orange and green marks of the live editor, light, dark and on the white page
src/styles/back-link-centred.test.ts — tests that Back is centred on centred pages
src/styles/base.css — Reset, typography, focus, reduced motion
src/styles/companies.css — Companies CSS; card-head rule for card More menus; the overview card grid (.ov-grid); the edit page grid and field rows.
src/styles/contacts.css — Contact page layout helpers, the duplicate pair row and the country note, and a striped comparison table
src/styles/controls.css — Buttons, inputs, pills, segments (buttons and links), chips, tabs (buttons and links), toggles, the toggle pill, and the shared form-error and deferred-control classes, the InfoTip tooltip
src/styles/card-padding.test.ts — Tests that a card has equal padding above and below, and nothing adds space under its last child or over its title
src/styles/esigning-dead-classes.test.ts — Tests that the dropped wizard classes (including the empty placeholder column) stay gone
src/styles/esigning-wizard-layout.test.ts — Tests the chosen tint, the stacked narrow form and the floating bar rules as sheet text
src/styles/esigning-wizard.css — New envelope wizard: chosen-card avatar ring, the stacked Someone else form, the compact Pinned card and the people on step 5
src/styles/floating-bar.css — The floating action bar: one row, two on a phone, above the dock
src/styles/forms-choice-row.css — "Side by side" choices on the public form
src/styles/forms-choice-row.test.ts — tests of the NF7 and NF11 style rules
src/styles/data.css — Tables (whole-row link, cards with a Sort by row on phones only, real tables from 768px with sideways scroll only when nothing can be hidden, tight wrapped tables before any column is hidden, one-line stepper on tablets, compact two-column cells at 640px and below (names in no-wrap columns wrap to 3 lines), table empty state), lists (boxed rows), stats, bars, empty states, company mark; the tinted chosen card, striped rows with clearer hovered and ticked rows, and the column grip; a card's last child, last list row and last table row add no space under its padding, and the title's line box is trimmed
src/styles/documents.css — gen side button stretch, PDF host scroll, `.pop-form`
src/styles/batch-overview.css — Generate documents: the overview, the check at the choice of companies, the line in the bar, agreements to choose from
src/styles/document-fonts.css — The fonts documents are set in, from the same files the PDF is printed with
src/styles/document-tabs.css — The document tabs: separate shapes, the chosen one joined to its panel, one low line for many
src/styles/document-tabs.test.ts — Tests that a name is cut and an equal name's number is not, and the greatest width
src/styles/forms.css — forms screens styles (list cards, builder, builder canvas widths, drop-off, progress, public FAQ, drawn signature, repeating sections on the public form, builder and response pages)
src/styles/forms-info.css — Public form content: question hints and tooltips, info blocks, headings that start a card, FAQ tools, the resume link. Tokens only.
src/styles/forms-info.test.ts — Tests: forms-info.css
src/styles/forms-name-check.css — The name check's box, button row, result colours and spacing (app tokens only)
src/styles/forms-name-check.test.ts — Tests every name-check class has a rule, with no literal colours
src/styles/index.css — Entry: fonts, then all sheets in cascade order
src/styles/layout.css — App shell, main column, grids (with the min-width classes), page head, rows (main and side column side by side from 960px) and the .tools toolbar (right-hand group keeps right when it wraps)
src/styles/nav.css — Side rail (compact on tablets) or bottom dock (phones), one-row top bar from 768px (pickers fold up to 1099px; icon row on phones), section tabs (sideways scroll at 600px and below), short-screen bottom bar, notifications
src/styles/overlays.css — Scrim, modal, drawer, toast
src/styles/score.css — Ask Score window (docked from 1700px, side sheet on wide screens, bottom sheet on phones, button in the top bar up to 1279px), round button, not-connected block, chips, bubbles, question box, hand-to-Score button and working strip, and striped answer tables
src/styles/tokens.css — Design tokens (light-dark colours, radii; stripe and hover tints for table rows; public pages follow the device theme); paper-added and paper-removed for a compare
src/styles/utilities.css — Small shared utility classes (stack, row-center, soft overlay)
src/styles/touch.css — Folder-name tap area on a pseudo-element, Touch screens only: 44px minimum size or tap area for every tappable control (calendar buttons too) (the column grip and Documents button sizes included)
src/styles/esigning.css — Add documents tab panel min-height hold, Plain-colour document links, outline thumbnails with room for the selected page outline on phones, drop strip error lines, full screen signature gap line; stretched card title link; the envelope list's one-font cells, equal row buttons, signature button, layers, loading note, wide-phone cards and compact phone cards (a table from 768px); fixed field bar below 960px (beside the rail on upright tablets); the wizard bar's foot spacing and stepper widths on tablets; signer avatar ring, level line buttons and stacked signing order; drop cue and wrapping rows; new envelope wizard field corner handles, loading note over the page, thumbnails, overlap focus ring and large preview heading; the wizard bar scrolls with the page under the selected field bar, the Documents button without a border, 8px action buttons, and the two search boxes
src/styles/esigning-fields.css — Step 3 of the new envelope wizard: one-line document tabs with an ellipsis and their tooltip, the document card's view row, the keyboard disclosure and the column order below 960px (tools above the page on upright tablets) the fit of the narrow side column from 960 to 1279px, and the pinned side column that scrolls inside itself
src/styles/esigning-sign.css — Signing page: its wider frame, sticky header and save line, phone top spacing, finish screen, problem and consent lists, signature dialog insides and the words in field boxes
src/styles/esigning-viewer.css — Signing page document viewer: document picker, pages, field boxes and their states, the field guide and its count bubble, other signatures, page list, signature pad and current signature
src/styles/esigning-envelope.css — Styles of the envelope page: summary card, certificate line, signers table inset, schedule chips, document rows
src/styles/esigning-envelope-layout.test.ts — Tests that a document name reads as a title, and that a Back button crumb stands off the page title

## src/styles (work and filters)
src/styles/work.css — Workload rows gap 0 (linked rows look like text), pipeline card header on one line, `.title-btn`
src/styles/filters.css — Styles for the Filters popover, inline search and active filter chips

## Phase 3: documents (vault, requests, templates, generation)

src/components/editor/editor-extensions.ts — The editor's nodes and marks; documentMode also keeps pictures, colours, fonts and sizes, sections adds sections and references
src/components/editor/EditorToolbar.tsx — Formatting toolbar; document mode adds undo, redo and table editing, compact mode is flat with worded buttons
src/components/editor/FieldLookMenu.tsx — How the field the cursor is in prints: its letters, and a date in one of the patterns of the list
src/components/editor/LineSelect.tsx — Chooses a line over or under a paragraph
src/components/editor/heading-value.ts — The paragraph style at the cursor, for the style select
src/components/editor/paragraph-node.ts — A paragraph holding one line of text, such as a partial reference or a repeat-block line
src/components/editor/rich-editor-updates.test.tsx — tests that the editor reports only changes the person made
src/components/editor/PartialMenu.tsx — "From the library": the sections to put in the text, wholly in the window, with a search from 8 on
src/components/editor/PointsBox.tsx — A length in points to type, blank for the template's
src/components/editor/RichEditor.tsx — The editor of a template: the list of its sections at the left, the toolbar and the paper at the right; the page scrolls
src/components/editor/SectionMenu.tsx — Insert: a signature block, a block of an agreement, or a reference to a section
src/components/editor/SpacingMenu.tsx — The spacing and lines of the selected paragraphs: the space above and under them, the height of their lines, a line to sign or part the text with, and the stops its tabs go to
src/components/editor/TabStopsBox.tsx — The tab stops of the selected paragraphs, typed in points
src/components/editor/section-document.ts — The top of a template: blocks and sections; the only place a section fits
src/components/editor/section-node.ts — The editor node of a section (oakSection), with its clipboard form
src/components/editor/ref-node.ts — The editor node of a reference to a section (oakRef)
src/components/editor/read-section-attrs.ts — The settings of a pasted section, or false when they are not valid
src/components/editor/section-upkeep.ts — Editor extension: ids stay different, whatever prints is in a section, the library's wording can't be changed; holds and draws what is chosen
src/components/editor/renew-pasted-sections.ts — New ids for pasted copies of sections; the one that was there keeps its id
src/components/editor/section-decorations.ts — Draws the chosen section, hides one that is off, draws the library's wording, numbers and references
src/components/editor/number-decorations.ts — The numbers of numbered sections, drawn beside the text and never stored
src/components/editor/number-decorations.test.ts — Tests that the editor draws the printed numbers, and that a made document keeps them through a save
src/components/editor/kept-layout.ts — Editor extension: a made document keeps its page breaks and clause indents
src/components/editor/read-kept-style.ts — Reads those from a block's style attribute
src/components/editor/number-mark.ts — Editor mark that keeps the column of a clause number
src/components/editor/piece-ranges.ts — The parts of the template in the editor, with their positions
src/components/editor/press-below-text.ts — A press on the empty paper under the text goes on writing in the last section that shows
src/components/editor/sheets/SheetPaper.tsx — The text of an editor on the sheets it prints on: whole pages under each other, with their margins and the letterhead
src/components/editor/sheets/run-sheets.ts — Keeps the sheets true while somebody types: asks for the breaks, makes room before each page, sets the heights before the browser paints
src/components/editor/sheets/top-line.ts — Remembers the line at the top of the window and brings it back there after the sheets got another size
src/components/editor/sheets/ZoomControl.tsx — The size of the pages in an editor: smaller, larger, 100% and Fit width
src/components/editor/sheets/use-sheet-zoom.ts — Hook: how large somebody wants the pages, kept in this browser
src/components/editor/sheets/make-sheet-ruler.ts — Finds where the pages start, with the HTML, styles and line functions of the PDF, laid out unseen in columns of a page each
src/components/editor/sheets/read-breaks.ts — Reads from those columns where each page starts: the block and the letter in it
src/components/editor/sheets/tag-places.ts — The stored text with the place in the editor on each block, only for the ruler
src/components/editor/sheets/tag-whole.ts — The same for wording the editor shows as one piece
src/components/editor/sheets/with-rule.ts — The text of an editor with the mark that says how its sizes print
src/components/editor/sheets/print-live.ts — A live document as it prints, for the ruler
src/components/editor/sheets/print-template.ts — A template as its editor shows it, printed, for the ruler
src/components/editor/sheets/print-library.ts — A section of the library printed alone, for the ruler
src/components/editor/sheets/has-cut-tables.ts — Whether the text has a table in pieces that prints as one
src/components/editor/sheets/read-cells.ts — How wide the cells of a table in pieces print
src/components/editor/sheets/print-html.ts — An older made document as it prints, for the ruler
src/components/editor/sheets/printed-copies.invariants.test.ts — Property tests: the ruler's copy is the printed document, and the rooms change nothing that is stored
src/components/editor/sheets/sheet-rooms.ts — Editor extension: the rooms before the pages, drawn only, and the arrows over them
src/components/editor/sheets/step-over-room.ts — An arrow up or down from the last or first line of a sheet, in the middle of a paragraph
src/components/editor/sheets/place-rooms.ts — Where the room before each page goes: above a block, between two rows, in a line
src/components/editor/sheets/printed-letters.ts — The letters of a printed block in order, as the editor counts them
src/components/editor/sheets/read-cuts.ts — Which long words the PDF breaks and where, and the tables it makes narrower, by the editor's blocks
src/components/editor/sheets/read-whole-width.ts — how wide the words of a cell would be on one line
src/components/editor/sheets/place-cuts.ts — Draws those breaks over the editor's text
src/components/editor/sheets/put-own-cut.ts — The same inside what the editor draws as one piece
src/components/editor/sheets/take-out-own-cuts.ts — Takes those out again
src/components/editor/sheets/letters-before.ts — How many letters of a box stand before a place in it
src/components/editor/sheets/press-beside-text.ts — A press in a margin or between two pages puts the cursor in the nearest line
src/components/editor/sheets/wrap-loose-lines.ts — Boxes for the words and pictures of an older document that stand in no paragraph
src/components/editor/sheets/make-room.ts — The empty box that makes that room
src/components/editor/sheets/put-own-room.ts — The same inside what the editor draws as one piece: a long value, services, wording of the library
src/components/editor/sheets/take-out-own-rooms.ts — Takes those out again
src/components/editor/sheets/find-letter.ts — The letter with a given number in what the editor shows
src/components/editor/sheets/draw-sheets.ts — Draws the sheets behind the text, with the letterhead, or on a phone the number of the page between them
src/components/editor/sheets/sheet-style.ts — The heights of the rooms and what is seen of the text, as styles
src/components/editor/sheets/hold-place.ts — Keeps the line somebody writes in where it is on the screen when the sheets move
src/components/editor/sheets/use-band-rooms.ts — How much of a page the letterhead takes, measured as for the PDF
src/components/editor/section-view.ts — What the template editor shows beside its text and never stores: the chosen section, the one under the mouse, the wording of the library
src/components/editor/section-step.ts — Ends a change made from the list: one undo takes it back, and the cursor goes where somebody can type
src/components/editor/insert-sections.ts — Puts sections in the template at a place of its list
src/components/editor/move-section.ts — Moves a section to another place of the list
src/components/editor/change-section.ts — Changes a section's settings, not its text
src/components/editor/remove-section.ts — Takes a section out with its text
src/components/editor/replace-section.ts — Puts other sections in the place of one (split at its headings)
src/components/editor/write-section.ts — Puts other blocks in a section, whose settings stay
src/components/editor/whole-fields.ts — Keeps a pasted or typed {{field}} in one piece and out of web links; in a made document a pasted one it has becomes the field
src/components/editor/choose-section.ts — Chooses a section, or none, in the list and on the paper
src/components/editor/wrap-loose-pieces.ts — Text that came to stand between the sections becomes a section of its own
src/components/editor/link-lines.ts — The lines that stand for wording of the library, with their positions
src/components/editor/touched-links.ts — Whether a change would alter such a line, which must not happen
src/components/editor/own-line-in.ts — The first line of a section that can be typed in
src/components/editor/typing-place.ts — Whether the cursor or selection is in words that can be changed here
src/components/editor/template-numbers.ts — The numbers of a template in its editor, over the sections that are on, with the library's wording in its place
src/components/editor/draw-wording.ts — The library's wording as the paper shows it: to read, not to change
src/components/editor/name-fields.ts — Plain names in the place of field codes, in wording that is only shown
src/components/editor/selected-piece.ts — The part the cursor is in
src/components/editor/section-editing.invariants.test.ts — Property tests over any changes of the list: numbers 1 to n over what prints, undo gives back the same text, the library's lines stay whole
src/components/editor/set-heading.ts — Applies a paragraph style to the cursor's block
src/components/editor/text-node.ts — A plain text node for inserting a token or a line of text
src/components/editor/ToolbarButton.tsx — One toolbar command. Active state is shown with aria-pressed, which the stylesheet turns into the dark pill
src/components/editor/ShortToolbar.tsx — The toolbar of a section and of a template: what most changes need, the rest under More
src/components/editor/DocumentToolbar.tsx — The short toolbar of a document, whose fields are answered beside it
src/components/editor/live-section-view.ts — Which section of a document is chosen or under the mouse, on the paper
src/components/editor/live-section-decorations.ts — How the paper marks them, and shows a chosen section that is off
src/components/editor/draw-off-section.ts — The words of a section that is off, drawn grey and not to be typed in
src/components/editor/TemplateToolbar.tsx — The toolbar of a template: what stands under its More, and why a control did nothing
src/components/editor/ListButtons.tsx — Bullets and numbers, for every toolbar
src/components/editor/ParagraphStyleSelect.tsx — Paragraph or heading, for every toolbar
src/components/editor/block-look-attribute.ts — The spacing and lines a paragraph, table or cell has of its own (block-look), in every editor, drawn as they print
src/components/editor/field-look-mark.ts — How a field prints its value (field-look), on the text of its code or on the live field
src/styles/templates.css — `.tpl-toolbar-flat`
src/styles/sheets.css — The sheets of an editor, on a wide screen, on a phone and in the browser's own Print
src/styles/sections.css — The list of sections of a template or a document, and the dialog that adds to it
src/styles/history.css — The shared history screen: list, compare paper, restore bar, and its phone layout
src/styles/vault.css — folders note style; the 390 rule that hid the page canvas is removed

## Forms and intake (added with the forms and intake build)
src/styles/intake.css — Intake inbox and BizFile upload
src/styles/billing.css — Billing coverage banner tints, row actions, the wrapping totals label and hidden empty cells on phone cards
src/styles/clear.css — Setup › Templates › Remove all but…: the rows of what stays and the counts
src/styles/money.css — Styles for the money screens (agreements, exchange rates, chart of accounts); imported in src/styles/index.css.
src/styles/home.css — Home page classes: hero, summary card, rows, day groups and the Score strip
src/styles/about.css — Setup › About page and the profile menu's version line
src/styles/people.css — `.cl-pick>.filter` fix and `.ws-more` fold styles
src/styles/work-ui.css — Board chips and fold, phone calendar count, rules fold
src/styles/toolbar.css — Toolbar and company picker styles
src/styles/relationships.css — Styles for the collapsible Relationships card
src/components/score/HandToScoreButton.tsx — Secondary button that hands a record to Score and shows the result.
src/components/score/HandToScoreSlot.tsx — Server slot that shows the hand-to-Score button only when its trigger is on and the person is not an agent.
src/components/score/ScoreWorkingSlot.tsx — The "With Score" strip of a record page behind Suspense, so the page never waits for Score
src/components/score/ScoreWorkingStrip.tsx — "With Score" strip of a record page: the jobs that have not ended and where each is up to (the home strip uses ScoreJobsList)
src/components/score/home/HomeApproveButton.tsx — Approve and send button for Score's draft on the Start here card.
src/components/score/home/HomeHandButton.tsx — Let Score prepare it button on the Start here card.
src/components/score/home/HomeManualButton.tsx — Do it myself button that remembers the choice per person and item.
src/components/score/home/ScoreDraftBox.tsx — Start here box for Score's draft: summary, approve, edit, do it myself.
src/components/score/home/ScoreOfferBox.tsx — Start here box offering Let Score prepare it or Do it myself.
src/components/score/home/ScorePlainBox.tsx — Start here plain box with the Open link (the strip under it says once when Score is off).
src/components/score/home/ScoreWorkingBox.tsx — Start here box while the item is with Score, with where it is up to and Do it myself instead.
src/components/score/home/StartHereScoreBox.tsx — picks the Start here box from the Score state.
src/components/score/home/plain-box-label.ts — Action label for the plain box by item source and the deadline's next step
src/components/score/home/plain-box-hint.ts — the "next step" sentence under the plain box heading, by item source and the deadline's next step
src/components/score/home/plain-box-hint.test.ts — Tests the plain box hint and label for each kind of next step
src/components/score/home/ScoreJobsList.tsx — the home strip jobs: a ring, bold job name and status
## src/components/shell/ask-score
src/components/shell/ask-score/AskScoreAnswer.tsx — Score's answer under a question, drawn as Markdown (ScoreMarkdown), with "Answered by Score · time"
src/components/shell/ask-score/AskScoreClearConfirm.tsx — The one-line "Clear these questions from the window?" confirm under the Ask Score header (Clear / Keep, no browser confirm)
src/components/shell/ask-score/AskScorePendingNote.tsx — Score's status row under an unanswered question: Thinking / Queued with animated dots (hidden from screen readers; the turn's live region speaks), or "Still open in Score" with a link when stale
src/components/shell/ask-score/AskScoreBudgetContext.ts — React context carrying the table width budget (px) from the maximised Ask Score window to its Markdown tables; undefined in the normal window
src/components/shell/ask-score/ask-score-table-budget.ts — askScoreTableBudget(): the table width budget for the maximised window from its measured width, undefined when normal, not measured or the panel is no wider than the normal window
src/components/shell/ask-score/use-ask-score-table-budget.ts — useAskScoreTableBudget(): measures the Ask Score panel width with a ResizeObserver while maximised and returns the table budget
src/components/shell/ask-score/use-score-client-name.ts — useScoreClientName(): the client name a page marks with data-client-name, watched for changes, for the "Looking at" line
src/components/shell/ask-score/read-client-name.ts — readClientName(): the name in the data-client-name mark, or empty
src/components/shell/ask-score/read-client-name.test.ts — Tests readClientName (marked page, page without a mark)
src/components/shell/ask-score/use-ask-score-maximised.ts — useAskScoreMaximised(): maximised state of the Ask Score window, kept in sessionStorage for the session (storage errors tolerated)
src/components/shell/ask-score/use-ask-score-scroll-latest.ts — useAskScoreScrollLatest(): scrolls the message area to the newest question when it opens, when a question is sent and when its answer arrives
src/components/shell/ask-score/ask-score-maximise.test.ts — Test: Maximise/Restore label and aria-pressed, sessionStorage restore and failure tolerance, table budget switching with window mode
src/components/shell/ask-score/ask-score-timing.ts — The Ask Score watch timings: 4 s and 10 s reload pace, 2 minute fast phase, 15 minute stale age and watch cap, failure backoff (4, 8, 16, 30 s) and the five-failure stop
src/components/shell/ask-score/ask-score-status.ts — askScoreStatus(): the status text and kind (thinking, queued only behind an older open question, stale) for an unanswered question at server time; stale too once polling has stopped
src/components/shell/ask-score/ask-score-covers-page.ts — askScoreCoversPage(): true when the open window sits on top of the page (maximised or too narrow to dock), so it minimises on navigation
src/components/shell/ask-score/ask-score-latest-key.ts — askScoreLatestKey(): changes when a question is added or the newest gets its answer
src/components/shell/ask-score/ask-score-layout.ts — Shared Ask Score layout constants: the maximised storage key and the width from which the window docks beside the page
src/components/shell/ask-score/ask-score-covers-page.test.ts — Test: covers the page when maximised or too narrow to dock; falls back to width when storage is blocked
src/components/shell/ask-score/ask-score-latest-key.test.ts — Test: the key changes on a new question or an answer, not on a plain reload
src/components/shell/ask-score/ask-score-blocked-by-dialog.ts — askScoreBlockedByDialog(): true while a dialog or drawer is open, so Ctrl J does nothing
src/components/shell/ask-score/ask-score-should-scroll.ts — askScoreShouldScroll(): scroll to the newest question only when it changed and the window is shown with a height
src/components/shell/ask-score/ask-score-reload-on-reveal.ts — askScoreReloadOnReveal(): true when the window comes back from minimised, so it loads its questions again
src/components/shell/ask-score/use-ask-score-covers.ts — useAskScoreCovers(): whether the open window sits on top of the page now; follows resize and Maximise
src/components/shell/ask-score/ask-score-window-state.test.ts — Test: open, minimise keeps the window, close discards it, toggle, navigation at narrow widths
src/components/shell/ask-score/ask-score-blocked-by-dialog.test.ts — Test: Ctrl J is blocked by a dialog but not by the Score window
src/components/shell/ask-score/ask-score-should-scroll.test.ts — Test: no scroll while hidden or without height, so the change is not marked seen
src/components/shell/ask-score/ask-score-reload-on-reveal.test.ts — Test: reload only on the change from hidden to shown
src/components/shell/ask-score/ask-score-poll-delay.ts — askScorePollDelay(): milliseconds to the next reload (pace, backoff after failures), or null after 15 minutes of watching, five failures, or when no question is open
src/components/shell/ask-score/ask-score-window-state.ts — askScoreWindowReducer(): open, minimise (keeps the window), close (discards it), toggle, and minimise on navigation when it covers the page
src/components/shell/ask-score/ask-score-watch-over.ts — askScoreWatchOver(): whether the window has stopped reloading for good (15 minutes watched or five failures), shared by the poller and the status line
src/components/shell/ask-score/ask-score-watch-over.test.ts — Test: the 15 minute and five-failure limits
src/components/shell/ask-score/ask-score-scroll-target.ts — askScoreScrollTarget(): the scrollTop that puts a question at the top of the message area
src/components/shell/ask-score/ask-score-scroll-target.test.ts — Test: scroll position for the newest question, never negative
src/components/shell/ask-score/schedule-ask-score-poll.ts — scheduleAskScorePoll(): plans one reload, waits while the tab is hidden, returns a cancel function
src/components/shell/ask-score/ask-score-poll-delay.test.ts — Test: poll pace, 15 minute watch cap, failure backoff and the stop after five failures
src/components/shell/ask-score/AskScoreConnected.tsx — Connected Ask Score body: intro, the person's questions with Score's answer or note (loaded on open, after a send, on "Check for answers" and every 4 to 10 s while a recent one is unanswered; backs off on failures and stops after 15 minutes), question chips and the question box
src/components/shell/ask-score/AskScoreMessages.tsx — The person's Ask Score questions, each with a persistent live region ("Answered: first 60 characters of the question") and Score's answer (or status line) under it
src/components/shell/ask-score/AskScoreMessages.test.tsx — Test: answer shown with who and when, one live region per question, status line per state (thinking, queued, stale), reduced-motion CSS, answer rendered as text not HTML
src/components/shell/ask-score/schedule-ask-score-poll.test.ts — Test: one planned reload, backoff, hidden-tab pause, cancel clears the timer and the listener
src/components/shell/ask-score/ask-score-status.test.ts — Test: Thinking, Queued only behind an older open question, Still open from 15 minutes or once polling has stopped
src/components/shell/ask-score/ScoreMarkdown.tsx — ScoreMarkdown: Score's answer text parsed (once per text) and drawn as formatted Markdown (the .md block)
src/components/shell/ask-score/ScoreMarkdown.test.tsx — Test: a Score answer with a table, stacked rows for wide tables, lists, headings, code, safe links, refused javascript: links, HTML kept as text (also inside code spans)
src/components/shell/ask-score/MarkdownBlocks.tsx — Draws the parsed blocks (headings h3 to h6, paragraphs, code, lists, quotes, rules, tables) with plain elements
src/components/shell/ask-score/MarkdownInline.tsx — Draws inline Markdown (text, line breaks, code, bold, italic, links with noopener noreferrer nofollow)
src/components/shell/ask-score/friendly-dates.ts — friendlyDates(): writes 2025-04-30 in an answer as 30 Apr 2025
src/components/shell/ask-score/friendly-dates.test.ts — Tests for friendlyDates
src/components/shell/ask-score/MarkdownList.tsx — Draws a bullet or numbered list with its nested lists
src/components/shell/ask-score/MarkdownTable.tsx — Draws a GFM table that fits the window: full width, words kept whole, short numbers on one line, per-column alignment, no scroll box; others as MarkdownStackedRows
src/components/shell/ask-score/MarkdownStackedRows.tsx — Draws a wide table as one small block per row, "Header: value" lines with the header in bold
src/components/shell/ask-score/AskScoreSuggestions.tsx — Question chips under the Ask Score window; one tap asks
src/components/shell/ask-score/ask-score-suggestions.ts — Which question chips to offer for the page or client being looked at
src/components/shell/ask-score/AskScoreQuestionForm.tsx — Ask Score question box: placeholder, Enter sends (Shift Enter for a new line), calls the action (which saves the question and returns), keeps the text when it is refused and carries the Retry id
src/components/shell/ask-score/ask-score-available.test.ts — Tests for when Ask Score and Ctrl J are available
src/components/shell/ask-score/ask-score-available.ts — Whether the Ask Score button and Ctrl J exist for a person (connected, or able to connect)

## Preview as client
src/components/public/PreviewBanner.tsx — Banner and Back button on a staff preview of a client page
src/components/public/PreviewFreeze.tsx — Switches off every control inside a previewed client page
src/components/public/dead-link-title.test.tsx — Checks all public dead-link screens show the same text
src/components/editor/field-token-highlight.ts — editor extension that shows each {{field}} under its plain name while editing
src/components/editor/token-decorations.ts — How a template's {{codes}} are drawn: a field's plain name on green, its code while the cursor touches it, a mark when it prints for each person
src/components/editor/link-label.ts — What the editor shows for a link to a section of the library in place of its code
src/components/editor/field-token-highlight.test.ts — Tests when a field shows its name and when its code
src/components/editor/put-link.ts — Puts a section of the library on a line of its own: at the cursor, or after the list, heading or table it is in
src/components/editor/stray-link-place.ts — Where the first link stands that can't print there
src/components/editor/show-stray-link.ts — Goes to that link and selects it
src/components/editor/library-links.invariants.test.ts — Properties: a section that is put in can print where it lands, and a link that can't is always found
src/components/editor/look-editing.test.ts — Setting how paragraphs and fields look in the editor
src/components/editor/margins-and-tabs.test.ts — Page margins and tabs in the editor: typing, Undo, the page and the Word file
src/components/editor/node-field-look.ts — How a field of the editor prints, from its marks; null when it prints as it is typed
src/components/editor/read-field-look.ts — How a copied field prints, from the attribute that carries it; null when it is not one of ours
src/components/editor/read-typed-margin.ts — A typed page margin in millimetres to a hundredth ("25.4", "25,4 mm"), or null for anything that is none
src/components/editor/read-typed-stops.ts — The tab stops somebody typed, in points ("144, 283.5"), from the left to the right and each once; an empty list for an empty box, null when anything in it is no place on the page
src/components/editor/cut-table-upkeep.ts — Editor extension that keeps a pasted table cut in pieces apart from the one it was copied from
src/components/editor/cut-table-decorations.ts — Draws the pieces of a cut table as the one table they print as
src/components/editor/find-joined-tables.ts — Where the tables made in the editor stand that print as rows of the one above them
src/components/editor/cut-table-decorations.test.ts — A piece that is off leaves the frame to the last one that prints
src/components/editor/renew-pasted-cuts.ts — What is pasted, with numbers of their own for its tables that were cut in pieces
src/components/editor/renew-pasted-cuts.test.ts — A copied table that was cut in pieces stays a table of its own, pasted or in a composed template
src/components/editor/typed-boxes.test.tsx — In a real browser: tab stops, spaces and margins typed in a box are kept when the menu closes, dropped with Escape, and refused with a message
src/components/editor/selected-fields.ts — The fields the selection touches, with their place and look
src/components/editor/selected-paragraphs.ts — The paragraphs and headings the selection touches, with their place
src/components/editor/selection-look.ts — The spacing, lines and tab stops the selected paragraphs share, for the Spacing menu
src/components/editor/set-field-look.ts — Changes how the selected fields print
src/components/editor/set-page-margins.ts — Gives the whole template page margins of its own, or with null the workspace's again, as one step for Undo
src/components/editor/indent-paragraphs.ts — Moves the whole of every selected paragraph one step further in or out; in a list, the level of the item
src/components/editor/indent-paragraphs.test.ts — Every selected paragraph moves in one step for Undo, a list item keeps its list, a numbered heading stays, and the keys work in every editor
src/components/editor/IndentButtons.tsx — "Indent less" and "Indent more", for every toolbar
src/components/editor/indent-keys.ts — Editor extension: Ctrl+] and Ctrl+[ move the selected paragraphs in and out
src/components/editor/next-indent.ts — Where a paragraph stands after one step further in or out: at the next half inch
src/components/editor/set-paragraph-look.ts — Changes the spacing, lines or tab stops of the selected paragraphs; undefined gives one back to the template, and null everything a person can set here
src/components/editor/tab-node.ts — A tab in a line, one piece that can be typed around, copied and removed, in every editor
src/components/ui/register-overlay.test.ts — Its test
src/components/ui/register-overlay.ts — Overlay stack so Escape closes only the top one
src/components/shell/PopClamp.tsx — Keeps every open `.pop` menu inside the viewport (observers).
src/components/shell/schedule-palette-search.test.ts — Tests that a slow answer for an older query is dropped and that a cancelled timer never searches.
src/components/shell/schedule-palette-search.ts — Runs one palette search after a pause and delivers the answer only while it is the newest; returns a cancel function.
src/components/ui/visible-focusables.ts — Focusable elements in a root, skipping closed-details content.
src/components/shell/FlashToast.tsx — Shows (once) the message a save left in the flash cookie before sending the person to another page
src/components/shell/PriorityMore.tsx — The trailing More menu (`.pop`, keyboard accessible, closes on outside click or route change).
src/components/shell/PriorityMore.test.tsx — Tests that Escape closes the menu and does not reach a drawer around it
src/components/ui/escape-keeps-drawer-open.test.tsx — Tests in a real browser page that Escape on a More menu or info tip leaves the drawer around it open
src/components/shell/PriorityNav.tsx — Priority+ tab strip: items that fit stay in line, the rest go to a More menu, the active one is always visible; at 600px and below the strip scrolls sideways instead.
src/components/shell/ScoreFab.test.tsx — Tests for the Ask Score button (connected and not connected)
src/components/shell/ScorePanel.test.tsx — Tests for the Ask Score window (Settings and Connect only for people who can set Score up)
src/components/shell/balance-found-items.test.ts — Tests for sharing the palette room between kinds
src/components/shell/balance-found-items.ts — Shares the palette room between the kinds of result so documents and forms still show
src/components/shell/use-priority-fit.ts — Hook that measures the strip and returns the indexes that belong in the More menu.
src/components/shell/use-priority-scroll-active.ts — Hook that keeps the current tab in view, clear of the scroll arrows, when a tab strip scrolls sideways (phones)
src/components/shell/use-priority-scroll-active.test.ts — Test: the current tab is kept 44px clear of the scroll arrow
src/components/shell/use-priority-scroll-cue.ts — Hook that marks a scrolling tab strip with data-more-l / data-more-r so nav.css draws a fade and arrow
src/components/shell/focus-after-more.ts — Moves focus after a pick from the More menu (active tab, More button, or main heading).
src/components/shell/palette-items.test.ts — Tests for the palette result list (every kind shows, second line kept)
src/components/shell/scroll-pop-into-room.ts — Scrolls the page so a popover's last line is in view
src/components/shell/badge-text.ts — the words a tab count stands for, used as the badge tooltip
src/components/shell/badge-text.test.ts — tests for badgeText
src/components/ui/ColumnWidths.tsx — Colgroup for fixed-layout tables; spreads relative text-column weights as percentages, data-col on each col so a hidden column's col hides with it
src/components/ui/CountedTextInput.tsx — Text box with a live character counter next to its limit
src/components/ui/DateRangeFields.tsx — From and To date boxes with visible labels, that hold back the form when To is before From
src/components/ui/Dialog.test.tsx — Tests for Dialog and Drawer: the X button and leaving it out
src/components/ui/DialogCloseButton.tsx — The X button at the top right of a dialog or panel
src/components/ui/DialogFrame.tsx — The bare dialog (scrim, panel, Escape, focus) that Dialog and ConfirmDialog are built on
src/components/ui/DiscardChangesDialog.tsx — The one "Discard what you typed?" question asked when a dialog or panel is closed with typed changes
src/components/ui/fixed-column-widths.ts — Constants for the select, actions and minimum column widths and the percent share.
src/components/ui/column-width-kind.ts — `ColumnWidthMap` type and the fixed-or-text column test
src/components/ui/min-width-style.ts — Header min-width style for fixed columns
src/components/ui/useErrorIntoView.ts — Scrolls a dialog's or drawer's first alert into view above the sticky footer
src/components/ui/width-class.ts — `fx` or `tx` class for a column
src/components/ui/autosize-textarea.ts — JS autosize fallback for browsers without `field-sizing`
src/components/ui/back-scope-context.ts — the person-and-workspace context
src/components/ui/stat-columns.test.ts — Tests for the above
src/components/ui/stat-columns.ts — Picks balanced column counts for tile rows
src/components/ui/visible-alerts.ts — Lists the alerts that have text in a panel
src/components/ui/Pager.tsx — Shared Previous/Next and "Go to page" pager (links, or with onPage buttons that stay and are aria-disabled at the ends) with a "x-y of N · page p of n" summary; pageParam names the page for a second list on the same page
src/components/ui/PagerJump.test.tsx — tests the jump box: keys, clicks, messages, size
src/components/ui/PagerJump.tsx — "Go to page" box and Go button for a paged list (link or button mode)
src/components/ui/show-list-start.ts — Scrolls a list's start into view after a page jump
src/components/ui/show-list-start.test.ts — Tests for showListStart
src/components/ui/pager-href.test.ts — Unit test for the pager link builder
src/components/ui/pager-href.ts — Builds a list link with ?page=N (or another named page parameter), keeping the filters
src/components/ui/MenuPop.test.tsx — Test for it
src/components/ui/MenuPop.tsx — Popover as a named group that takes and returns focus
src/components/ui/move-menu-focus.ts — Arrow keys, Home and End move between the choices of an open menu
src/components/ui/move-menu-focus.test.ts — Tests for moveMenuFocus
src/components/ui/MenuPop.keys.test.tsx — Tests that the shared menu moves focus with the arrow keys
src/components/ui/dialog-forms-no-autofocus.test.ts — Guards the focus-return fix
src/components/ui/useMenuFocus.ts — Focus handling for menus
src/components/ui/TableToolbar.tsx — Shared list toolbar: search and filters on the left, "..." then Columns on the right
src/components/ui/Field.test.tsx — Test for the label id and aria-labelledby
src/components/ui/FieldLabelProvider.tsx — Client provider for that context
src/components/ui/FieldWarning.tsx — A soft warning under a field: it never blocks the save
src/components/ui/UnsavedChangesGuard.tsx — Warns before unsaved edits are lost: browser prompt on close or refresh, and "Leave without saving?" on any link that leaves the page, on Back and Forward and on Log out
src/components/ui/WarnedDateInput.tsx — Date box (DateInput) that warns, without blocking, when the date is over five years away
src/components/ui/counts-as-typed.test.ts — Tests for which field changes count as typed
src/components/ui/counts-as-typed.ts — Whether a field change counts as something typed worth keeping (inside a form, not a search box)
src/components/ui/field-label-context.ts — React context holding the Field label id
src/components/ui/form-saved-event.ts — Event name sent on a form when a save has worked, so dialogs and pages forget "unsaved"
src/components/ui/is-leave-label.test.ts — Tests for isLeaveLabel
src/components/ui/is-leave-label.ts — Whether a button text is a way out of a dialog (Cancel, Close), which asks first like the X
src/components/ui/leaving-href.test.ts — Tests for leavingHref
src/components/ui/leaving-href.ts — The path a clicked link would leave to, or null for new tabs, downloads, other sites and same-page links
src/components/ui/list-memory.test.ts — Tests that a list's page and category come back after Back
src/components/ui/lock-page-scroll.test.ts — Tests for the counted page scroll lock
src/components/ui/lock-page-scroll.ts — Stops the page behind an open dialog or panel from scrolling (counted, so only the panel has a scrollbar)
src/components/ui/mark-dialog-dirty.test.ts — Tests for markDialogDirty
src/components/ui/mark-dialog-dirty.ts — Tells the open dialog that something that is not a form field changed (a drawn signature), so closing asks first
src/components/ui/reveal-new-row.test.ts — Tests for revealNewRow
src/components/ui/reveal-new-row.ts — Scrolls a newly added row (data-row-id) into view and marks it for a moment; opens a closed group that holds it
src/components/ui/use-dirty-form.ts — True once the person has changed something in a form (pair with UnsavedChangesGuard)
src/components/ui/trap-targets.ts — trapTargets(): the page parts held inert while a panel traps focus (a panel marked data-keep-top-bar leaves the top bar usable)
src/components/ui/trap-targets.test.ts — Tests for trapTargets
src/components/ui/OverlayPortal.tsx — Draws a dialog or panel under the page body so no table cell, sticky bar or card can trap it (in place on the server and while hydrating)
src/components/ui/has-newer-modal.ts — hasNewerModal(): true when a dialog or drawer opened after this one is on top, so this one's focus trap leaves Tab alone
src/components/ui/has-newer-modal.test.ts — Tests for hasNewerModal
src/components/ui/mark-dirty-after-event.ts — markDirtyAfterEvent(): turns a form's dirty flag on after the typing event, so a controlled box (the date box) keeps the first typed character
src/components/ui/mark-dirty-after-event.test.ts — Test: the dirty flag is set after the event, not during it
src/components/ui/use-discard-guard.ts — Dialog and Drawer: Escape, the X and a click outside ask before throwing away typed changes
src/components/ui/use-field-label-id.ts — Hook that reads the Field label id
src/components/ui/BulkBar.tsx — The bar of actions for ticked rows; floats over the bottom of the page so the table does not move
src/components/ui/ClipText.tsx — One line of text that ends in an ellipsis, with the full text as its hover title
src/components/ui/ClipName.tsx — A name inside a sentence, cut at about forty characters with the full name as its hover title
src/components/ui/ClipName.test.tsx — Tests for ClipName (class, hover title, whole name kept)
src/styles/names-records.test.ts — Tests the style rules for two-line company suggestions, the Preview hint, the drop-zone icon and the edit note line
src/styles/home-companies-layout.test.ts — Pins the notice wrap, hint weight, wrapping company name and overdue colour rules
src/styles/company-overview-layout.test.ts — Pins the overview grid: one, two and four columns and the wide card spans
src/styles/narrow-layout.test.ts — Tests that the narrow-width and zoom rules are in the style sheets (the phone cards' Sort by row, pinned dialog footers, bottom bar names, bell panel, company names wrap, thumbnail outline)
src/styles/work-layout.test.ts — Tests that the task board footer, overdue pill and phone card rules are in work.css
src/styles/seg-thirds.test.ts — Tests that the phone rule for three tabs to a line (thirds) is in the controls style sheet
src/styles/esigning-sign-rules.test.ts — Tests the signing page rules: box labels, clickable boxes in token colours, centred link buttons and the staff phone preview
src/styles/signing-layout-rules.test.ts — Tests the signing page layout rules: menu width, one-line names, signature panel spacing, the field guide, the picker corners and the phone header and dialog buttons
src/styles/public-frame-rules.test.ts — Tests that public pages follow the device theme, the signing header starts at the top on a phone and the sticky bar paints no band
src/styles/esigning-fields.test.ts — Tests step 3's side cards on tablets and phones, the tab corners and the warning's reason on touch screens and the one-line tab names
src/styles/touch-targets.test.ts — Tests that each control class (calendar buttons too) has its 44px touch rule and mouse sizes stay
src/components/shell/SearchTrigger.test.tsx — Tests that the search button's name matches its visible text
src/components/ui/DataTable.test.tsx — Tests DataTable sorting, totals row, row link, the scroll box round every table, data-col on cols and cells, hover titles, the tap-size tick-box label that the empty row has no row id
src/components/ui/data-table-empty.test.tsx — Tests what DataTable tells its box: an empty table still fits its columns with no note, and whether cells wrap
src/styles/signline.test.ts — Tests that a script signature stays on one line inside its signature line
src/styles/billing-table.test.ts — Tests the billing table's style rules (Timing header kept, totals label wraps, no empty Select cell on phone cards)
src/styles/esigning-wizard-rules.test.ts — Tests the new envelope wizard style rules: corner handles, loading note, thumbnails, focus ring, preview heading and problem links
src/components/ui/SortHeader.tsx — A sortable column header: a link that opens the list in that column order, with an arrow
src/components/ui/TotalsRow.tsx — The foot row of totals under a DataTable
src/components/ui/cell-title.test.ts — Tests the cell hover title
src/components/ui/cell-title.ts — The hover text of a DataTable cell that may be cut off
src/components/ui/node-text.test.tsx — Tests reading plain text out of React content
src/components/ui/node-text.ts — The plain text of React content, for hover titles
src/components/ui/ScrollBox.tsx — The box round a DataTable: measures itself and its table (again when fonts load) and draws what fit-table (set column widths) or fit-wrapped-table (wrapping cells: tight first) decides, with the note under it, also places the column grips and writes the resized widths (use-column-resize)
src/components/ui/ScrollBox.test.tsx — Tests that ScrollBox starts as a plain table box with nothing hidden and keeps the width its columns need as --t-need
src/components/ui/column-min-width.ts — The width in px a table column needs (tick box, fixed rem width, number, no-wrap or text)
src/components/ui/column-min-width.test.ts — Tests the width each kind of column needs
src/components/ui/columns-to-hide.ts — Which columns a table hides so the rest fit (hideFirst, then from the right, just-ticked ones last; kept columns never)
src/components/ui/columns-to-hide.test.ts — Tests the order columns are hidden in and that kept columns stay
src/components/ui/fit-table.ts — What a table box draws at its width: hidden columns, their labels, Show all, and whether it scrolls sideways
src/components/ui/fit-table.test.ts — Tests hiding, Show all, its reset, and when the box scrolls
src/components/ui/fit-wrapped-table.ts — For a table whose cells wrap: by its measured width, draws it tight, then hides one column at a time
src/components/ui/fit-wrapped-table.test.ts — Tests the measured steps, Share capital's short values included
src/components/ui/use-font-loads.ts — Counts finished web font loads, so a table measured with the fallback font is measured again
src/components/ui/track-added-columns.ts — Remembers the columns ticked since a table first showed, so fitting hides them last
src/components/ui/track-added-columns.test.ts — Tests which columns count as just ticked
src/components/ui/hidden-column-css.ts — The CSS that hides chosen columns of one table box from 768px up (phone cards keep all)
src/components/ui/hidden-column-css.test.ts — Tests the column-hiding CSS, the re-spread text-column shares and that unsafe keys are dropped
src/components/ui/HiddenColumnsNote.tsx — The line under a table naming the hidden columns, with Show all columns or Fit to width
src/components/ui/HiddenColumnsNote.test.tsx — Tests the hidden-columns line in both states
src/styles/tablet-layout.test.ts — Tests the tablet breakpoints: rail and tables from 768px, one-row top bar, two columns from 960px, one-line stepper, e-signing wizard, list and envelope page, the floating bar above the dock on phones only
src/components/shell/scroll-pop-into-room.test.ts — Tests that a low menu scrolls into view, clear of the phone dock only on phones
src/components/ui/sort-href.test.ts — Tests the sort header and pager sort links
src/components/ui/sort-href.ts — Builds the link a sortable column header opens (asc, desc, back to default)
src/components/ui/use-table-sort.test.tsx — Tests the browser-side table sort hook
src/components/ui/use-table-sort.ts — Hook: sorts a client table from ?sort= and ?dir= (names without regard to capitals)
src/components/ui/with-sort.ts — Adds the sort to a list link so pager links keep the order
src/components/ui/Pager.test.tsx — Tests the pager range text, the cut-off plus and the onPage buttons, which stay on the last page
src/components/ui/watch-typed.test.ts — Tests for watchTyped: failed then corrected saves, nested dialogs
src/components/ui/watch-typed.ts — Keeps the "something was typed" memory of a dialog or panel, form by form (set by changes, cleared only by that form's successful save)
src/components/ui/DateInput.test.tsx — Tests for DateInput, DateTimeInput and the date box messages, wire, leave and sync rules
src/components/ui/DateInput.tsx — App date box: shows and accepts 1 Dec 2026, day-first 01/12/2026, short years and "today", posts YYYY-MM-DD; a click anywhere in the box or on the calendar button opens the calendar, Today fills in today
src/components/ui/DateInput.today.test.tsx — Tests the Today button: same result as the calendar's Today, typed today, its name, and the boxes without it
src/components/ui/DateInputToday.tsx — The Today button inside the date box, named with its field, in a frame that hides it when the box is narrow
src/components/ui/date-input-offers-today.ts — Whether the date box shows its Today button (allowed, editable, and empty or on another day)
src/components/ui/date-input-offers-today.test.ts — Tests for dateInputOffersToday
src/components/ui/DateTimeInput.tsx — Date box plus a 24-hour time box that posts YYYY-MM-DDTHH:mm
src/components/ui/date-input-message.ts — What is wrong with the text typed in a date box, read by the full rule (not a date, before min, after max)
src/components/ui/date-input-text.ts — A YYYY-MM-DD day as the text the date box shows
src/components/ui/statusLabel.test.ts — Tests for statusLabel
src/components/ui/date-input-wire.ts — What the date box posts, read by the full rule: empty, an ISO day, or the text as typed
src/components/ui/date-input-typing.ts — What a parent hears while the date box is typed in
src/components/ui/date-input-leave.ts — What the date box does on leaving: app format (short years read too), tell the parent a day typing did not tell, or keep unreadable text
src/components/ui/date-input-sync.ts — The text a controlled date box should show for a new value (full reading rule), or null
src/components/ui/date-time-wire.ts — What a date-and-time field posts (the date read by the full rule; a date with no time is 00:00)
src/components/ui/date-time-wire.test.ts — Tests for dateTimeWire
src/components/ui/CalendarGrid.tsx — The calendar's weekday row and its 42 day buttons (one tab stop, focus follows the active day)
src/components/ui/CalendarHeader.tsx — The calendar's month steps and month and year choosers
src/components/ui/CalendarPopover.tsx — Draws the calendar over the page beside its box (measured height); closes on Escape (before a dialog sees it), on a press outside and when focus leaves it (calendarFocusLeft)
src/components/ui/ColumnResizeHandle.test.tsx — Tests the column grip: drag, arrow keys, Home and double-click reset, and that a click never sorts
src/components/ui/ColumnResizeHandle.tsx — The grip on a table header's right edge: drag or arrow keys move the column border, double-click or Home resets; named for screen readers
src/components/ui/DateCalendar.tsx — The calendar panel (month header, day grid, Today); keyboard moves between days, knows nothing of the text box
src/components/ui/DateInput.calendar.test.tsx — Tests that the date box itself opens the calendar, the native control is gone, and the calendar panel's markup and limits
src/components/ui/inside-open-calendar.ts — Whether a press landed inside an open date calendar (so a popover holding the date box stays open)
src/components/ui/inside-open-calendar.test.ts — Tests for insideOpenCalendar
src/components/ui/announce-date-pick.ts — Tells the form a calendar pick is an edit (input and change events from the hidden field or the box's wrapper, and one React's onChange on a parent hears)
src/components/ui/announce-date-pick.test.ts — Tests for announceDatePick
src/components/ui/calendar-focus-left.ts — Whether focus has left the calendar and its date box (checked a tick after a blur)
src/components/ui/calendar-focus-left.test.ts — Tests for calendarFocusLeft
src/components/ui/date-input-wiring.test.ts — Pins, as text, where the date box and calendar are hooked into the dialog trap, popovers and form events
src/components/shell/pressed-outside.ts — Whether a press is outside a popover (a press in an open date calendar is not)
src/components/shell/pressed-outside.test.ts — Tests for pressedOutside
src/components/shell/StuckUpdateNudge.tsx — Draws nothing; re-renders twice a second so a server action reply React lost track of still shows (mounted in the staff layout, so public pages do not run it)
src/components/shell/focus-left.ts — focusLeft(area, target): focus has left a popover (not its calendar, a box around it, or a dialog it opened)
src/components/shell/start-render-nudge.ts — Calls a render on a 500 ms beat while the page is visible, with no timer while hidden; returns the stop
src/components/shell/start-render-nudge.test.ts — Tests for startRenderNudge
src/components/shell/stuck-update-nudge-mount.test.ts — Pins that only the staff layout mounts StuckUpdateNudge
src/components/shell/useDismiss.focus.test.ts — Tests an open menu closes when focus leaves it
src/components/ui/calendar-constants.ts — Sizes, year limits and month and weekday labels of the calendar
src/components/ui/calendar-key-action.ts — What a key pressed in the date text box does to the calendar (open, move in, close, commit on Enter)
src/components/ui/calendar-key-action.test.ts — Tests for calendarKeyAction
src/components/ui/calendar-month-allowed.ts — Whether a month has any day between min and max
src/components/ui/calendar-month-allowed.test.ts — Tests for calendarMonthAllowed
src/components/ui/calendar-month-grid.ts — The 42 day keys a month shows, Sunday first
src/components/ui/calendar-month-grid.test.ts — Tests for calendarMonthGrid
src/components/ui/calendar-popover-position.ts — Where the calendar goes beside its box: below or above, kept 16px inside the screen
src/components/ui/calendar-popover-position.test.ts — Tests for calendarPopoverPosition, including a 390px phone
src/components/ui/calendar-start-day.ts — The day the calendar opens on (the typed day or today, inside min and max)
src/components/ui/calendar-start-day.test.ts — Tests for calendarStartDay
src/components/ui/calendar-years.ts — The years the calendar's year list holds, newest first
src/components/ui/calendar-years.test.ts — Tests for calendarYears
src/components/ui/clamp-day.ts — Keeps a YYYY-MM-DD day inside min and max
src/components/ui/clamp-day.test.ts — Tests for clampDay
src/components/ui/date-input-read.ts — The full reading rule of a typed date: the shared rule plus two-digit years (1/12/26, 28sep25), day first, and "today" or "t"
src/components/ui/is-today-word.ts — True for "today" or "t" typed in a date box
src/components/ui/is-stored-today-word.ts — True while a date box still holds the word "today" it was given, which is posted as it was stored
src/components/ui/date-input-read.test.ts — Tests for readDateInput
src/components/ui/move-calendar-day.ts — Where focus goes in the calendar for an arrow, Home, End, PageUp or PageDown key
src/components/ui/move-calendar-day.test.ts — Tests for moveCalendarDay
src/components/ui/shift-day-months.ts — Moves a YYYY-MM-DD day by whole months, cutting to the month's last day
src/components/ui/shift-day-months.test.ts — Tests for shiftDayMonths
src/components/ui/watch-calendar-escape.ts — Closes the calendar on Escape before a dialog's own Escape listener sees it
src/components/ui/watch-calendar-escape.test.ts — Tests that Escape stops at the calendar and other keys pass
src/styles/calendar.css — The date calendar: popover card, month header, day buttons, Today (tokens only)
src/styles/calendar-styles.test.ts — Tests that calendar.css has no hex colour, loads before touch.css, is 44px on touch and fits a phone
src/components/ui/DateTimeInput.test.tsx — Checks the date and time box starts on a given moment and posts it unchanged
src/components/ui/DrawerHead.tsx — A drawer's one header row: title (two lines at most) and the X, staying in view
src/components/ui/TimeInput.test.tsx — Tests for TimeInput
src/components/ui/TimeInput.tsx — Time of day box: free typing plus a list of times, written as 2:30 pm
src/components/ui/time-options.test.ts — Tests for timeOptions
src/components/ui/time-options.ts — The times of day the TimeInput list offers
src/components/ui/PathCrumbs.test.tsx — Tests the folder path: buttons, plain parts, the narrow-screen menu
src/components/ui/PathCrumbs.tsx — a folder path as buttons with the middle folded into a menu when narrow
src/components/ui/ResizableTableBox.test.tsx — Tests the resizable box around a hand-built table
src/components/ui/ResizableTableBox.tsx — The box around a hand-built table (.t-own) whose header cells get column grips; saves widths when given a table id
src/components/ui/before-back.ts — Name of the event that comes before the browser's Back or Forward is followed
src/components/ui/catch-back.ts — Holds the browser's own Back and Forward on a page with unsaved work, and asks
src/components/ui/history-step.ts — How far Back or Forward went, also in a browser without the Navigation API
src/components/ui/number-history.ts — Numbers the pages of the history where the browser does not
src/components/ui/read-history-step.ts — The number a page of the history was given
src/components/ui/before-log-out.ts — The event Log out sends first, so that a page with unsaved words can ask
src/components/ui/column-resize-css.test.ts — Tests the resized-width CSS: wide screens only, safe keys only, child selectors only
src/components/ui/column-resize-css.ts — The CSS that pins one table's resized columns to percent widths from 768px up (phone cards keep their layout)
src/components/ui/column-resize-step.test.ts — Tests the arrow-key step of a column grip
src/components/ui/column-resize-step.ts — How far an arrow key moves a column border: 16px, 64px with Shift
src/components/ui/column-widths-storage-key.test.ts — Tests the saved-widths key and that it never collides with the visible-columns key
src/components/ui/column-widths-storage-key.ts — The localStorage key that holds one table's resized column widths
src/components/ui/drawer-close-context.ts — Context: the drawer's close, for the X in DrawerHead
src/components/ui/drawer-head.test.tsx — Tests the drawer header row holds the title and the one X
src/components/ui/measure-columns.test.tsx — Tests reading a table's drawn columns as percents, which can resize and their minimums
src/components/ui/measure-columns.ts — Reads a table's drawn header cells: width as a percent, which ones can be resized, and each one's minimum
src/components/ui/menus-share-dismiss.test.ts — Tests popovers close through useDismiss, not their own listeners
src/components/ui/read-stored-widths.test.ts — Tests reading saved column widths, including bad or hostile saved text
src/components/ui/read-stored-widths.ts — Reads a table's saved column widths; null when nothing usable is saved
src/components/ui/read-tab-memory.ts — reads a remembered value
src/components/ui/resize-columns.test.ts — Tests moving a column border: neighbour partner, minimums, total kept
src/components/ui/resize-columns.ts — Moves the border between a column and its neighbour, keeping the total and every minimum
src/components/ui/same-columns.test.ts — Tests the check that saved widths are for the columns now drawn
src/components/ui/same-columns.ts — Says whether saved column widths are for exactly the columns now drawn (a column that came or went means they are not applied)
src/components/ui/tell-back-first.ts — Tells the page about Back or Forward before Next.js hears of it
src/components/ui/use-column-resize.test.tsx — Tests column resizing of a table box: handles, keys, drag, saving, reset, hidden columns
src/components/ui/use-column-resize.tsx — Column resizing for one table box: places the grips in the header cells, holds the widths, saves them and writes their CSS (only while the columns drawn are the ones the widths were made for)
src/components/ui/use-focus-heading-after-back.test.ts — Tests focus goes to the step heading after a wizard Back or Next
src/components/ui/use-focus-heading-after-back.ts — Hook: after a wizard's Back or Next drops focus, the step's heading (or a preferred one) takes it
src/components/ui/write-stored-widths.test.ts — Tests saving and clearing column widths, and that storage errors are ignored
src/components/ui/write-stored-widths.ts — Saves a table's resized column widths; null clears them
src/components/ui/write-tab-memory.ts — writes a remembered value
src/styles/pickers.css — folder path (clickable parts and folder names underlined), new-folder form and refreshing-list styles
src/styles/pickers-links.test.ts — Tests that clickable path parts and folder names are underlined with theme colours only, have a 44 px touch tap area on a pseudo-element, and are muted when disabled
src/styles/table-rows.test.ts — Tests the table row colours (stripe, hover, ticked), the column grip rules and the e-signing list button styles
src/styles/forms-choices.css — choices on the public form and in the builder: option boxes, buttons and cards, nested choices, signature box, searchable list, option lists dialog
src/styles/forms-choices.test.ts — Test: the choices stylesheet uses no hex colours, has a phone rule, a pill focus style, equal-height pills and cards, and a locked-option style
src/styles/forms-layout.test.ts — Test: repeat section spans the form grid, labels break between words, review control is a 2-column grid, answer labels align to the row top
src/styles/document-screens.test.ts — CSS rule tests for the screens of document generation: the editor's paper matches the printed page
src/styles/walk-faults.test.ts — CSS rule tests for the layout faults found in the browser walk-through

## src/components/history
src/components/history/VersionHistory.tsx — Body of any history page: version list, compare, restore bar (templates, sections, documents)
src/components/history/VersionHistory.test.tsx — Tests the shared history screen
src/components/history/VersionList.tsx — The versions, newest first, 20 to a page: number, what made it, who and when
src/components/history/CompareWith.tsx — Select for the version to compare with
src/components/history/ComparePaper.tsx — The compared wording on paper: words removed and added, or the name of a change without words
src/components/history/DetailChanges.tsx — Settings that differ between two versions, before and after
src/components/history/RestoreBar.tsx — Restore button with its hint; posts id, version and the version the page showed
src/components/history/history-href.ts — Address of one state of a history page
src/components/history/history-types.ts — HistoryVersion, HistoryView and RestoreState
src/components/history/read-history-view.ts — Reads the history page's state from its address; anything unusable falls back to the newest change
src/components/history/read-history-view.test.ts — Tests for it
src/components/history/versions-per-page.ts — Versions on one page of the list (20)
src/components/score/ScoreWorkingJobs.tsx — Reads a record's jobs, asks Score how they stand and shows the strip
src/components/score/score-work-views.test.tsx — Tests for the words of each state on the strips, the card and Earlier questions
src/components/score/home/ScoreWorkingBoxJob.tsx — Asks how the Start here item's job stands; once ended, the offer or the plain steps
src/components/score/home/ScoreWorkingBoxJob.test.tsx — Tests for the card while the job is open, silent, old or ended

## Section library (editor of one section)
src/components/editor/InlineStyleButtons.tsx — Bold, italic and underline
src/components/editor/InsertFieldMenu.tsx — Puts a field, or a list that repeats, in the text as the token the renderer fills in
src/components/editor/date-nodes.ts — A date to ask for as the text of a template, in the look that was picked
src/components/editor/LibraryEditor.tsx — The editor of one section of the library
src/components/editor/LibraryToolbar.tsx — The toolbar of a section of the library
src/components/editor/link-nodes.ts — A section of the library as it is put in a text: its heading and the link
src/components/editor/draw-numbers.ts — The numbers of a text beside its paragraphs, as they print
src/components/editor/section-number.ts — the number a library section prints with, drawn beside its first line in the editor
src/components/editor/use-side-height.ts — Keeps the height of a column on it as --side-h, so that the stylesheet can let the column follow the page
src/components/editor/use-sections-folded.ts — Hook: whether the list of sections beside a template is folded away, kept in this browser
src/components/editor/find-missing-place.ts — The first place in a text on the screen that says a section is missing, or holds its code
src/components/editor/sight-band.ts — The part of the window in which the text can be read, between the toolbar and the bar at the foot
src/components/editor/bring-into-sight.ts — Scrolls the page until a box stands in that part
src/components/editor/words-box.ts — Where the words of parts of the paper stand on the screen, without the room between two sheets
src/components/editor/scroll-edges.ts — For ProseMirror: the cursor stays in that part while somebody types

## src/components/sections (the list of sections, for a template and a document)
src/components/sections/SectionRows.tsx — The list in the order of print: choose, switch, move, add between two, more in the menu; holds no sections itself
src/components/sections/SectionRow.tsx — One row of it
src/components/sections/MoveGrip.tsx — The handle to drag a row of a list of sections or people
src/components/sections/MoveItems.tsx — Move up and Move down in the menu of such a row
src/components/sections/section-row-data.ts — What a row needs to know
src/components/sections/use-section-drag.ts — Dragging a row by its handle
src/components/sections/drop-place.ts — Where a dragged row goes
src/components/sections/drop-place.test.ts — Property test: the line shown is where it ends up
src/components/sections/AddSectionDialog.tsx — Add section: tick several of the library, or write one
src/components/sections/LibraryPicks.tsx — The library to tick from, with a search
src/components/sections/WriteSectionForm.tsx — Name, kind, wording and start of a new section; also adds one to the library
src/components/sections/StartChoice.tsx — How a section starts: always on, or can be switched off, on or off at the start
