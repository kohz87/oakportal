// One entry of a repeated section's list, as it is printed: its key, which never changes within a document, and its values by field
// ("director.name"). ID numbers are masked here, except in the copy being printed.
export type RepeatRow = { key: string; values: Readonly<Record<string, string>> };
