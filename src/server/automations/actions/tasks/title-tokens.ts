// The names a task title template may use, in {{double braces}}. "answer.<key>" takes a question's answer. Constants only.
export const TITLE_TOKEN_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;
export const FIXED_TITLE_TOKENS = ["form.title", "company.name", "pipeline.name"] as const;
export const ANSWER_TITLE_TOKEN = /^answer\.[A-Za-z0-9_.-]{1,100}$/;
export const MAX_TITLE_TEMPLATE_LENGTH = 300;
