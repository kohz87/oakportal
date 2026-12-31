import { SENTROWEB_COUNTRIES } from "@/lib/screening/countries/sentroweb-countries";
import type { FakeOptions } from "./fake-sentroweb-types";
import { fixtureText } from "./fixture-text";

// The page after sign-in, with the search form and the script that behaves as the options say.
export function searchPage(options: FakeOptions): string {
  if (options.unexpectedLanding) return "<!doctype html><html><body><h1>Welcome to the new Sentroweb</h1><p>Our new dashboard is here.</p></body></html>";
  const countries = SENTROWEB_COUNTRIES.map(([name, code]) => `<div role="option" class="item"><i class="${code ?? ""} flag"></i><span class="text">${name}</span></div>`).join("");
  return fixtureText("search-page.html").replace("<!--COUNTRIES-->", () => countries).replace("/*OPTIONS*/ {}", () => JSON.stringify(options));
}
