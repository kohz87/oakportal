import { join } from "node:path";
import { BASE_URL, NAV_TIMEOUT_MS, OUT_DIR, PUBLIC_URL, STYLE_WIDTH } from "./constants.mjs";
import { newAppContext } from "./new-app-context.mjs";
import { readRoleStyles } from "./read-role-styles.mjs";
import { resolveAppUrl } from "./resolve-app-url.mjs";
import { ROLES, STYLE_PROPS } from "./style-roles.mjs";
import { visitSide } from "./visit-side.mjs";

// Captures the Oakportal side of a view at one width, in a fresh context built from the sign-in state.
export async function captureApp(browser, view, width, state) {
  if (!view.app) return { status: "missing", styles: null, shot: false };
  if (view.public && !PUBLIC_URL) return { status: "skipped: PUBLIC_URL not set", styles: null, shot: false };
  const context = await newAppContext(browser, view, width, state);
  try {
    const page = await context.newPage();
    const url = resolveAppUrl(view.app, view.public ? PUBLIC_URL : BASE_URL);
    const pairs = ROLES.map((r) => [r.role, r.app]);
    return await visitSide(page, {
      load: (p) => p.goto(url, { waitUntil: "load", timeout: NAV_TIMEOUT_MS }),
      steps: view.appSteps,
      undo: view.appUndoSteps,
      file: join(OUT_DIR, view.id, "app-" + width + ".png"),
      readStyles: width === STYLE_WIDTH ? (p) => readRoleStyles(p, pairs, STYLE_PROPS) : null,
    });
  } finally {
    await context.close();
  }
}
