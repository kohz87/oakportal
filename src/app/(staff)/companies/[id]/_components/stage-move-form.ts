// The form the stage action reads. expectedStage is the stage the person saw: the service refuses the move when someone changed it meanwhile,
// so an Undo only takes effect while the company is still in the stage that change set.
export function stageMoveForm(companyId: string, to: string, expected: string): FormData {
  const formData = new FormData();
  formData.set("companyId", companyId);
  formData.set("stage", to);
  formData.set("expectedStage", expected);
  return formData;
}
