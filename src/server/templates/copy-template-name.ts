const PREFIX = "Copy of ";
const MAX_NAME = 200;

// "Copy of <name>", with the name cut so the whole fits the 200 character limit. The cut never leaves half an emoji, which the
// database would refuse.
export function copyTemplateName(name: string): string {
  const cut = name.slice(0, MAX_NAME - PREFIX.length).replace(/[\uD800-\uDBFF]$/, "");
  return (PREFIX + cut).trimEnd();
}
