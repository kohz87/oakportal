import { enumOptions } from "./enum-options";

export type FieldDefinition = { key: string; type: string; options: string[] };

// The parameter fields a form needs, from the rule's definitions.
export function toFieldDefinitions(definitions: readonly { key: string; type: string; validation: unknown }[]): FieldDefinition[] {
  return definitions.map((definition) => ({
    key: definition.key,
    type: definition.type,
    options: enumOptions(definition.validation),
  }));
}
