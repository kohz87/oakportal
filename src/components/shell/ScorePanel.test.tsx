import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ScorePanel } from "./ScorePanel";

// The connected window reads questions through server actions; only the header and the not-connected block are under test here.
vi.mock("./ask-score/AskScoreConnected", () => ({ AskScoreConnected: () => null }));
vi.mock("./ask-score/AskScoreClearConfirm", () => ({ AskScoreClearConfirm: () => null }));

const render = (props: { connected: boolean; canSetUp: boolean; canConnect?: boolean }) =>
  renderToStaticMarkup(<ScorePanel label="Home" path="/" scoreBaseUrl={null} onMinimise={() => undefined} onClose={() => undefined} {...props} />);

describe("ScorePanel", () => {
  it("offers Connect Score only to a person who can connect it (not just read the setup page)", () => {
    const admin = render({ connected: false, canSetUp: true, canConnect: true });
    expect(admin).toContain(">Connect Score<");
    expect(admin).toContain('href="/setup/mcp"');
    const reader = render({ connected: false, canSetUp: true, canConnect: false });
    expect(reader).not.toContain(">Connect Score<");
    expect(reader).toContain("Settings");
    const staff = render({ connected: false, canSetUp: false });
    expect(staff).not.toContain(">Connect Score<");
    expect(staff).toContain("Score is not connected");
    expect(staff).not.toContain("/setup/mcp");
  });
  it("shows what the window is looking at on its own line under the header, not squeezed between the buttons", () => {
    const html = render({ connected: false, canSetUp: false });
    expect(html).toMatch(/<\/div><p class="sp-ctx" title="Looking at: Home">Looking at: Home<\/p>/);
  });
  it("hides Settings from staff even where Score is connected", () => {
    expect(render({ connected: true, canSetUp: true })).toContain("Settings");
    expect(render({ connected: true, canSetUp: false })).not.toContain("Settings");
  });
});
