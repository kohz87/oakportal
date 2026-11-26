# Oakportal code map

Every file in src/ (except src/generated), prisma/, scripts/, tests/ and docs/, plus the root config files, is listed here with one line saying what it does. Update the right file in the same change as the code: add a line when you add a file, edit it when behaviour changes, delete it when the file goes. Server, lib, database, scripts, tests and config live in [CODEMAP-server.md](CODEMAP-server.md).

Generated or ignored, not listed: src/generated (Prisma client), prisma/migrations/ (one folder per migration, currently 20261126160542_core), tests/output/ (screenshots from check:screens), node_modules, .next, storage.

## App routes: auth
| File | Purpose |
| --- | --- |
| src/app/(auth)/change-password/actions/change-password-action.ts | Server action: changes own password |
| src/app/(auth)/change-password/ChangePasswordForm.tsx | Current + new password form; "required" mode for forced change |
| src/app/(auth)/change-password/page.tsx | Change-password page (signed in) |
| src/app/(auth)/forgot-password/actions/request-reset-action.ts | Server action: requests reset email without revealing accounts |
| src/app/(auth)/forgot-password/ForgotPasswordForm.tsx | Email form; always shows "sent" |
| src/app/(auth)/forgot-password/page.tsx | Forgot-password page |
| src/app/(auth)/layout.tsx | Auth frame: styles plus centred card, no app shell |
| src/app/(auth)/login/actions/sign-in-action.ts | Server action: checks credentials, sets session cookie |
| src/app/(auth)/login/LoginForm.tsx | Sign-in form (client) wired to signInAction |
| src/app/(auth)/login/page.tsx | Sign-in page; reads ?next |
| src/app/(auth)/reset-password/actions/reset-password-action.ts | Server action: sets password from emailed token |
| src/app/(auth)/reset-password/page.tsx | Reset page; reads ?token |
| src/app/(auth)/reset-password/ResetPasswordForm.tsx | New-password form with live rule checklist |
| src/app/(auth)/sign-out/route.ts | POST route: revokes session, clears cookie, redirects to /login |

## App routes: public
| File | Purpose |
| --- | --- |
| src/app/(public)/f/[slug]/page.tsx | Form link: NotActiveCard (not built; Phase 3) |
| src/app/(public)/layout.tsx | Public frame for client links and certificate checks |
| src/app/(public)/r/[token]/page.tsx | Document-request link: NotActiveCard (not built; Phase 3) |
| src/app/(public)/s/[token]/page.tsx | Signing link: NotActiveCard (not built; Phase 3) |
| src/app/(public)/verify/[id]/page.tsx | Certificate check page (sample data only) |
| src/app/(public)/verify/[id]/VerifyForm.tsx | ID lookup form for certificate check |

## App routes: staff
| File | Purpose |
| --- | --- |
| src/app/(staff)/layout.tsx | Staff layout: loads session, workspaces, builds AppShell |
| src/app/(staff)/page.tsx | Home placeholder (greeting only) |
| src/app/(staff)/shell-actions.ts | Server actions for the shell: switchWorkspace, signOut |
| src/app/layout.tsx | Root layout: html/body, title, globals.css |
| src/app/globals.css | Minimal reset (box-sizing, body margin) |
| src/app/favicon.ico | Site icon |

### Placeholder staff pages (44)
Each renders PlaceholderPage with its nav page id. Replace the page and move its row into the table above when it is built.

