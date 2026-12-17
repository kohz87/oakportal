import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ESIGN_COLORS } from "./brand-colors";

// Each colour is the light value of the same-named token in src/styles/tokens.css (white is the --onOak token).
const TOKEN_OF: Record<keyof typeof ESIGN_COLORS, string> = {
  ink: "ink",
  muted: "muted",
  faint: "faint",
  hair: "hair",
  soft: "soft",
  white: "onOak",
  green: "green",
  greenBg: "greenBg",
  amber: "amber",
  amberBg: "amberBg",
  red: "red",
  redBg: "redBg",
};

describe("e-signing colours", () => {
  const tokens = readFileSync(new URL("../../styles/tokens.css", import.meta.url), "utf8");

  it("matches the light value of each app token", () => {
    for (const [key, token] of Object.entries(TOKEN_OF)) {
      const value = ESIGN_COLORS[key as keyof typeof ESIGN_COLORS];
      expect(tokens, `--${token} for ${key}`).toContain(`--${token}:light-dark(${value},`);
    }
  });
});
