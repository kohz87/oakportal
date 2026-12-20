// The six widths a question can take, as a share of the form's column. Narrow questions sit side by side on wide screens.
export const LAYOUT_WIDTHS = [25, 33, 50, 66, 75, 100] as const;

export type LayoutWidth = (typeof LAYOUT_WIDTHS)[number];

// The stored width when it is one of the six, else full width. A number outside the six (40) or a text ("50") is not a width.
export function readLayoutWidth(value: unknown): LayoutWidth {
  return typeof value === "number" && (LAYOUT_WIDTHS as readonly number[]).includes(value) ? (value as LayoutWidth) : 100;
}
