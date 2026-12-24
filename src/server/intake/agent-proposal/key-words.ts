// A key or a code name as words: "stageIds" is "Stage ids", "variant.detachRule" is "Variant detach rule".
export function keyWords(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._\-\s]+/g, " ")
    .trim()
    .toLowerCase();
  return words === "" ? "Unnamed" : words.charAt(0).toUpperCase() + words.slice(1);
}
