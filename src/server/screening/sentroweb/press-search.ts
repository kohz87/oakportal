import { runStep } from "./run-step";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { waitForCost } from "./wait-for-cost";
import { wasMaybeSent } from "./was-maybe-sent";
import { pressInDialog } from "./press-in-dialog";

const CREDITS = 1;

// Presses SEARCH and confirms the cost, but only when it is exactly 1 credit. Gives what the search costs. From the press on, a failure says whether the search may have been sent: then nothing may send it again.
export async function pressSearch(tab: SentrowebTab, signal?: AbortSignal): Promise<number> {
  let gate;
  try {
    await runStep(tab, "press-search", () => tab.page.click(FORM.submit));
    gate = await runStep(tab, "cost", () => waitForCost(tab, signal));
  } catch (error) {
    throw new SentrowebError((error as SentrowebError).code, { searchSubmitted: await wasMaybeSent(tab) });
  }
  if (gate.kind === "free") return 0;
  if (gate.credits !== CREDITS) {
    await pressInDialog(tab, "cancel").catch(() => undefined);
    throw new SentrowebError("UNEXPECTED_CREDIT_COST");
  }
  try {
    await pressInDialog(tab, "confirm");
  } catch {
    throw new SentrowebError("LAYOUT_CHANGED", { searchSubmitted: true });
  }
  return CREDITS;
}
