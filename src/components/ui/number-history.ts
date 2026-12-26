import { HISTORY_STEP } from "./history-step";
import { readHistoryStep } from "./read-history-step";

// Numbers the entries of the browser's history where the browser does not (no Navigation API: older Safari and Firefox), so that Forward can be told from Back (catch-back.ts). Before the app starts, so that
// Next.js writes its entries through this. An entry without a state keeps none: Next.js loads the page again for a state it does not know.
export function numberHistory(): void {
  if ((window as unknown as { navigation?: unknown }).navigation) return;
  const { history } = window;
  const [push, replace] = [history.pushState.bind(history), history.replaceState.bind(history)];
  let last = 0;
  const here = () => (last = readHistoryStep(history.state) ?? last);
  const numbered = (data: unknown, step: number): unknown => (typeof data === "object" && data !== null ? { ...data, [HISTORY_STEP]: step } : data);
  history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
    push(numbered(data, here() + 1), unused, url);
    last += 1;
  };
  history.replaceState = (data: unknown, unused: string, url?: string | URL | null) => replace(numbered(data, here()), unused, url);
}
