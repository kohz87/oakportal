import { join } from "node:path";
import { OUT_DIR, STYLE_WIDTH, VIEWPORT_HEIGHT } from "./constants.mjs";
import { loadMockPage } from "./load-mock-page.mjs";
import { readRoleStyles } from "./read-role-styles.mjs";
import { ROLES, STYLE_PROPS } from "./style-roles.mjs";
import { visitSide } from "./visit-side.mjs";

// Opens the mockup view in a fresh context (no stored theme or state) and captures one width.
export async function captureMock(browser, view, width) {
  const context = await browser.newContext({
    viewport: { width, height: VIEWPORT_HEIGHT },
    colorScheme: view.theme === "dark" ? "dark" : "light",
  });
  try {
    const page = await context.newPage();
    const pairs = ROLES.map((r) => [r.role, r.mock]);
    return await visitSide(page, {
      load: (p) => loadMockPage(p, view.mock),
      steps: view.mockSteps,
      file: join(OUT_DIR, view.id, "mock-" + width + ".png"),
      readStyles: width === STYLE_WIDTH ? (p) => readRoleStyles(p, pairs, STYLE_PROPS) : null,
    });
  } finally {
    await context.close();
  }
}
