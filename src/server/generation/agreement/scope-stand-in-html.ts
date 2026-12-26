import { escapeHtml } from "@/lib/templates/escape-html";

// What stands for the scope of work of a service in a letter that does not print it, when it cannot print: should its section be switched on later, a marked blank shows there, and the
// letter cannot be finalised (letter-scope-problem.ts).
export function scopeStandInHtml(service: string): string {
  return '<p><span class="tpl-missing">{{Scope of work for ' + escapeHtml(service) + "}}</span></p>";
}
