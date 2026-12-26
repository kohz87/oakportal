import { BEFORE_BACK } from "./before-back";

// Tells the page that the browser went Back or Forward before Next.js hears of it (BEFORE_BACK, which may be cancelled: then Next.js does not hear it at all). Browsers call the listeners of the window in the
// order they were added, so this runs before the app starts (instrumentation-client.ts), and never twice.
export function tellBackFirst(): void {
  window.addEventListener("popstate", (event) => {
    if (!window.dispatchEvent(new Event(BEFORE_BACK, { cancelable: true }))) event.stopImmediatePropagation();
  });
}
