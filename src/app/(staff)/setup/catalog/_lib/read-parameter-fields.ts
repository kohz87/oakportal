const PREFIX = "param.";

// The raw values of the parameter fields in an attach form, keyed by parameter key.
export function readParameterFields(formData: FormData): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [name, value] of formData.entries()) {
    if (name.startsWith(PREFIX) && typeof value === "string") {
      fields[name.slice(PREFIX.length)] = value;
    }
  }
  return fields;
}
