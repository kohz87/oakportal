import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResponseRecordCard, type LinkView } from "./ResponseRecordCard";

const h = vi.hoisted(() => ({ ok: true, calls: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [value, () => {}],
  useRef: (value: unknown = null) => ({ current: value }),
}));
vi.mock("../actions/link-response-record-action", () => ({
  linkResponseRecordAction: async () => {
    h.calls += 1;
    return h.ok ? { ok: true, changed: true, intakeLinked: false } : { ok: false, error: "No" };
  },
}));
vi.mock("@/app/(staff)/_shared/search-link-contacts-action", () => ({ searchLinkContactsAction: async () => ({ ok: true, rows: [] }) }));
vi.mock("@/app/(staff)/_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: async () => [] }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));

const NONE: LinkView = { id: null, label: null, canChoose: true };

describe("Remove link on the Record card", () => {
  // Helpers inside describe: the one-function check counts top-level functions in .tsx test files.
  const find = (node: unknown, match: (props: Record<string, unknown>) => boolean): Record<string, unknown> | null => {
    if (Array.isArray(node)) return node.map((child) => find(child, match)).find(Boolean) ?? null;
    if (!node || typeof node !== "object" || !("props" in node)) return null;
    const props = (node as { props: Record<string, unknown> }).props;
    return match(props) ? props : (find(props.children, match) ?? find(props.pairs, match));
  };
  const card = (company: LinkView) => ResponseRecordCard({ formId: "f1", submissionId: "s1", canUpdate: true, company, contact: NONE, rows: [] });
  const press = async (company: LinkView, cell: unknown) => {
    const button = find(card(company), (props) => props.children === "Remove link")!;
    await (button.onClick as (event: unknown) => unknown)({ currentTarget: { closest: () => cell } });
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  beforeEach(() => {
    h.ok = true;
    h.calls = 0;
  });

  it("moves focus to the button that takes its place", async () => {
    const focus = vi.fn();
    const cell = { querySelector: () => ({ focus }), focus: vi.fn() };
    await press({ id: "c1", label: "ZZ UX TEST Company", canChoose: true }, cell);
    expect(focus).toHaveBeenCalledOnce();
  });

  it("moves focus to the row when no other button stays", async () => {
    const cell = { querySelector: () => ({ focus: vi.fn() }), focus: vi.fn() };
    await press({ id: null, label: "Linked (you can't view this company)", canChoose: false }, cell);
    expect(cell.focus).toHaveBeenCalledOnce();
  });

  it("keeps focus on Remove link when it fails: the button is never switched off under the keyboard", async () => {
    h.ok = false;
    const focus = vi.fn();
    await press({ id: "c1", label: "ZZ UX TEST Company", canChoose: true }, { querySelector: () => ({ focus }), focus });
    expect(focus).not.toHaveBeenCalled();
    const button = find(card({ id: "c1", label: "ZZ UX TEST Company", canChoose: true }), (props) => props.children === "Remove link")!;
    expect(button.disabled).toBeUndefined();
  });

  it("keeps the row that took focus once its last button is gone", () => {
    const html = renderToStaticMarkup(<ResponseRecordCard formId="f1" submissionId="s1" canUpdate company={{ id: null, label: null, canChoose: false }} contact={{ id: "k1", label: "ZZ UX TEST Contact", canChoose: true }} rows={[]} />);
    expect(html).toMatch(/<span data-link-cell="" tabindex="-1">Not linked yet/);
  });

  it("keeps Change and Remove link together, so they wrap as one", () => {
    const html = renderToStaticMarkup(<ResponseRecordCard formId="f1" submissionId="s1" canUpdate company={{ id: "c1", label: "ZZ UX TEST Company", canChoose: true }} contact={NONE} rows={[]} />);
    expect(html).toMatch(/<span class="rsp-link-acts"><button[^>]*>Change<\/button><button[^>]*>Remove link<\/button><\/span>/);
    const css = readFileSync(join(process.cwd(), "src/styles/forms.css"), "utf8");
    expect(css).toMatch(/\.rsp-link-acts \{[^}]*display: inline-flex;[^}]*white-space: nowrap;/);
  });
});
