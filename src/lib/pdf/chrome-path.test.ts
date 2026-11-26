import { afterEach, describe, expect, it } from "vitest";
import { chromePath } from "./chrome-path";

const saved = process.env.OAK_CHROME;

afterEach(() => {
  if (saved === undefined) delete process.env.OAK_CHROME;
  else process.env.OAK_CHROME = saved;
});

describe("chromePath", () => {
  it("uses the default install when OAK_CHROME is not set", () => {
    delete process.env.OAK_CHROME;
    expect(chromePath()).toMatch(/chrome-linux64\/chrome$/);
  });

  it("uses OAK_CHROME when it is set", () => {
    process.env.OAK_CHROME = "/opt/chrome/chrome";
    expect(chromePath()).toBe("/opt/chrome/chrome");
  });
});

