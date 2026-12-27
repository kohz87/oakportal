import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Page from "./page";

const world = vi.hoisted(() => ({ mayStart: false, choices: null as { value: string; label: string }[] | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u", workspaceId: "w" }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/agreements/may-start-agreement", () => ({ mayStartAgreement: async () => world.mayStart }));
vi.mock("../../../_shared/read-company-scope", () => ({ readCompanyScope: async () => null }));
vi.mock("../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => world.choices }));
vi.mock("@/server/agreements/list-agreement-form-options", () => ({ listAgreementFormOptions: async () => ({}) }));
vi.mock("@/app/(staff)/companies/[id]/_components/NewAgreementForm", () => ({ NewAgreementForm: () => "FORM" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

it.each([[false, "You cannot start agreements"], [true, "You cannot see companies"]])("a refusal still shows the way back to the documents that wait (may start: %s)", async (mayStart, title) => {
  world.mayStart = mayStart;
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ back: "/documents/generate?draft=zzdraft1" }) }));
  expect(html).toContain(title);
  expect(html).toContain("/documents/generate?draft=zzdraft1");
});

// Regression: the client's name was cut after forty letters, and "Change client" was the black main button beside the one that starts the agreement.
it("names the chosen client whole, and Change client is not the main button", async () => {
  world.mayStart = true;
  const label = "ZZ UX TEST Kopi Lane Corporate Secretarial and Accounting Services Holdings Pte. Ltd.";
  world.choices = [{ value: "c1", label }];
  const button = (html: string, name: string) => html.match(new RegExp('<button[^>]*class="([^"]*)"[^>]*>' + name))![1]!.split(" ");
  const chosen = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ companyId: "c1" }) }));
  expect(chosen).toContain('<span class="sub">For ' + label + "</span>");
  expect(button(chosen, "Change client")).not.toContain("p");
  expect(button(renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })), "Continue")).toContain("p");
});
