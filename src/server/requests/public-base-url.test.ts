import { afterEach, describe, expect, it } from "vitest";
import { publicBaseUrl } from "./public-base-url";

const saved = { pub: process.env.APP_PUBLIC_URL, app: process.env.APP_URL };
afterEach(() => {
  process.env.APP_PUBLIC_URL = saved.pub;
  process.env.APP_URL = saved.app;
});

describe("publicBaseUrl", () => {
  it("prefers APP_PUBLIC_URL and falls back to APP_URL when it is empty", () => {
    process.env.APP_URL = "http://localhost:3100";
    process.env.APP_PUBLIC_URL = "https://docs.example.test";
    expect(publicBaseUrl()).toBe("https://docs.example.test");
    process.env.APP_PUBLIC_URL = "";
    expect(publicBaseUrl()).toBe("http://localhost:3100");
  });
});
