import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CopyRecipientsCard } from "./CopyRecipientsCard";

const rows = [{ id: "c1", name: "ZZ Copy Person", email: "zz.copy@example.test" }];
const render = (props: { rows: typeof rows; copiesOff: boolean }) => renderToStaticMarkup(<CopyRecipientsCard {...props} />);

describe("CopyRecipientsCard", () => {
  it("shows the CC people in their own card, titled Copies (CC), with a name and an email column", () => {
    const html = render({ rows, copiesOff: false });
    expect(html).toContain("Copies (CC)");
    expect(html).toContain("ZZ Copy Person");
    expect(html.replace(/<wbr\/>|<\/?span[^>]*>/g, "")).toContain("zz.copy@example.test");
    expect(html).toContain(">Name<");
    expect(html).toContain(">Email<");
  });

  it("keeps the email on one line and matches the Signers card's inset", () => {
    const html = render({ rows, copiesOff: false });
    expect(html).toMatch(/<td [^>]*class="fx"[^>]*data-col="email"/);
    expect(html).toContain('class="card esg-signers"');
  });

  it("draws nothing when nobody is copied", () => {
    expect(render({ rows: [], copiesOff: false })).toBe("");
  });

  it("drops the old subtitle, and says the copies are off only when they are", () => {
    expect(render({ rows, copiesOff: false })).not.toContain("Gets a copy when completed");
    expect(render({ rows, copiesOff: false })).not.toContain("Not sent the completed documents");
    expect(render({ rows, copiesOff: true })).toContain("Not sent the completed documents");
  });

  it("never sits under the Signers title", () => {
    expect(render({ rows, copiesOff: true })).not.toContain("Signers");
  });

  it("lets an email wrap only after the @ or before a dot", () => {
    const html = renderToStaticMarkup(<CopyRecipientsCard rows={rows} copiesOff={false} />);
    expect(html).toContain('<span>zz</span><wbr/><span>.copy@</span><wbr/><span>example</span><wbr/><span>.test</span>');
  });

  it("lets an email wrap only after the @ or before a dot", () => {
    expect(render({ rows, copiesOff: false })).toContain("<span>zz</span><wbr/><span>.copy@</span><wbr/><span>example</span><wbr/><span>.test</span>");
  });
});
