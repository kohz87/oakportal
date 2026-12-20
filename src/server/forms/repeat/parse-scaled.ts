const SCALE = 1_000_000n;
const DECIMAL_SHAPE = /^-?\d+(\.\d{1,6})?$/;

export function parseScaled(raw: unknown): bigint | null {
  let text: string;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    text = raw.toString();
  } else if (typeof raw === "string") {
    text = raw.trim().replace(/[,\s]/g, "");
  } else {
    return null;
  }

  if (!DECIMAL_SHAPE.test(text)) return null;
  const negative = text.startsWith("-");
  const unsigned = negative ? text.slice(1) : text;
  const [wholePart, fracPart = ""] = unsigned.split(".");
  const scaled = BigInt(wholePart!) * SCALE + BigInt(fracPart.padEnd(6, "0"));
  return negative ? -scaled : scaled;
}
