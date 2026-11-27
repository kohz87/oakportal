import { VIEWPORT_HEIGHT } from "./constants.mjs";
import { prepareApp } from "./prepare-app.mjs";

// Signs in once and returns the session (cookies and localStorage). Every app view starts from this state and nothing else.
export async function signInState(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: VIEWPORT_HEIGHT } });
  try {
    await prepareApp(await context.newPage());
    return await context.storageState();
  } finally {
    await context.close();
  }
}
