import { renderToStaticMarkup } from "react-dom/server";
import { isValidElement, type KeyboardEvent, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SourceSeg } from "./SourceSeg";

const sharePointTab = (html: string) => /<button[^>]*>SharePoint<\/button>/.exec(html)![0];

describe("SourceSeg", () => {
  it("disables the SharePoint tab, with the reason, while SharePoint is switched off", () => {
    const tab = sharePointTab(renderToStaticMarkup(<SourceSeg value="vault" onChange={() => undefined} sharePointOn={false} />));
    expect(tab).toContain("disabled");
    expect(tab).toContain("SharePoint is switched off");
  });

  it("lets the SharePoint tab be used once it is switched on", () => {
    const tab = sharePointTab(renderToStaticMarkup(<SourceSeg value="vault" onChange={() => undefined} sharePointOn />));
    expect(tab).not.toContain("disabled");
  });
});

type TabProps = { id: string; onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void };

describe("SourceSeg as a tab list", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps only the chosen tab in the Tab order, each controlling the one panel", () => {
    const html = renderToStaticMarkup(<SourceSeg value="generated" onChange={() => undefined} sharePointOn />);
    const tabs = html.match(/<button[^>]*>/g)!;
    expect(tabs.map((tab) => /tabindex="(-?\d)"/.exec(tab)![1])).toEqual(["-1", "0", "-1", "-1"]);
    for (const tab of tabs) expect(tab).toContain('aria-controls="doc-source-panel"');
  });

  it("moves to the next tab with the arrow keys, skipping a switched-off SharePoint, and focuses it", () => {
    const focus = vi.fn();
    const getElementById = vi.fn(() => ({ focus }));
    vi.stubGlobal("document", { getElementById });
    const onChange = vi.fn();
    const list = SourceSeg({ value: "generated", onChange, sharePointOn: false }) as ReactElement<{ children: unknown[] }>;
    const tab = list.props.children.filter(isValidElement)[1] as ReactElement<TabProps>;
    const preventDefault = vi.fn();
    tab.props.onKeyDown({ key: "ArrowRight", preventDefault } as unknown as KeyboardEvent<HTMLButtonElement>);
    expect(onChange).toHaveBeenCalledWith("upload");
    expect(getElementById).toHaveBeenCalledWith("doc-source-tab-upload");
    expect(focus).toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalled();
  });
});
