// Template syntax. Field tokens are {{company.name}}; partial references are {{> partial_key}};
// repeat blocks are {{#each officers as officer}} ... {{/each}}. Global regexes: use matchAll, never test().
export const FIELD_TOKEN = /\{\{\s*([A-Za-z][\w.]*)\s*\}\}/g;
// The names of sections brought over from Oakcloud may have capitals ({{> ZZ_Terms}}); those made here have none (partial-reference-name.ts).
export const PARTIAL_TOKEN = /\{\{\s*>\s*([A-Za-z][A-Za-z0-9_-]*)\s*\}\}/g;
export const PARTIAL_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

// Whole-paragraph forms, used when a block is a partial reference or a repeat block.
export const PARTIAL_LINE = /^\{\{\s*>\s*([A-Za-z][A-Za-z0-9_-]*)\s*\}\}$/;
export const EACH_OPEN_LINE = /^\{\{#each\s+([A-Za-z][\w.]*)\s+as\s+([a-z][a-z0-9_]*)\s*\}\}$/;
export const EACH_CLOSE_LINE = /^\{\{\/each\}\}$/;

// Anything meant as a partial reference, wherever it stands and whatever it names: also with a ~, with its ">" written out (&gt;), with a field in it, or typed as an answer, where a mark between its braces keeps it from being read
// (literal-text.ts). It must never print (name-stray-links.ts, find-missing-notices.ts).
export const LINK_CODE = /\{\u{2060}?\{~?[^\S\n]*(?:>|&gt;)((?:[^{}\n]|\{\u{2060}?\{[^{}\n]*\}\})*?)~?\}\}/gu;
