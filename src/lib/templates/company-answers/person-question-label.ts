import { fieldLabel } from "@/lib/labels/field-label";

// What a person question is called: the person, not their name. "newDirector.name" and "new_director_name" ask for "New director".
export function personQuestionLabel(key: string): string {
  const label = fieldLabel(key);
  return label.replace(/ name$/i, "") || label;
}
