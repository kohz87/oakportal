// The entity types the mirror stores: local and foreign companies (the ones that can block a proposed company name).
const ALLOWED_ENTITY_TYPES = new Set<string>(["local company", "foreign company"]);

export function isAllowedEntityType(type: string): boolean {
  return ALLOWED_ENTITY_TYPES.has(type.trim().toLowerCase());
}
