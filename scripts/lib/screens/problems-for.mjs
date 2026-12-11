import { errorPageText } from "./error-page-text.mjs";

// Turns the page facts into a list of problems. An error page (Next's or the app's) and a bounce to the login page for a
// signed-in visit both fail the screen; they are not layout details, so they are listed first.
export function problemsFor(info, expectSignedIn = false) {
  const problems = [];
  const errorText = errorPageText(info.bodyText);
  if (errorText) problems.push("error page shown: " + errorText);
  if (expectSignedIn && info.pathname && info.pathname.startsWith("/login")) problems.push("redirected to the login page (not signed in)");
  if (info.scrollWidth > info.clientWidth + 1) {
    problems.push("sideways scroll: scrollWidth " + info.scrollWidth + " > clientWidth " + info.clientWidth);
  }
  if (info.h1Count === 0) problems.push("no h1");
  for (const s of info.squashed) problems.push("squashed: " + s);
  for (const s of info.crushed) problems.push("crushed duplicate row: " + s);
  for (const s of info.scrollers) problems.push("element scrolls on its own: " + s);
  for (const s of info.narrowNotices ?? []) problems.push("narrow notice text: " + s);
  return problems;
}
