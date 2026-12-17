import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SelfSignerButton } from "./SelfSignerButton";

const me = { name: "ZZ UX TEST Mei Ling", email: "zz.ux.mei@example.test" };
const render = (who: typeof me | null, emails: string[]) =>
  renderToStaticMarkup(<SelfSignerButton me={who} signers={emails.map((email) => ({ email }))} onAdd={() => undefined} />);

describe("add myself as a signer", () => {
  it("offers the button while no signer has the person's email", () => {
    expect(render(me, ["zz.ux.wei@example.test"])).toContain("I&#x27;m signing this document");
  });

  it("goes once a signer has the email, in any case and with spaces", () => {
    expect(render(me, [" ZZ.UX.Mei@Example.test "])).toBe("");
  });

  it("is not shown without an account", () => {
    expect(render(null, [])).toBe("");
  });
});
