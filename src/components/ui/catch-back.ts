import { BEFORE_BACK } from "./before-back";
import { readHistoryStep } from "./read-history-step";

type Navigation = EventTarget & { currentEntry: { index: number } | null };

// Holds the browser's own Back and Forward (a button, a key, a swipe on a phone: all are one event) on this page: the browser is sent back to it before Next.js hears that it went (tell-back-first.ts), so nothing is drawn anew and
// every letter stays. ask is told how many steps it wanted to go. Moves within the page (#part) go on. An entry of another document does not come here: the browser asks its own question then.
// Where the browser cannot tell how far it went (no Navigation API) the entries are numbered by number-history.ts; one without a number is taken for one step back. Returns how to stop.
export function catchBack(ask: (steps: number) => void): () => void {
  const navigation = (window as unknown as { navigation?: Navigation }).navigation;
  const place = () => ({ at: navigation?.currentEntry?.index ?? readHistoryStep(window.history.state), page: window.location.pathname + (navigation ? window.location.search : "") });
  let home = place();
  let isAway = false;
  // The page may write its own address anew (the draft it is saved in).
  const onMoved = (event: Event) => {
    if (!isAway && (event as Event & { navigationType: string | null }).navigationType !== "traverse") home = place();
  };
  const onPop = (event: Event) => {
    const now = place();
    if (now.page === home.page) {
      if (isAway) event.preventDefault();
      else home = now;
      isAway = false;
      return;
    }
    event.preventDefault();
    isAway = true;
    const steps = now.at === null || home.at === null || now.at === home.at ? -1 : now.at - home.at;
    ask(steps);
    window.history.go(-steps);
  };
  navigation?.addEventListener("currententrychange", onMoved);
  window.addEventListener(BEFORE_BACK, onPop);
  return () => {
    navigation?.removeEventListener("currententrychange", onMoved);
    window.removeEventListener(BEFORE_BACK, onPop);
  };
}