| Path (under src/app/(staff)) | Status |
| --- | --- |
| /acra | placeholder (Phase 1) |
| /communication | placeholder (Phase 1) |
| /companies/[id]/audit | placeholder (Phase 1) |
| /companies/[id] | placeholder (Phase 1) |
| /companies | placeholder (Phase 1) |
| /contacts/[id]/audit | placeholder (Phase 1) |
| /contacts/[id] | placeholder (Phase 1) |
| /contacts | placeholder (Phase 1) |
| /deadlines | placeholder (Phase 2) |
| /documents/esigning/[id] | placeholder (Phase 3) |
| /documents/esigning/new | placeholder (Phase 3) |
| /documents/esigning | placeholder (Phase 3) |
| /documents/forms/[id]/builder | placeholder (Phase 3) |
| /documents/forms/[id]/drafts/[did] | placeholder (Phase 3) |
| /documents/forms/[id] | placeholder (Phase 3) |
| /documents/forms/[id]/responses/[rid] | placeholder (Phase 3) |
| /documents/forms | placeholder (Phase 3) |
| /documents/generated/[id] | placeholder (Phase 3) |
| /documents/generated | placeholder (Phase 3) |
| /documents/generate | placeholder (Phase 3) |
| /documents/intake | placeholder (Phase 3) |
| /documents/vault/[id] | placeholder (Phase 3) |
| /documents/vault | placeholder (Phase 3) |
| /money/billing | placeholder (Phase 4) |
| /money/coa | placeholder (Phase 4) |
| /money/fx | placeholder (Phase 4) |
| /pipelines | placeholder (Phase 2) |
| /profile/signature | placeholder (Phase 0) |
| /services | placeholder (Phase 2) |
| /setup/audit | placeholder (Phase 5) |
| /setup/backup | placeholder (Phase 5) |
| /setup/bin | placeholder (Phase 5) |
| /setup/calendar | placeholder (Phase 5) |
| /setup/catalog | placeholder (Phase 5) |
| /setup/connectors | placeholder (Phase 5) |
| /setup/mcp | placeholder (Phase 5) |
| /setup/partials/[id] | placeholder (Phase 5) |
| /setup/partials | placeholder (Phase 5) |
| /setup/roles | placeholder (Phase 5) |
| /setup/rules | placeholder (Phase 5) |
| /setup/templates | placeholder (Phase 5) |
| /setup/users | placeholder (Phase 5) |
| /setup/workspace | placeholder (Phase 5) |
| /tasks | placeholder (Phase 2) |

## Shell
| File | Purpose |
| --- | --- |
| src/components/shell/AppShell.tsx | Staff frame: dock, top bar, tabs, content, Ask Score, search |
| src/components/shell/AskScore.tsx | Ask Score window state (Ctrl J); no AI calls yet |
| src/components/shell/CompanySelect.tsx | Company filter; choice kept in cookie |
| src/components/shell/Dock.tsx | Left section dock / mobile bottom bar |
| src/components/shell/new-menu-items.ts | New-menu entries resolved against nav map |
| src/components/shell/NewMenu.tsx | "New" dropdown in the top bar |
| src/components/shell/Notifications.tsx | Bell popover listing notification items |
| src/components/shell/page-badge.ts | Live badge count for a nav page |
| src/components/shell/palette-items.ts | Search palette filtering over nav pages + extras |
| src/components/shell/placeholder-href.ts | fillPath(): fills [id] segments in route paths |
| src/components/shell/PlaceholderPage.tsx | Header + empty state for unbuilt screens |
| src/components/shell/placeholder-phase.ts | Maps nav section to workplan phase number |
| src/components/shell/ProfileMenu.tsx | Profile popover with sign-out |
| src/components/shell/resolve-tab-page.ts | Resolves hidden pages to their visible tab ancestor |
| src/components/shell/ScoreFab.tsx | Floating "Ask Score" pill |
| src/components/shell/ScorePanel.tsx | Ask Score chat window |
| src/components/shell/SearchPalette.tsx | Ctrl K jump palette |
| src/components/shell/SearchTrigger.tsx | Search pill that opens the palette |
| src/components/shell/SectionTabs.tsx | Underline tabs for the current section |
| src/components/shell/SetupTabs.tsx | Setup group tabs plus sub-page pills |
| src/components/shell/shell-keys.ts | Theme storage key and company cookie names |
| src/components/shell/SubPagePills.tsx | Pill switcher for pages in a Setup group |
| src/components/shell/ThemeToggle.tsx | Light/dark toggle, remembered locally |
| src/components/shell/toIconName.ts | Narrows nav icon name to a known IconName |
| src/components/shell/TopBar.tsx | Top bar: brand, pickers, search, New, theme, bell, profile |
| src/components/shell/types.ts | Shell types: ShellUser, WorkspaceOption, CompanyOption, BadgeInfo |
| src/components/shell/useDismiss.ts | Hook: close popover on outside click, Escape, route change |
| src/components/shell/WorkspaceSwitcher.tsx | Workspace picker calling a switch action |

