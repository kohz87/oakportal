import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// What a new signature block says somebody signs as, by the list its section is printed for. In any other it says nothing until somebody writes it.
export const SIGNS_AS: Partial<Record<SectionRepeat, string>> = { directors: "Director", shareholders: "Shareholder" };
