// The pre-Clipboard-API route: select the text in an off-screen textarea and run document.execCommand("copy"). It works on plain
// HTTP (an insecure context) as long as a click or key press started it. Returns false when the browser refuses.
export function copyWithTextarea(text: string): boolean {
  if (typeof document === "undefined" || !document.body) return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.setAttribute("aria-hidden", "true");
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
  const previous = document.activeElement as { focus?: () => void } | null;
  document.body.appendChild(area);
  try {
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(area);
    if (typeof previous?.focus === "function") previous.focus();
  }
}