## UI components
Import from "@/components/ui" (barrel).

| File | Purpose |
| --- | --- |
| src/components/ui/Avatar.tsx | Initials circle |
| src/components/ui/Badge.tsx | Small count badge |
| src/components/ui/buttonClasses.ts | Button variant/size to class names |
| src/components/ui/ButtonLink.tsx | Link styled as a button |
| src/components/ui/Button.tsx | Button with variants and sizes |
| src/components/ui/Card.tsx | Card with title, subtitle, actions |
| src/components/ui/ChipGroup.tsx | Single or multi-select chip set |
| src/components/ui/Chip.tsx | Toggle chip |
| src/components/ui/CompanyMark.tsx | Coloured company initials tile |
| src/components/ui/companyPalette.ts | Stable colour pair per company id |
| src/components/ui/cx.ts | Class-name joiner |
| src/components/ui/DataTable.tsx | Generic table with column defs |
| src/components/ui/Dialog.tsx | Modal dialog |
| src/components/ui/Drawer.tsx | Side drawer |
| src/components/ui/EmptyState.tsx | Empty-state block with icon |
| src/components/ui/Field.tsx | Labelled form field wrapper |
| src/components/ui/icons.ts | ICONS map of SVG markup from the prototype |
| src/components/ui/Icon.tsx | Renders an icon by name |
| src/components/ui/index.ts | Barrel: import UI from "@/components/ui" |
| src/components/ui/initials.ts | Initials from a name |
| src/components/ui/KeyValue.tsx | Label/value pair list |
| src/components/ui/ListRow.tsx | List row with title, subtitle, right slot, optional link |
| src/components/ui/PageHead.tsx | Page header: breadcrumb, title, actions |
| src/components/ui/Pill.tsx | Tone-coloured pill |
| src/components/ui/ProgressBar.tsx | Percent bar |
| src/components/ui/SearchBox.tsx | Search input |
| src/components/ui/SegmentedControl.tsx | Segmented button group |
| src/components/ui/SelectInput.tsx | Select element from options |
| src/components/ui/StatRow.tsx | Responsive row of Stat tiles |
| src/components/ui/Stat.tsx | KPI tile (hero, active, link) |
| src/components/ui/statusLabel.ts | Readable label for a status key |
| src/components/ui/StatusPill.tsx | Pill coloured by status |
| src/components/ui/statusTone.ts | Status word to pill tone |
| src/components/ui/Stepper.tsx | Step indicator |
| src/components/ui/Tabs.tsx | Tab bar |
| src/components/ui/TextArea.tsx | Styled textarea |
| src/components/ui/TextInput.tsx | Styled text input |
| src/components/ui/ToastContext.ts | Toast context and ToastApi type |
| src/components/ui/Toast.tsx | ToastProvider and toast display |
| src/components/ui/useOverlay.ts | Hook shared by Drawer/Dialog: Escape and focus |
| src/components/ui/useToast.ts | Hook to show a toast |

## Auth and public components
| File | Purpose |
| --- | --- |
| src/components/auth/AuthCard.tsx | White card used by auth and public pages |
| src/components/auth/AuthNotice.tsx | Tone-coloured notice box for auth pages |
| src/components/auth/PasswordRules.tsx | Live password rule checklist |
| src/components/public/CertificateResult.tsx | Certificate check result view |
| src/components/public/NotActiveCard.tsx | "Not active yet" card for unbuilt client links |

## Styles
| File | Purpose |
| --- | --- |
| src/styles/auth.css | Sign-in and public page styles |
| src/styles/base.css | Reset, typography, focus, reduced motion |
| src/styles/controls.css | Buttons, pills, chips, fields, tabs, toggles |
| src/styles/data.css | Tables, lists, stats, bars, empty states, steppers |
| src/styles/documents.css | Viewer, signing, wizard, PDF preview styles |
| src/styles/index.css | Entry: fonts, then all sheets in cascade order |
| src/styles/layout.css | App shell, main column, grids, page head |
| src/styles/nav.css | Dock, top bar, section tabs, search palette |
| src/styles/overlays.css | Scrim, modal, drawer, toast |
| src/styles/score.css | Ask Score window |
| src/styles/tokens.css | Design tokens (light-dark colours, radii) |
