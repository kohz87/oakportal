import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { MemberRow } from "../_lib/to-member-rows";
import { MemberIdentity } from "./MemberIdentity";

const row = { name: "Arjun Nair", email: "arjun.nair@oaktree.example" } as MemberRow;

describe("MemberIdentity", () => {
  it("lets the email wrap only after the @ and keeps the whole address as its hover title", () => {
    const html = renderToStaticMarkup(<MemberIdentity row={row} />);
    expect(html).toContain("arjun.nair@<wbr/>oaktree.example");
    expect(html).toContain('title="arjun.nair@oaktree.example"');
  });
});
