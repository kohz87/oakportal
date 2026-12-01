// A value printed in the case a field asks for: "TAN WEI JIE" as title case is "Tan Wei Jie".
export function applyFieldCase(value: string, textCase: "upper" | "title" | null): string {
  if (textCase === "upper") return value.toLocaleUpperCase("en-SG");
  if (textCase !== "title") return value;
  return value
    .toLocaleLowerCase("en-SG")
    .replace(/(^|[\s(/"-])(\p{L})/gu, (_match, before: string, letter: string) => before + letter.toLocaleUpperCase("en-SG"));
}
