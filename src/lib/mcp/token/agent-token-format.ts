// Agent tokens start with this text, so a leaked token is easy to spot in logs and secret scanners.
export const AGENT_TOKEN_PREFIX = "oak_";
// How many leading characters of a token are kept in clear as its visible prefix.
export const AGENT_TOKEN_VISIBLE_CHARS = 8;
export const AGENT_TOKEN_RANDOM_BYTES = 32;
