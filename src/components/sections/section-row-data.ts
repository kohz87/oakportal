// One section as the list of a template or of a document shows it. number: "1." for a numbered one that prints, else null. about: the quiet line under its name. always: it can't be switched off.
export type SectionRowData = { id: string; name: string; number: string | null; about: string; always: boolean; on: boolean };
