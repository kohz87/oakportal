import { COMPANY_SUFFIX_WORDS } from "./company-suffix-words";

// A key two contact names share when a person would call them the same: it ignores case, accents, spaces, punctuation,
// anything in brackets (such as "(ACRA)") and company endings ("Pte. Ltd.", "Pte Ltd", "Private Limited").
// "Kopi Lane Pte. Ltd. (ACRA)" and "KOPI-LANE PTE LTD" both give "kopilane". An empty key means nothing to compare.
export function nameMatchKey(name: string | null | undefined): string {
  if (!name) return "";
  const words = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[(\[][^)\]]*[)\]]/g, " ")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 0);
  let end = words.length;
  while (end > 1 && COMPANY_SUFFIX_WORDS.has(words[end - 1] as string)) end -= 1;
  return words.slice(0, end).join("");
}
