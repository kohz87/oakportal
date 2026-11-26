// The one-time code's limits, plus its functions under one name (each lives in its own file).
export const ACCESS_CODE_TTL_MS = 10 * 60 * 1000;
export const ACCESS_CODE_MAX_ATTEMPTS = 5;
export { generateAccessCode } from "./generate-access-code";
export { hashAccessCode } from "./hash-access-code";
export { accessCodeMatches } from "./access-code-matches";
