import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { isBlankValue } from "./is-blank-value";
import { keyWords } from "./key-words";
import { KEYS_SAID_ANOTHER_WAY } from "./keys-said-another-way";

export interface SaidContext {
  op: string | null;
  heading: string;
  // The field rows of the proposal, as they are stored.
  fields: readonly { currentValue?: unknown; incomingValue: unknown }[];
}

// Whether a key of the proposed changes needs no row, because the written list says where else it is told and it really is told there.
export function isSaidAnotherWay(key: string, value: unknown, { op, heading, fields }: SaidContext): boolean {
  const own = op !== null && Object.hasOwn(KEYS_SAID_ANOTHER_WAY, op) ? KEYS_SAID_ANOTHER_WAY[op]! : null;
  const common = KEYS_SAID_ANOTHER_WAY["*"]!;
  const way = own && Object.hasOwn(own, key) ? own[key] : Object.hasOwn(common, key) ? common[key] : undefined;
  switch (way) {
    case "heading":
      if (key === "op" || key === "operation") return value === op && (own !== null || heading === maskIdText(keyWords(String(value))));
      return isBlankValue(value) || (typeof value === "string" && heading.includes(maskIdText(value)));
    case "field": {
      const same = JSON.stringify(value);
      return isBlankValue(value) || fields.some((field) => JSON.stringify(field.incomingValue) === same || JSON.stringify(field.currentValue) === same);
    }
    case "named":
      return fields.length > 0;
    case "blank":
      return isBlankValue(value);
    case "company":
      return isBlankValue(value) || typeof value === "boolean";
    case "rows":
    case "check":
    case "inbox":
      return true;
    default:
      return false;
  }
}
