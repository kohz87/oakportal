import { VIEWPORT_HEIGHT } from "./constants.mjs";

// localStorage key for the app's theme choice (src/components/shell/shell-keys.ts). The app reads it before first paint.
const THEME_KEY = "op_theme";

// A fresh context for one app view: the signed-in state (none for signed-out views), the app's theme preference set to the
// view's theme, and the colour scheme emulated to match.
export async function newAppContext(browser, view, width, state) {
  const theme = view.theme === "dark" ? "dark" : "light";
  const context = await browser.newContext({
    viewport: { width, height: VIEWPORT_HEIGHT },
    colorScheme: theme,
    ...(view.signedOut ? {} : { storageState: state }),
  });
  await context.addInitScript(
    ([key, value]) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Storage can be unavailable on some pages; the colour scheme emulation still applies.
      }
    },
    [THEME_KEY, theme],
  );
  return context;
}
