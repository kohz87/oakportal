import { describe, expect, it } from "vitest";
import { isCrossSiteEmbed } from "./is-cross-site-embed";

describe("isCrossSiteEmbed", () => {
  it("accepts an image loaded by one of our own pages", () => {
    expect(isCrossSiteEmbed(new Headers({ "sec-fetch-site": "same-origin", "sec-fetch-dest": "image" }))).toBe(false);
  });

  it("refuses an image another site embeds, and a pixel opened as a page", () => {
    expect(isCrossSiteEmbed(new Headers({ "sec-fetch-site": "cross-site", "sec-fetch-dest": "image" }))).toBe(true);
    expect(isCrossSiteEmbed(new Headers({ "sec-fetch-site": "same-site", "sec-fetch-dest": "image" }))).toBe(true);
    expect(isCrossSiteEmbed(new Headers({ "sec-fetch-site": "none", "sec-fetch-dest": "document" }))).toBe(true);
    expect(isCrossSiteEmbed(new Headers({ "sec-fetch-site": "same-origin", "sec-fetch-dest": "script" }))).toBe(true);
  });

  it("does not treat a client that sends neither header as an embed", () => {
    expect(isCrossSiteEmbed(new Headers())).toBe(false);
  });
});
