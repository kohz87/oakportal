// Imported choices render with their own wording; a required multiple-choice option is ticked and cannot be unticked.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { publicOption } from "../../../../../../tests/helpers/public-option";
import { PublicFormChoiceControl } from "./PublicFormChoiceControl";

function field(type: string, options: PublicFormField["options"]): PublicFormField {
  return {
    id: "f1", key: "matters", type, label: "Matters", helpText: null, placeholder: null, isRequired: true,
    hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options,
  };
}

describe("PublicFormChoiceControl with imported choices", () => {
  it("shows the label and the stored value of each choice", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("SINGLE_CHOICE", [
          publicOption("Yes", "I confirm the details are correct"),
          publicOption("No", "I do not confirm"),
        ])}
        chosen={undefined}
        aria={{}}
      />,
    );
    expect(out).toContain("I confirm the details are correct");
    expect(out).toContain('value="Yes"');
    expect(out).toContain("I do not confirm");
    expect(out).toContain('value="No"');
  });

  it("ticks, disables and marks a required multiple-choice option", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("MULTIPLE_CHOICE", [publicOption("adopt", "Adopt the statements", { requiredSelected: true })])}
        chosen={undefined}
        aria={{}}
      />,
    );
    expect(out).toContain("checked");
    expect(out).toContain("disabled");
    expect(out).toContain("(Required)");
  });

  it("lays the options side by side only when the question asks for it (NF7)", () => {
    const markup = (layout: "list" | "buttons" | "row") =>
      renderToStaticMarkup(
        <PublicFormChoiceControl
          field={{ ...field("SINGLE_CHOICE", [publicOption("Yes", "Yes"), publicOption("No", "No")]), choice: { layout, inlineRight: true, minSelected: null, allowCustom: false } }}
          chosen={undefined}
          aria={{}}
        />,
      );
    expect(markup("row")).toContain('class="fs pub-choice pub-choice-row"');
    expect(markup("row")).not.toContain("pub-opt-pill");
    expect(markup("list")).toContain('class="fs pub-choice"');
    expect(markup("buttons")).toContain('class="fs pub-choice pub-choice-buttons"');
  });

  it("ticks only the chosen option", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("MULTIPLE_CHOICE", [
          publicOption("adopt", "Adopt the statements"),
          publicOption("dividend", "Declare a dividend"),
        ])}
        chosen={["dividend"]}
        aria={{}}
      />,
    );
    expect(out.match(/checked/g)).toHaveLength(1);
  });

  const GROUP = publicOption("grp", "Group", {
    defaultSelected: true,
    children: [publicOption("c1", "Child one", { defaultSelected: true }), publicOption("c2", "Child two")],
  });
  const render = (chosen: unknown, hasDraft: boolean) =>
    renderToStaticMarkup(<PublicFormChoiceControl field={field("MULTIPLE_CHOICE", [GROUP, publicOption("b", "Other one")])} chosen={chosen} aria={{}} hasDraft={hasDraft} />);

  it("a start pick the person unticked stays unticked when they resume a draft that holds nothing", () => {
    const resumed = render(undefined, true);
    expect(resumed).not.toMatch(/checked="" value="grp"/);
    expect(resumed).not.toMatch(/checked="" value="c1"/);
    // A fresh page (no draft) still starts with the start picks.
    expect(render(undefined, false)).toMatch(/checked="" value="grp"/);
  });

  it("a nested start pick the person unticked stays unticked when only the parent is stored", () => {
    const resumed = render(["grp"], true);
    expect(resumed).toMatch(/checked="" value="grp"/);
    expect(resumed).not.toMatch(/checked="" value="c1"/);
    // Defaults on a fresh page keep the nested start pick.
    expect(render(["grp"], false)).toMatch(/checked="" value="c1"/);
  });

  it('"pick one" nested choices with an always-ticked one tick it and switch the others off', () => {
    const parent = publicOption("grp", "Group", {
      childMode: "single",
      children: [publicOption("c1", "Child one"), publicOption("c2", "Child two", { requiredSelected: true })],
    });
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl field={field("SINGLE_CHOICE", [parent])} chosen="grp" aria={{}} hasDraft />,
    );
    expect(out).toMatch(/type="radio" disabled="" name="child:matters:0" checked="" value="c2"/);
    expect(out).toMatch(/type="radio" disabled="" name="child:matters:0" value="c1"/);
    expect(out).not.toMatch(/checked="" disabled="" value="c1"/);
  });

  it("a resumed draft re-ticks a nested choice whose stored value has outer spaces", () => {
    const parent = publicOption("grp", "Group", { children: [publicOption(" c1 ", "Child one")] });
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl field={field("MULTIPLE_CHOICE", [parent])} chosen={[{ value: "grp", children: ["c1"] }]} aria={{}} hasDraft />,
    );
    expect(out).toMatch(/checked="" value=" c1 "/);
  });
});
