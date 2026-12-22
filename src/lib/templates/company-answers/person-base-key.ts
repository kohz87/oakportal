// The part a person question shares with its other details: "nominee" for "nominee.name" and for "nominee".
export function personBaseKey(key: string): string {
  return key.replace(/\.name$/, "");
}
