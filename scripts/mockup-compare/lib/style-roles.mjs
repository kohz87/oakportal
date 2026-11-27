// Properties read for every role.
export const STYLE_PROPS = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "color",
  "background-color",
  "border",
  "border-radius",
  "padding",
  "gap",
  "box-shadow",
];

// Roles compared between the mockup (mock) and Oakportal (app), with the selector each side uses for it.
export const ROLES = [
  { role: "page title (h1)", mock: "h1", app: "h1" },
  { role: "card", mock: ".card", app: ".card" },
  { role: "pill", mock: ".pill", app: ".pill" },
  { role: "primary button", mock: ".btn.p", app: ".btn.p" },
  { role: "secondary button", mock: ".btn:not(.p):not(.g):not(.d):not(.r)", app: ".btn:not(.p):not(.g):not(.d):not(.r)" },
  { role: "table header", mock: "table.t th", app: "table.t th" },
  { role: "table row", mock: "table.t tbody tr", app: "table.t tbody tr" },
  { role: "input", mock: ".input", app: ".input" },
  { role: "sidebar/dock item", mock: ".dk", app: ".dk" },
  { role: "top bar", mock: "header", app: "header" },
  { role: "drawer", mock: ".drawer", app: ".drawer" },
  { role: "tabs", mock: ".tabs", app: ".tabs" },
];
