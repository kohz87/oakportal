// What a control tag needs that Oakportal cannot fill yet, in plain words, or null when it can be filled.
export function unsupportedLabel(tag: string): string | null {
  if (tag.startsWith("oakdoc.partial:")) return "reusable partials";
  if (/^@?agreement\.(serviceSections|feeTable|entityAppendix|service\.item:)/.test(tag) || tag === "repeat.agreementEntities" || tag.startsWith("agreementEntity.")) {
    return "agreement services and fees";
  }
  if (tag.startsWith("item.")) return "per-person answers";
  return null;
}
