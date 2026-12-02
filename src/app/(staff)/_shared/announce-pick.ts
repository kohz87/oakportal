// A company was picked in a CompanyPicker: tell the form around it that this field changed (a bubbling input event on the hidden field), so
// the field's old error goes at once. Choosing the empty "no company" row changes nothing worth announcing. Returns whether it announced.
export function announcePick(hidden: Pick<HTMLInputElement, "dispatchEvent"> | null, value: string): boolean {
  if (!hidden || value === "") return false;
  hidden.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}
