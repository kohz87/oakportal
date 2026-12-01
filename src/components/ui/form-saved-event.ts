// Sent on a form when a save has worked. The dialog or page that remembers "something was typed" forgets it then, and only then
// (a form that was reset by a failed save keeps what the person typed, so the memory must stay).
export const FORM_SAVED_EVENT = "oak-form-saved";
