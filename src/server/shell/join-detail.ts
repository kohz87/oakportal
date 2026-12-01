// A second line made of the parts that exist, joined with a dot ("Kopi Lane Holdings · Draft"); undefined when there are none.
export function joinDetail(...parts: (string | null | undefined)[]): string | undefined {
  const text = parts.filter((part) => part).join(" · ");
  return text === "" ? undefined : text;
}
