import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NeedAFixCard } from "./NeedAFixCard";

vi.mock("./HomeJobScoreTag", () => ({ HomeJobScoreTag: () => null }));

const section = { count: 0, items: [] } as never;

describe("NeedAFixCard", () => {
  it("is a labelled region named by its title, so a check can find it with or without a Start here item", () => {
    const alone = renderToStaticMarkup(<NeedAFixCard section={section} connected={false} hasTop={false} />);
    expect(alone).toContain('aria-label="Need a fix"');
    const second = renderToStaticMarkup(<NeedAFixCard section={section} connected={false} hasTop />);
    expect(second).toContain('aria-label="More that need a fix"');
  });
});
