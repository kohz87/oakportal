import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { copyText } from "@/lib/browser/copy-text";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { CertificateFingerprints } from "./CertificateFingerprints";
import { CopyHashButton } from "./CopyHashButton";

const hooks = vi.hoisted(() => ({ state: undefined as string | undefined, setState: vi.fn(), effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [hooks.state ?? initial, hooks.setState],
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));
vi.mock("@/lib/browser/copy-text", () => ({ copyText: vi.fn() }));

const HASH = "a".repeat(64);
const authCss = readFileSync(join(__dirname, "../../../../../styles/auth.css"), "utf8");

describe("CertificateFingerprints", () => {
  const documents = [
    { fileName: "ZZ UX TEST share transfer.pdf", restricted: false, signedSha256: HASH },
    { fileName: "ZZ UX TEST side letter.pdf", restricted: false, signedSha256: "b".repeat(64) },
  ];

  it("gives each file its name, its full 64-character fingerprint on one line, and a copy button", () => {
    const html = renderToStaticMarkup(<CertificateFingerprints documents={documents} />);
    expect(html).toContain("ZZ UX TEST share transfer.pdf");
    expect(html).toContain('<code class="mono cert-hash">' + HASH + "</code>");
    expect(html).toContain('aria-label="Copy fingerprint of ZZ UX TEST side letter.pdf"');
  });

  it("says not issued, with no button, for a file without a fingerprint", () => {
    const html = renderToStaticMarkup(<CertificateFingerprints documents={[{ fileName: "ZZ UX TEST draft.pdf", restricted: false, signedSha256: null }]} />);
    expect(html).toContain("Not issued");
    expect(html).not.toContain("Copy fingerprint");
  });

  it("lays the card out so the hash wraps only when it must and the row can wrap", () => {
    const rule = (selector: string) => {
      const match = authCss.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}"));
      return (match?.[1] ?? "").replace(/\s+/g, "");
    };
    const hash = rule(".cert-hash");
    expect(hash).toContain("overflow-wrap:anywhere");
    expect(hash).not.toContain("white-space:nowrap");
    expect(hash).not.toContain("word-break:break-all");
    expect(rule(".cert-hash-row")).toContain("flex-wrap:wrap");
  });
});

describe("CopyHashButton", () => {
  // The copy button's handler is read from the element tree, as the other component tests do, since there is no DOM here.
  function copyHandler(value: string, name: string) {
    const button = findElement<{ onClick(): Promise<void> }>(CopyHashButton({ value, name }), Button);
    return button!.props.onClick;
  }

  it("copies exactly the fingerprint and reports copied", async () => {
    vi.mocked(copyText).mockResolvedValueOnce(true);
    await copyHandler(HASH, "ZZ UX TEST side letter.pdf")();
    expect(copyText).toHaveBeenLastCalledWith(HASH);
    expect(hooks.setState).toHaveBeenLastCalledWith("copied");
  });

  it("reports failed when the copy does not work", async () => {
    vi.mocked(copyText).mockResolvedValueOnce(false);
    await copyHandler(HASH, "ZZ UX TEST side letter.pdf")();
    expect(hooks.setState).toHaveBeenLastCalledWith("failed");
  });

  it("goes back from Copied to Copy after a moment, and says it once to the eye", () => {
    vi.useFakeTimers();
    hooks.state = "copied";
    hooks.effects.length = 0;
    hooks.setState.mockClear();
    CopyHashButton({ value: HASH, name: "ZZ UX TEST side letter.pdf" });
    hooks.effects.splice(0).forEach((effect) => effect());
    vi.advanceTimersByTime(2000);
    expect(hooks.setState).toHaveBeenLastCalledWith("idle");
    expect(renderToStaticMarkup(<CopyHashButton value={HASH} name="ZZ UX TEST side letter.pdf" />)).toContain('class="sr-only">Fingerprint copied');
    hooks.state = undefined;
    vi.useRealTimers();
  });
});
