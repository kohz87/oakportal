// The name a person's value is kept under in liveState.people, from its field in the text: "name" for {{director.name}}. An answer about each
// person keeps its whole key ("item.shares"), so a question called "name" is never taken for the person's name.
export function personFieldName(key: string): string {
  return key.startsWith("item.") ? key : key.slice(key.indexOf(".") + 1);
}
