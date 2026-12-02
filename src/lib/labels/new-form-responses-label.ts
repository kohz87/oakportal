// What the count of unreviewed form responses stands for, in the same words on the Forms tab badge and on a form's "N new" pill.
export function newFormResponsesLabel(count: number): string {
  return count === 1 ? "new form response waiting for review" : "new form responses waiting for review";
}
