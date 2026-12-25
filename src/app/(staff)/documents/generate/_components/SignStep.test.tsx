import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignStep, type SignStepProps } from "./SignStep";

vi.mock("./SignersToCheck", () => ({ SignersToCheck: () => null }));
vi.mock("./SignMessageCard", () => ({ SignMessageCard: () => null }));

const screen = (documents: { id: string; name: string; toRead: boolean; typedLines?: number }[]) => {
  const plans = { planOf: () => ({ signers: [], documents, problems: [], word: [] }), failed: null, onlyToRead: [], retry: vi.fn(), setEmail: vi.fn(), setToRead: vi.fn() };
  const props = { companies: [{ id: "c", name: "ZZ" }], companyId: "c", plans, about: () => null, choices: {}, held: [], loading: false, busy: false } as unknown as SignStepProps;
  return renderToStaticMarkup(<SignStep {...props} />);
};

describe("the documents of the last step before sending", () => {
  it("says so when nobody signs a document that has typed signature lines", () => {
    expect(screen([{ id: "a", name: "ZZ Resolution", toRead: true, typedLines: 3 }])).toContain("Nobody signs this one, but it has 3 signature lines");
    expect(screen([{ id: "a", name: "ZZ Resolution", toRead: true, typedLines: 1 }])).toContain("but it has 1 signature line<");
  });

  it("says nothing of a document to read without such lines, or of one that is signed", () => {
    expect(screen([{ id: "a", name: "ZZ Fees", toRead: true, typedLines: 0 }, { id: "b", name: "ZZ Deed", toRead: false }])).not.toContain("Nobody signs");
  });
});
