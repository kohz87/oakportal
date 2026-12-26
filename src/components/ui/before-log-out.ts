/** The event on the window before somebody is signed out from the profile menu. A page with unsaved work cancels it, asks, and signs out itself (go) when the person says so (UnsavedChangesGuard.tsx). */
export const BEFORE_LOG_OUT = "oak:before-log-out";
export type BeforeLogOut = CustomEvent<{ go: () => void }>;
