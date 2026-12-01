import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { WizardPersonAnswers } from "./WizardPersonAnswers";

const sections: PersonQuestionSection[] = [
  {
    section: "repeat.directors",
    label: "Directors",
    fields: [
      { key: "shares", label: "Shares transferred", type: "number", required: true, totalOf: null },
      { key: "certificate_no", label: "Certificate no", type: "text", required: false, totalOf: null },
    ],
    companies: [{ companyId: "c1", companyName: "Kopi Lane Holdings Pte Ltd", people: [{ key: "mei ling tan", name: "Mei Ling Tan" }] }],
  },
];

describe("WizardPersonAnswers", () => {
  it("shows nothing when no template asks about people", () => {
    expect(renderToStaticMarkup(<WizardPersonAnswers sections={[]} answers={{}} problems={[]} onChange={() => undefined} />)).toBe("");
  });

  it("asks each question of each person in plain words, with what was typed, and says what is still missing", () => {
    const html = renderToStaticMarkup(
      <WizardPersonAnswers
        sections={sections}
        answers={{ c1: { "repeat.directors": { "mei ling tan": { shares: "1500" } } } }}
        problems={["Enter shares transferred for Mei Ling Tan (Directors)."]}
        onChange={() => undefined}
      />,
    );
    expect(html).toContain("Answers about each person");
    expect(html).toContain("Directors at Kopi Lane Holdings Pte Ltd");
    expect(html).toContain("Mei Ling Tan");
    expect(html).toContain("Shares transferred");
    expect(html).toContain("Certificate no (optional)");
    expect(html).toContain('value="1500"');
    expect(html).toContain("Missing data");
    expect(html).toContain("Enter shares transferred for Mei Ling Tan (Directors).");
    // Raw codes stay out of the words on screen (the input names are not shown).
    expect(html.replace(/<[^>]+>/g, " ")).not.toContain("repeat.directors");
  });
});
