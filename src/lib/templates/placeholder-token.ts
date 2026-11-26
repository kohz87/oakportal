// Template syntax. Field tokens are {{company.name}}; partial references are {{> partial_key}};
// repeat blocks are {{#each officers as officer}} ... {{/each}}. Global regexes: use matchAll, never test().
export const FIELD_TOKEN = /\{\{\s*([A-Za-z][\w.]*)\s*\}\}/g;
export const PARTIAL_TOKEN = /\{\{>\s*([a-z][a-z0-9_-]*)\s*\}\}/g;

// Whole-paragraph forms, used when a block is a partial reference or a repeat block.
export const PARTIAL_LINE = /^\{\{>\s*([a-z][a-z0-9_-]*)\s*\}\}$/;
export const EACH_OPEN_LINE = /^\{\{#each\s+([A-Za-z][\w.]*)\s+as\s+([a-z][a-z0-9_]*)\s*\}\}$/;
export const EACH_CLOSE_LINE = /^\{\{\/each\}\}$/;
