import type { SelectOption } from "@/components/ui";

// The stages a branch can point at: every stage after the given position.
export function laterStageOptions(
  stages: readonly { id: string; name: string; position: number }[],
  position: number,
): SelectOption[] {
  return stages
    .filter((stage) => stage.position > position)
    .map((stage) => ({ value: stage.id, label: stage.position + ". " + stage.name }));
}
