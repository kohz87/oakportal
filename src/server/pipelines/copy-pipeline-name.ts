const SUFFIX = " (copy)";
const MAX_NAME = 200;

// "<name> (copy)", with the name cut so the whole fits the 200 character limit.
export function copyPipelineName(name: string): string {
  return name.slice(0, MAX_NAME - SUFFIX.length).trimEnd() + SUFFIX;
}
