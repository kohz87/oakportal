import { SECTION_KINDS } from "./section-kinds";

// The kinds to choose from, by the category that is stored.
export const SECTION_KIND_OPTIONS = Object.values(SECTION_KINDS).map(({ category, label }) => ({ value: category as string, label }));
