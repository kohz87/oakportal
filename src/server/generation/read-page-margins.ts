export interface PageMargins {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export const DEFAULT_PAGE_MARGINS: PageMargins = { top: 25, left: 20, right: 20, bottom: 25 };

// Margins in millimetres from the letterhead JSON. Missing or invalid sides fall back to the defaults.
export function readPageMargins(value: unknown): PageMargins {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const side = (key: keyof PageMargins): number => {
    const raw = source[key];
    return typeof raw === "number" && raw >= 0 && raw <= 100 ? raw : DEFAULT_PAGE_MARGINS[key];
  };
  return { top: side("top"), left: side("left"), right: side("right"), bottom: side("bottom") };
}

