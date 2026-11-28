// The staff form's year-end choice: "changed", "corrected", or undefined when none is picked.
export function readFyeChange(formData: FormData): "changed" | "corrected" | undefined {
  const value = formData.get("fyeChange");
  return value === "changed" || value === "corrected" ? value : undefined;
}
