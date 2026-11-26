// The option whose value matches the raw text, or the fallback when none does.
export function pickOption<T extends string>(options: readonly { value: T; label: string }[], raw: unknown, fallback: T): T {
  return options.find((option) => option.value === raw)?.value ?? fallback;
}
