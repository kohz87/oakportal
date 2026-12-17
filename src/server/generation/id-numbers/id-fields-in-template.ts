export type IdFieldInput = {
  // Oakcloud Word templates carry their fields as control tags; null for an app-made template.
  controlTags: readonly string[] | null;
  // The app-made template's content and the partials it includes, as text.
  content: string;
  partials: readonly string[];
};

// The ID-number fields a template prints, sorted and unique. A Word template names them by control tag ("director.identificationNumber");
// an app-made template prints the officer's number ("officer.idNumber") wherever a token ends ".idNumber}}", whatever the alias.
export function idFieldsInTemplate(input: IdFieldInput): string[] {
  const fields = new Set<string>();
  if (input.controlTags !== null) {
    for (const tag of input.controlTags) {
      if (tag.endsWith(".identificationNumber")) fields.add(tag);
    }
  } else if (/\.idNumber\s*\}\}/.test([input.content, ...input.partials].join("\n"))) {
    fields.add("officer.idNumber");
  }
  return [...fields].sort();
}
