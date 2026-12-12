// The one primary button in the signing header. It always says what happens next.
export interface PrimaryAction {
  kind: "start" | "next" | "finish";
  label: string;
}

export function primaryAction(progress: { done: number; total: number }, currentId: string | null): PrimaryAction {
  if (progress.done >= progress.total) return { kind: "finish", label: "Finish signing" };
  if (currentId === null && progress.done === 0) return { kind: "start", label: "Start" };
  return { kind: "next", label: "Next field" };
}
