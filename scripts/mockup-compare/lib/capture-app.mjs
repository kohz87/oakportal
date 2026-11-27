import { join } from "node:path";
import { BASE_URL, OUT_DIR, PUBLIC_URL, STYLE_WIDTH } from "./constants.mjs";
import { readRoleStyles } from "./read-role-styles.mjs";
import { resolveAppUrl } from "./resolve-app-url.mjs";
import { ROLES, STYLE_PROPS } from "./style-roles.mjs";
import { visitSide } from "./visit-side.mjs";

// Captures the Oakportal side of a view at one width, in a new page of the given context.
export async function captureApp(context, view, width) {
  if (!view.app) return { status: "missing", styles: null, shot: false };
  if (view.public && !PUBLIC_URL) return { status: "skipped: PUBLIC_URL not set", styles: null, shot: false };
  const page = await context.newPage();
  try {
    await page.emulateMedia({ colorScheme: view.theme === "dark" ? "dark" : "light" });
    const pairs = ROLES.map((r) => [r.role, r.app]);
    return await visitSide(page, resolveAppUrl(view.app, view.public ? PUBLIC_URL : BASE_URL), {
      steps: view.appSteps,
      undo: view.appUndoSteps,
      file: join(OUT_DIR, view.id, "app-" + width + ".png"),
      readStyles: width === STYLE_WIDTH ? (p) => readRoleStyles(p, pairs, STYLE_PROPS) : null,
    });
  } finally {
    await page.close();
  }
}
