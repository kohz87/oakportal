import type { FixtureCase } from "./fake-sentroweb-types";
import { fixtureText } from "./fixture-text";

// The headings of a recorded result page.
export function fixtureTitles(name: FixtureCase): string[] {
  return [...fixtureText("result-" + name + ".html").matchAll(/search-title-div[^>]*><i[^>]*><\/i>([^<]*)</g)].map((found) => found[1]!);
}
