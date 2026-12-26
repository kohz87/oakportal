// Whether the wording Setup has now may be put on a service whose agreed scope of work cannot print. On a draft, always. On an agreement in effect only when nothing of what was agreed
// is kept here (isLost: the copy is a notice, and the Word file it stands for cannot be read), because then no document could ever print that service again. Never on a cancelled one.
export function mayTakeScope(status: string, isLost: boolean): boolean {
  return status === "DRAFT" || (status === "EFFECTIVE" && isLost);
}
