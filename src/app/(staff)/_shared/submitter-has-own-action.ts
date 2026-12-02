// True when the button that sent the form carries its own action (formAction on the button, such as Remove logo). The shared form
// handler must leave that submit alone, so the button's action runs on its own instead of the whole form being saved.
export function submitterHasOwnAction(submitter: { hasAttribute: (name: string) => boolean } | null): boolean {
  return submitter !== null && submitter.hasAttribute("formaction");
}
