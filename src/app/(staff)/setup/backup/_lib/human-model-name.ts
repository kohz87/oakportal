// "CompanyFormerName" -> "Company former name", for the restore preview.
export function humanModelName(model: string): string {
  const words = model.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(" ");
  const [first = "", ...rest] = words;
  return [first, ...rest.map((word) => word.toLowerCase())].join(" ");
}
