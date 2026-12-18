import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EditContactDetailButton } from "./EditContactDetailButton";

vi.mock("./EditContactDetailForm", () => ({ EditContactDetailForm: () => <form data-testid="form" /> }));

const detail = { id: "d1", detailType: "EMAIL", value: "wei@zz-test.example", label: null };

describe("EditContactDetailButton", () => {
  it("renders an Edit button named after the value", () => {
    const html = renderToStaticMarkup(<EditContactDetailButton contactId="c1" detail={detail} />);
    expect(html).toContain('aria-label="Edit wei@zz-test.example"');
    expect(html).toContain(">Edit<");
  });

  it("keeps the dialog closed at first", () => {
    const html = renderToStaticMarkup(<EditContactDetailButton contactId="c1" detail={detail} />);
    expect(html).not.toContain("Edit detail</h2>");
    expect(html).not.toContain('data-testid="form"');
  });
});
