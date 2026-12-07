import { CURRENCY_PREFIX } from "./format-constants";
import { groupThousands } from "./group-thousands";

// A decimal amount kept as text ("1", "1.0000", "0.0125") as money: "S$1.00", "S$0.0125". At least two decimals, at most four,
// so a par value below a cent is not rounded away. Text that is not a plain number is returned as it is.
export function formatMoneyDecimal(value: string, currency = "SGD"): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return value;
  const decimals = (match[3] ?? "").replace(/0+$/, "").padEnd(2, "0").slice(0, 4);
  const prefix = CURRENCY_PREFIX[currency] ?? currency + " ";
  return (match[1] ?? "") + prefix + groupThousands((match[2] ?? "").replace(/^0+(?=\d)/, "")) + "." + decimals;
}
