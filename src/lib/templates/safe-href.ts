import { escapeHtml } from "./escape-html";

// Returns the escaped link target when it is http, https or mailto; otherwise null.
export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (!/^(https?:\/\/|mailto:)[^\s"'<>]+$/i.test(href)) return null;
  return escapeHtml(href);
}
