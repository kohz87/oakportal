import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { asRecord } from "../as-record";
import { isBlankValue } from "./is-blank-value";
import { keyLook, type KeyLook } from "./key-look";
import type { ProposalRef } from "./ref-kind";
import { valueText } from "./value-text";

// A row before the names behind its ids are read: "key" is where it stands in the changes ("patch.dueDate").
export interface DescribedLine {
  key: string;
  label: string;
  parts: (string | ProposalRef)[];
}

interface Place {
  op: string | null;
  // Under a key that names an ID number, so every value below is masked whatever its shape.
  underId: boolean;
}

// The rows of one value: a plain value or a list of them is one row, a group is a row for each thing in it, so nothing is left out.
export function valueLines(path: string, look: KeyLook, value: unknown, place: Place): DescribedLine[] {
  const { label, form } = look;
  const line = (parts: DescribedLine["parts"]): DescribedLine[] => [{ key: path, label, parts }];
  if (isBlankValue(value)) return line([typeof form === "object" && /^Owner/.test(label) ? "No owner" : "None"]);
  const group = asRecord(value);
  if (group) {
    const entries = Object.entries(group);
    if (entries.length === 0) return line(["None"]);
    return entries.flatMap(([key, inner]) => {
      const child = keyLook(place.op, key, group);
      const inside = { ...child, label: label + ": " + child.label.charAt(0).toLowerCase() + child.label.slice(1) };
      return valueLines(path + "." + key, inside, inner, { ...place, underId: place.underId || isIdNumberKey(key) });
    });
  }
  const list = Array.isArray(value) ? (value as unknown[]) : [value];
  if (list.some((entry) => entry !== null && typeof entry === "object")) {
    return list.flatMap((entry, index) => valueLines(path + "." + index, { label: label + " " + (index + 1), form }, entry, place));
  }
  return line(
    list.map((entry) => {
      if (typeof form === "object" && typeof entry === "string" && entry !== "") return { kind: form.ref, id: entry };
      if (isBlankValue(entry)) return "None";
      const masked = maskIdJson(entry as string | number | boolean, place.underId);
      return valueText(masked, typeof form === "object" ? "unknown" : form);
    }),
  );
}
