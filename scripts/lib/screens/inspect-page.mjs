// Runs inside the browser page. Returns the layout facts for the current screen.
export function inspectPage() {
  const skip = ".spanel, .sp-body, .modal";
  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).join(".") : "";
    const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return el.tagName.toLowerCase() + (cls ? "." + cls : "") + ' "' + text + '"';
  };
  const root = document.documentElement;
  const squashed = [];
  for (const el of document.querySelectorAll(".pill, .btn")) {
    if (el.scrollWidth > el.clientWidth + 1) squashed.push(describe(el));
  }
  const scope = document.querySelector("main") || document.body;
  const scrollers = [];
  for (const el of scope.querySelectorAll("*")) {
    const overflowY = getComputedStyle(el).overflowY;
    const scrolls = overflowY === "auto" || overflowY === "scroll";
    if (scrolls && el.scrollHeight > el.clientHeight + 2 && !el.closest(skip)) scrollers.push(describe(el));
  }
  return {
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    h1Count: document.querySelectorAll("h1").length,
    pathname: location.pathname,
    bodyText: ((document.body && document.body.innerText) || "").slice(0, 4000),
    squashed: squashed.slice(0, 20),
    scrollers: scrollers.slice(0, 20),
  };
}
