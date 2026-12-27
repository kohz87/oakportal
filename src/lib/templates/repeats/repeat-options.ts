import { SECTION_REPEATS } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_LABELS } from "./repeat-labels";

// "Print it": once, or for each of a list. A new section and the settings of one offer the same.
export const REPEAT_OPTIONS: { value: string; label: string }[] = [{ value: "", label: "Once" }, ...SECTION_REPEATS.map((value) => ({ value, label: "For " + REPEAT_LABELS[value] }))];
