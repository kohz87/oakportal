// The value of data-field-error on a server message: the key of fieldErrors it shows (several keys, separated by spaces, when one
// message stands for more than one). Undefined when the message was not told its key, so nothing hides it as the person types.
export function fieldErrorKey(name: string | readonly string[] | undefined): string | undefined {
  if (name === undefined) return undefined;
  return typeof name === "string" ? name : name.join(" ");
}
