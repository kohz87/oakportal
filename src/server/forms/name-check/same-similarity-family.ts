import { SIMILARITY_FAMILIES } from "./name-check-rules";

// Two different words that belong to one curated family (CONSULTING and CONSULTANT, for example).
export function sameSimilarityFamily(left: string, right: string): boolean {
  if (left === right) return false;
  return SIMILARITY_FAMILIES.some((family) => family.has(left) && family.has(right));
}
