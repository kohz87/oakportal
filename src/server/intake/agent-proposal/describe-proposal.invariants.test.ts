import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { asRecord } from "../as-record";
import { describeProposal, type DescribableProposal } from "./describe-proposal";
import { isBlankValue } from "./is-blank-value";
import { KEYS_SAID_ANOTHER_WAY } from "./keys-said-another-way";
import { PROPOSAL_KEYS } from "./proposal-keys";

const OPS = Object.keys(KEYS_SAID_ANOTHER_WAY).filter((op) => op !== "*" && op !== "logCommunication");
const LISTED = (op: string, key: string) => Object.hasOwn(KEYS_SAID_ANOTHER_WAY[op] ?? {}, key) || Object.hasOwn(KEYS_SAID_ANOTHER_WAY["*"]!, key);
const KNOWN = [...new Set([...Object.keys(PROPOSAL_KEYS), ...Object.values(KEYS_SAID_ANOTHER_WAY).flatMap((keys) => Object.keys(keys))])];

const leaf = fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null), fc.constantFrom("MEDIUM", "2026-12-31", "2026-12-31T00:00:00.000Z", "ZZ UX TEST"));
const value = fc.oneof(leaf, fc.array(leaf, { maxLength: 3 }), fc.dictionary(fc.string({ minLength: 1 }), leaf, { maxKeys: 3 }), fc.array(fc.dictionary(fc.string({ minLength: 1 }), leaf, { maxKeys: 2 }), { maxLength: 2 }));
const key = fc.oneof(fc.constantFrom(...KNOWN), fc.string({ minLength: 1 }));
const changes = fc.dictionary(key, value, { maxKeys: 8 });
const op = fc.oneof(fc.constantFrom(...OPS), fc.constantFrom("updateTask", "variant.detachRule", "constructor", "somethingNew"));

const row = (over: Partial<DescribableProposal>): DescribableProposal => ({ title: null, resource: "tasks", companyId: null, contactId: null, changes: {}, ...over });

describe("nothing a person approves is hidden", () => {
  it("shows every key of the changes, or has it in the written list", () => {
    fc.assert(
      fc.property(op, changes, fc.option(fc.string({ minLength: 1 }), { nil: null }), fc.array(leaf, { maxLength: 2 }), (name, given, title, fieldValues) => {
        const all: Record<string, unknown> = { ...given, op: name };
        const { lines } = describeProposal(row({ title, changes: all }), fieldValues.map((incomingValue) => ({ incomingValue })));
        for (const each of Object.keys(all)) {
          const shown = lines.some((line) => line.key === each || line.key.startsWith(each + "."));
          // Of a correction, each thing in it is checked by the test below.
          const parts = name === "financialUpdate" && each === "patch" && asRecord(all.patch) !== null;
          expect(shown || LISTED(name, each) || parts, name + "." + each).toBe(true);
        }
      }),
      { numRuns: 500 },
    );
  });

  it("shows every key of a financial correction, in the reading's rows or in one of its own", () => {
    const LABELS: Record<string, string> = {
      kind: "Document type", vendorName: "Vendor", documentNumber: "Document number", documentDate: "Document date", dueDate: "Due date",
      currency: "Currency", subtotal: "Subtotal", tax: "Tax", total: "Total",
    };
    const item = fc.record({ description: fc.string(), quantity: fc.string(), unitPrice: fc.string(), amount: fc.string() });
    const patchKey = fc.oneof(fc.constantFrom(...Object.keys(LABELS), "lines", "total.x"), fc.string({ minLength: 1 }));
    const patches = fc.oneof(
      fc.dictionary(patchKey, value, { maxKeys: 6 }),
      fc.record({ lines: fc.oneof(fc.array(item, { maxLength: 3 }), fc.array(fc.oneof(item, leaf), { maxLength: 3 })), total: leaf }),
    );
    fc.assert(
      fc.property(patches, (patch) => {
        const { lines } = describeProposal(row({ resource: "vault", changes: { op: "financialUpdate", patch } }), []);
        const own = (name: string) => lines.some((line) => line.key === "patch." + name || line.key.startsWith("patch." + name + "."));
        const reading = lines.filter((line) => line.key.startsWith("reading."));
        for (const [name, given] of Object.entries(patch)) {
          let said = false;
          if (Object.hasOwn(LABELS, name) && (given === null || typeof given === "string")) said = reading.some((line) => line.label === LABELS[name]);
          if (name === "lines" && Array.isArray(given)) {
            const texts = reading.filter((line) => /^Line \d+$/.test(line.label)).length;
            said = given.length === 0 ? reading.some((line) => line.label === "Line items" && line.parts[0] === "All removed") : texts === given.length && given.every((entry) => asRecord(entry) !== null);
          }
          expect(own(name) || said, "patch." + name).toBe(true);
        }
      }),
      { numRuns: 500 },
    );
  });

  it("keeps a listed key out only when its value really is said: anything else gets its row", () => {
    fc.assert(
      fc.property(fc.constantFrom(...OPS), fc.string({ minLength: 1 }).filter((text) => text.trim() !== ""), (name, text) => {
        const secret = "ZZ-" + text;
        for (const [each, way] of Object.entries(KEYS_SAID_ANOTHER_WAY[name]!)) {
          if (way === "check" || way === "inbox" || way === "rows") continue;
          const { heading, lines } = describeProposal(row({ title: "Stored title", changes: { op: name, [each]: secret } }), []);
          const shown = lines.some((line) => line.key === each) || heading.includes(secret);
          expect(shown, name + "." + each).toBe(true);
        }
      }),
    );
  });

  it("gives every row a label and a value, and no id as text for a key it knows as a record", () => {
    fc.assert(
      fc.property(op, changes, (name, given) => {
        for (const line of describeProposal(row({ changes: { ...given, op: name } }), []).lines) {
          expect(line.label.trim()).not.toBe("");
          expect(line.parts.length).toBeGreaterThan(0);
        }
        const { lines } = describeProposal(row({ changes: { op: name, taskId: "cmxtask1" } }), []);
        expect(lines.find((line) => line.key === "taskId")?.parts).toEqual([{ kind: "task", id: "cmxtask1" }]);
      }),
    );
  });

  it("treats an empty value of a listed key as said, never as a reason to hide a filled one", () => {
    expect(isBlankValue("")).toBe(true);
    expect(isBlankValue(0)).toBe(false);
    expect(isBlankValue(false)).toBe(false);
  });
});
