// True when a page drag should be taken as files to upload: it carries files, and no other part of the page handled it.
export function shouldTakeDrop(input: { types: readonly string[]; defaultPrevented: boolean }): boolean {
  return input.types.includes("Files") && !input.defaultPrevented;
}
