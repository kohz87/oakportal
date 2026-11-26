// A ticked checkbox sends "on"; an unticked one sends nothing.
export function formFlag(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}
