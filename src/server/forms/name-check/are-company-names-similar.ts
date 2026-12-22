import { canonicalizeCompanyName } from "./canonicalize-company-name";
import { sameSimilarityFamily } from "./same-similarity-family";

// Similar means: the same number of words, in the same order, and exactly one word swapped for a word of its family. Anything
// else (a second difference, a different order, an extra word) is not similar. Conservative on purpose.
export function areCompanyNamesSimilar(left: string, right: string): boolean {
  const leftTokens = canonicalizeCompanyName(left).structuralTokens;
  const rightTokens = canonicalizeCompanyName(right).structuralTokens;
  if (leftTokens.length === 0 || leftTokens.length !== rightTokens.length) return false;
  let differences = 0;
  for (let index = 0; index < leftTokens.length; index += 1) {
    const leftToken = leftTokens[index];
    const rightToken = rightTokens[index];
    if (leftToken === rightToken) continue;
    if (!sameSimilarityFamily(leftToken ?? "", rightToken ?? "")) return false;
    differences += 1;
    if (differences > 1) return false;
  }
  return differences === 1;
}
