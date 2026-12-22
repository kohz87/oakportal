// Where one template placeholder takes its value from. The step stores the text form ("answer:<key>", "const:<text>" or "today"), see
// parse-placeholder-source.ts. Only types and constants here, so the step editor (a client component) can import them.
export type PlaceholderSource = { kind: "answer"; key: string } | { kind: "const"; text: string } | { kind: "today" };

export const ANSWER_SOURCE_PREFIX = "answer:";
export const CONST_SOURCE_PREFIX = "const:";
export const TODAY_SOURCE = "today";
export const MAX_CONST_SOURCE_LENGTH = 300;
