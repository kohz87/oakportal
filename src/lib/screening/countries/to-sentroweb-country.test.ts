import { describe, expect, it } from "vitest";
import { COUNTRY_ALIASES } from "./country-aliases";
import { COUNTRY_CODES } from "./country-codes";
import { plainCountryText } from "./plain-country-text";
import { SENTROWEB_COUNTRIES } from "./sentroweb-countries";
import { toSentrowebCountry } from "./to-sentroweb-country";

const NAMES = new Set(SENTROWEB_COUNTRIES.map(([name]) => name));

describe("the list", () => {
  it("has the 250 options of Sentroweb, each once", () => {
    expect(SENTROWEB_COUNTRIES).toHaveLength(250);
    expect(NAMES.size).toBe(250);
    for (const none of ["Unspecified", "Unknown or unspecified"]) expect(NAMES.has(none)).toBe(false);
  });

  it("every other word and every code of three letters stands for one option, and hides no other", () => {
    const byPlainName = new Map([...NAMES].map((name) => [plainCountryText(name), name]));
    for (const [word, name] of Object.entries(COUNTRY_ALIASES)) {
      expect(plainCountryText(word)).toBe(word);
      expect(NAMES.has(name), word).toBe(true);
      expect(byPlainName.get(word) ?? name, word).toBe(name);
      expect(toSentrowebCountry(word), word).toBe(name);
    }
    for (const [code, name] of Object.entries(COUNTRY_CODES)) {
      expect(code).toMatch(/^[A-Z]{3}$/);
      expect(NAMES.has(name), code).toBe(true);
      expect(toSentrowebCountry(code), code).toBe(name);
    }
    for (const name of NAMES) expect(toSentrowebCountry(name)).toBe(name);
  });
});

it.each([
  ["Singaporean", "Singapore"],
  ["singaporean", "Singapore"],
  ["  SINGAPORE  ", "Singapore"],
  ["Singapore", "Singapore"],
  ["SG", "Singapore"],
  ["SGP", "Singapore"],
  ["Malaysian", "Malaysia"],
  ["MY", "Malaysia"],
  ["Indian", "India"],
  ["IN", "India"],
  ["Chinese", "China"],
  ["British", "United Kingdom"],
  ["UK", "United Kingdom"],
  ["American", "United States"],
  ["Cote d'Ivoire", "Cote d'Ivoire"],
  ["Côte d'Ivoire", "Cote d'Ivoire"],
  ["Åland Islands", "Åland Islands"],
  ["Hong Kong", "Hong Kong (HKSAR)"],
  ["hong kong (hksar)", "Hong Kong (HKSAR)"],
  ["Russian", "Russia"],
  ["Republic of Korea", "South Korea"],
  ["Vietnamese", "Vietnam"],
  ["Filipino", "Philippines"],
])("reads %j as %j", (text, country) => expect(toSentrowebCountry(text)).toBe(country));

it.each([
  [null],
  [""],
  ["   "],
  ["Dominican"], // Dominica or the Dominican Republic
  ["Guinean"], // Guinea, Guinea-Bissau or Equatorial Guinea
  ["Congolese"], // two Congos
  ["Korean"], // north or south
  ["in"], // a word, not the code
  ["Atlantis"],
  ["Singapore PR"],
  ["Singaporean / Malaysian"],
  ["SX"], // a code the page has no option for
  ["Unspecified"],
  ["Unknown or unspecified"],
  ["constructor"],
  ["__proto__"],
  ["toString"],
  ["123"],
])("never guesses: %j stays blank", (text) => expect(toSentrowebCountry(text)).toBeNull());
