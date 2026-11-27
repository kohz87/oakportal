// A dialog with several messages gets one line above its button row: "2 fields need attention". The line is plain DOM
// beside React's nodes (it carries no role="alert", so it is never counted as a message itself).
import { visibleAlerts } from "./visible-alerts";

const SUMMARY_CLASS = "err-sum";

export function syncErrorSummary(panel: HTMLElement): void {
  const count = visibleAlerts(panel).length;
  const existing = panel.querySelector<HTMLElement>("." + SUMMARY_CLASS);
  const footer = Array.from(panel.querySelectorAll<HTMLElement>(".acts:last-child, .acts.dlg-foot, .tools:last-child")).pop();
  if (count < 2 || !footer?.parentElement) {
    existing?.remove();
    return;
  }
  const text = count + " fields need attention";
  if (existing && existing.nextElementSibling === footer) {
    if (existing.textContent !== text) existing.textContent = text;
    return;
  }
  const line = existing ?? document.createElement("p");
  line.className = SUMMARY_CLASS;
  line.setAttribute("role", "status");
  line.textContent = text;
  footer.parentElement.insertBefore(line, footer);
}
