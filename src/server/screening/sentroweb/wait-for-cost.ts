import { DIALOG, PATTERNS } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { CostGate, SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

// After SEARCH either a box asks to confirm the cost, or the page searches at once, for a name that was searched before. That is believed only when Sentroweb said exactly so: nothing is deducted and no name is new.
export async function waitForCost({ page, traffic, timeouts }: SentrowebTab, signal?: AbortSignal): Promise<CostGate> {
  const box = await waitFor(
    async () => {
      const shown = await page.evaluate((dialog) => {
        const root = document.querySelector(dialog.root);
        const text = (selector: string) => (root?.querySelector(selector)?.textContent ?? "").replace(/\s+/g, " ").trim();
        return { header: text(dialog.header), content: text(dialog.content) };
      }, DIALOG);
      if (shown.content) return shown;
      return traffic.cost?.status === 200 && traffic.cost.deducts === false && traffic.cost.newNames === 0 ? ("free" as const) : null;
    },
    { ms: timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" },
  );
  if (box === "free") return { kind: "free" };
  if (!box.header.includes(DIALOG.costHeader)) throw new SentrowebError("LAYOUT_CHANGED");
  // A box that can't be read does not say 1 credit, so it will be cancelled.
  return { kind: "box", credits: Number(PATTERNS.cost.exec(box.content)?.[1] ?? NaN) };
}
