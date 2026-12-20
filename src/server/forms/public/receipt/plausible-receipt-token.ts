const SHAPE = /^(page|mail)\.[A-Za-z0-9_-]{1,64}\.\d{1,12}\.[A-Za-z0-9_-]{43}$/;

// A receipt token that has the right shape, or null. Used before a token from a post is written into a redirect address, so a long or odd
// value is never echoed back; the page still checks the mac before it shows anything.
export function plausibleReceiptToken(value: string | null): string | null {
  return value !== null && SHAPE.test(value) ? value : null;
}
