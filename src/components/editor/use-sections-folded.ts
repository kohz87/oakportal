"use client";

import { useKeptChoice } from "@/components/ui/use-kept-choice";

// Whether the list of sections beside a template is folded away, so that the paper has its room.
export function useSectionsFolded(): [boolean, (next: boolean) => void] {
  return useKeptChoice<boolean>("oakportal.editor.sections-folded", false, (value) => typeof value === "boolean");
}
