import { MAPPING_TARGETS, type MappingTarget } from "./mapping-targets";

// Human label for a mapping target, shown in the builder and in intake rows.
export function mappingTargetLabel(key: MappingTarget): string {
  return MAPPING_TARGETS.find((target) => target.key === key)?.label ?? key;
}
