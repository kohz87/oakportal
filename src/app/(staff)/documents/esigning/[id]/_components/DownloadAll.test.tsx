import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../../tests/helpers/find-element";
import { DownloadAll } from "./DownloadAll";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});

describe("Download all", () => {
  const render = () => {
    hooks.next = 0;
    return DownloadAll({ href: "/documents/esigning/e1/download-all", failure: "No zip." });
  };

  it("says why there was no zip, until it is tried again", () => {
    expect(renderToStaticMarkup(render())).toContain("No zip.");
    findElement<{ onClick: () => void }>(render(), "a")!.props.onClick();
    expect(renderToStaticMarkup(render())).not.toContain("No zip.");
  });
});
