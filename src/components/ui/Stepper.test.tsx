import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Stepper } from "./Stepper";

describe("Stepper", () => {
  it("gives a closed step its own reason, else says to finish the earlier steps", () => {
    const steps = [
      { n: 1, label: "Documents", disabled: true, disabledReason: "Wait until this has finished" },
      { n: 2, label: "Signers", disabled: true },
    ];
    const html = renderToStaticMarkup(<Stepper steps={steps} current={3} />);
    expect(html.match(/title="[^"]*"/g)).toEqual(['title="Wait until this has finished"', 'title="Finish the earlier steps first"']);
  });
});
