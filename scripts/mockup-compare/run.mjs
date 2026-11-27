import { chromium } from "playwright";
import { BASE_URL, VIEWPORT_HEIGHT, WIDTHS } from "./lib/constants.mjs";
import { buildOutputs } from "./lib/build-outputs.mjs";
import { captureApp } from "./lib/capture-app.mjs";
import { captureMock } from "./lib/capture-mock.mjs";
import { loadViews } from "./lib/load-views.mjs";
import { prepareApp } from "./lib/prepare-app.mjs";
import { recordResult } from "./lib/record-result.mjs";

// Opens every mockup view and its Oakportal route at 1440, 768 and 390, saves screenshots, then writes styles, tokens and the index.
async function main() {
  const missing = ["CHECK_EMAIL", "CHECK_PASSWORD"].filter((name) => !process.env[name]);
  if (missing.length > 0) throw new Error("set " + missing.join(" and ") + " in the environment; the Oakportal side signs in with them");
  const views = await loadViews();
  const results = new Map(views.map((view) => [view.id, { view, widths: {}, mockStyles: null, appStyles: null }]));
  const browser = await chromium.launch(process.env.OAK_CHROME ? { executablePath: process.env.OAK_CHROME } : {});
  try {
    for (const width of WIDTHS) {
      const signedIn = await browser.newContext({ viewport: { width, height: VIEWPORT_HEIGHT } });
      const anon = await browser.newContext({ viewport: { width, height: VIEWPORT_HEIGHT } });
      const probe = await signedIn.newPage();
      await prepareApp(probe);
      await probe.close();
      for (const view of views) {
        const mockRes = await captureMock(browser, view, width);
        const appRes = await captureApp(view.signedOut ? anon : signedIn, view, width);
        recordResult(results, view, width, mockRes, appRes);
      }
      await signedIn.close();
      await anon.close();
    }
  } finally {
    await browser.close();
  }
  const summary = await buildOutputs(views, results);
  console.log(JSON.stringify({ baseUrl: BASE_URL, widths: WIDTHS, ...summary }, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
