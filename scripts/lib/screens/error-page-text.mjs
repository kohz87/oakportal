// Text that Next.js and the app's own error screens show when a page fails. A page showing one of these is a failure even
// when the server answered 200 (an error after the response began streaming still ends in this text).
const ERROR_PATTERNS = [
  /Application error/i,
  /a server-side exception has occurred/i,
  /a client-side exception has occurred/i,
  /Internal Server Error/i,
  /Unhandled Runtime Error/i,
  /This page couldn.t load/i,
  /Something went wrong/i,
  /Error: .*digest/i,
  /\bDigest: \d+/i,
];

// The first error text found in the page text, or null.
export function errorPageText(bodyText) {
  for (const pattern of ERROR_PATTERNS) {
    const match = pattern.exec(bodyText || "");
    if (match) return match[0];
  }
  return null;
}
