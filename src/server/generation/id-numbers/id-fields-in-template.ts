export type IdFieldInput = {
  // Oakcloud Word templates carry their fields as control tags; null for an app-made template.
  controlTags: readonly string[] | null;
  // The app-made template's content and the partials it includes, as text.
  content: string;
  partials: readonly string[];
  // The ID fields the person questions supply ("nominee.idNumber"): each is that one person's number, not the officers'.
  supplied?: readonly string[];
};

// The ID-number fields a template prints, sorted and unique. A Word template names them by control tag ("director.identificationNumber");
// an app-made template prints the officer's number ("officer.idNumber") wherever a token ends ".idNumber}}", whatever the alias, except a
// field a person question supplies, which is named as it is. A supplied name that is also a repeat block's item counts as both.
export function idFieldsInTemplate(input: IdFieldInput): string[] {
  const fields = new Set<string>();
  if (input.controlTags !== null) {
    for (const tag of input.controlTags) {
      if (tag.endsWith(".identificationNumber")) fields.add(tag);
    }
  } else {
    const text = [input.content, ...input.partials].join("\n");
    const aliases = new Set([...text.matchAll(/\{\{#each\s+[\w.]+\s+as\s+(\w+)\s*\}\}/g)].map((match) => match[1]));
    for (const match of text.matchAll(/([\w.]*)\.(idNumber|identificationNumber)\s*\}\}/g)) {
      const field = match[1] + "." + match[2];
      const supplied = input.supplied?.includes(field) ?? false;
      if (supplied) fields.add(field);
      if (match[2] === "idNumber" && (!supplied || aliases.has(match[1]))) fields.add("officer.idNumber");
    }
  }
  return [...fields].sort();
}
