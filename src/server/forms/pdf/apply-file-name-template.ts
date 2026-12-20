// Fills a file name template: each [key] (letters, digits and underscores, any case) becomes its value, looked up in lower case; an unknown key
// becomes an empty string. Nothing else in the template changes; sanitising the result is the caller's job.
export function applyFileNameTemplate(template: string, variables: Record<string, string>): string {
  return template.replace(/\[([a-zA-Z0-9_]+)\]/g, (_match, key: string) => variables[key.toLowerCase()] ?? "");
}
