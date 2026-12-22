import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

// There is no DOM renderer here: BackTrail and BackLink are called as functions, and their effects run by hand.
const hooks = vi.hoisted(() => ({ effects: [] as (() => unknown)[], cleanups: [] as (() => void)[], refs: [] as { current: unknown }[], at: 0, remembered: null as string | null, path: "", query: "" }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useRef: () => (hooks.refs[hooks.at++] ??= { current: null }),
  useState: () => [hooks.remembered, (next: string) => void (hooks.remembered = next)],
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));
vi.mock("next/navigation", () => ({ usePathname: () => hooks.path, useSearchParams: () => new URLSearchParams(hooks.query) }));

import { BackLink } from "@/components/ui/BackLink";
import { cameByBack } from "@/lib/surface/back-trail/came-by-back";
import { forgetVisit } from "@/lib/surface/back-trail/forget-visit";
import { BackTrail } from "./BackTrail";

const listeners = new Map<string, Set<(event: object) => void>>();
const scrolled: number[] = [];
const focused: object[] = [];

function fakeBrowser() {
  const store = new Map<string, string>();
  const window = {
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    location: { pathname: "", search: "" },
    scrollY: 0,
    innerHeight: 800,
    scrollTo: (_x: number, y: number) => void scrolled.push(y),
    addEventListener: (name: string, run: (event: object) => void) => void listeners.set(name, (listeners.get(name) ?? new Set()).add(run)),
    removeEventListener: (name: string, run: (event: object) => void) => void listeners.get(name)?.delete(run),
  };
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", { documentElement: { scrollHeight: 5000 }, getElementById: (id: string) => (id === "main" ? { focus: (options: object) => void focused.push(options) } : null) });
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => (run(), 1));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return window;
}

function arriveAt(window: ReturnType<typeof fakeBrowser>, path: string, query = "") {
  Object.assign(window.location, { pathname: path, search: query ? "?" + query : "" });
  Object.assign(hooks, { path, query, effects: [], remembered: null });
  window.scrollY = 0;
  runTrail();
}

// One run of the shell's recorder, undoing the run before it first, as React does.
function runTrail() {
  hooks.cleanups.splice(0).forEach((cleanup) => cleanup());
  hooks.at = 0;
  BackTrail({ scope: "u1:ws1" });
  hooks.effects.splice(0).forEach((effect) => {
    const cleanup = effect();
    if (typeof cleanup === "function") hooks.cleanups.push(cleanup as () => void);
  });
}

// Draws the Back button after the trail recorded the visit, as the shell orders them.
function backButton() {
  BackLink({ fallback: "/companies" });
  hooks.effects.splice(0).forEach((effect) => effect());
  return BackLink({ fallback: "/companies" }) as ReactElement<{ href: string; className: string }>;
}

// A click as the window sees it first: on the Back button when `href` is its address, else anywhere else.
function click(href: string | null, keys: object = {}) {
  const anchor = href === null ? null : { getAttribute: () => href };
  listeners.get("click")!.forEach((run) => run({ button: 0, ...keys, target: { closest: () => anchor } }));
}

function leaveListFor(window: ReturnType<typeof fakeBrowser>) {
  arriveAt(window, "/companies", "page=3&status=LIVE");
  window.scrollY = 900;
  click(null);
  arriveAt(window, "/companies/c1");
}

afterEach(() => {
  vi.unstubAllGlobals();
  listeners.clear();
  scrolled.length = 0;
  focused.length = 0;
  hooks.refs = [];
  hooks.cleanups = [];
});

describe("Back, from the shell to the button", () => {
  it("returns to the list with its filters and page, and scrolls it back", () => {
    const window = fakeBrowser();
    leaveListFor(window);
    const button = backButton();
    expect(button.props.href).toBe("/companies?page=3&status=LIVE");
    expect(button.props.className).toContain("back-link");
    click(button.props.href);
    arriveAt(window, "/companies", "page=3&status=LIVE");
    expect(scrolled).toEqual([900]);
  });

  // A key press on a link arrives as a click with detail 0.
  it.each([
    ["a key press", 0, [{ preventScroll: true }]],
    ["the mouse", 1, []],
  ])("moves focus to the main area after Back by %s only where the keyboard lost its place", (_label, detail, expected) => {
    const window = fakeBrowser();
    leaveListFor(window);
    const button = backButton();
    click(button.props.href, { detail });
    arriveAt(window, "/companies", "page=3&status=LIVE");
    expect(focused).toEqual(expected);
    expect(scrolled).toEqual([900]);
  });

  it.each([
    ["a sidebar click to the same address", null],
    ["a Ctrl-click that opened another tab", { ctrlKey: true }],
  ])("does not scroll after %s", (_label, keys) => {
    const window = fakeBrowser();
    leaveListFor(window);
    const button = backButton();
    if (keys) click(button.props.href, keys);
    arriveAt(window, "/companies", "page=3&status=LIVE");
    expect(scrolled).toEqual([]);
  });

  it("returns to the list in one press from a record that is gone, scrolled as it was left", () => {
    const window = fakeBrowser();
    leaveListFor(window);
    // Merged: the record's page is forgotten, the kept record opens.
    forgetVisit("u1:ws1", "/companies/c1");
    arriveAt(window, "/companies/c2");
    expect(backButton().props.href).toBe("/companies?page=3&status=LIVE");
    // And by way of a deleted record: Back lands on it, it is forgotten, Back again.
    arriveAt(window, "/companies/c3");
    click("/companies/c2");
    arriveAt(window, "/companies/c2");
    forgetVisit("u1:ws1", "/companies/c2");
    const button = backButton();
    expect(button.props.href).toBe("/companies?page=3&status=LIVE");
    click(button.props.href);
    arriveAt(window, "/companies", "page=3&status=LIVE");
    expect(scrolled).toEqual([900]);
  });

  it("scrolls back after leaving with the Enter key", () => {
    const window = fakeBrowser();
    arriveAt(window, "/companies", "page=3");
    window.scrollY = 700;
    listeners.get("keydown")!.forEach((run) => run({ key: "Enter" }));
    arriveAt(window, "/companies/c1");
    click("/companies?page=3");
    arriveAt(window, "/companies", "page=3");
    expect(scrolled).toEqual([700]);
  });

  it("tells the lists whether Back led here", () => {
    const window = fakeBrowser();
    leaveListFor(window);
    expect(cameByBack("u1:ws1:/companies/c1:page")).toBe(false);
    click("/companies?page=3&status=LIVE");
    arriveAt(window, "/companies", "page=3&status=LIVE");
    // A second run of the same effect (React's development check) keeps the answer.
    runTrail();
    expect(cameByBack("u1:ws1:/companies:page")).toBe(true);
    arriveAt(window, "/companies/c1");
    arriveAt(window, "/companies", "page=3&status=LIVE");
    expect(cameByBack("u1:ws1:/companies:page")).toBe(false);
  });
});
