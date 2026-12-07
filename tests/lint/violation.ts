// One broken rule in one place: the line it is on, and a message that states the rule and how to fix it.
export interface Violation {
  line: number;
  message: string;
}

// A lint rule reads one file (its repo-relative path with forward slashes, and its text) and lists what it breaks.
export type LintRule = (path: string, text: string) => Violation[];
