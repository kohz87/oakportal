import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WhatThisWillDo } from "./WhatThisWillDo";

describe("WhatThisWillDo", () => {
  it("lists each sentence in order under its title", () => {
    const html = renderToStaticMarkup(<WhatThisWillDo sentences={["When a response is submitted.", "Then AI review reads the response.", "It never sends anything to the client."]} />);
    expect(html).toContain("What this will do");
    expect(html.match(/<li/g)).toHaveLength(3);
    expect(html.indexOf("When a response")).toBeLessThan(html.indexOf("Then AI review"));
    expect(html.indexOf("Then AI review")).toBeLessThan(html.indexOf("It never sends"));
  });

  it("shows text typed by a person as text", () => {
    const html = renderToStaticMarkup(<WhatThisWillDo sentences={["<img src=x>"]} />);
    expect(html).toContain("&lt;img src=x&gt;");
    expect(html).not.toContain("<img src=x>");
  });
});
