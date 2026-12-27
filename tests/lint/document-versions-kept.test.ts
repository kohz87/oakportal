import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { isAppSource } from "./is-app-source";
import { listSourceFiles } from "./list-source-files";

// Invariant: every write that changes what a generated document says keeps the version it makes, in the same transaction. A write that
// changes something else is listed with its reason, and must not touch the text.
const SAME_TEXT: Record<string, string> = {
  "src/server/agreements/create-agreement-draft.ts": "retires a letter that was never made",
  "src/server/agreements/revert-letter-to-draft.ts": "only opens the letter again",
  "src/server/generation/archive-generated-document.ts": "only the status",
  "src/server/generation/delete-generated-document.ts": "only puts the document in the bin",
  "src/server/generation/ensure-generated-pdf.ts": "stores the PDF of an older finalised document that had none",
  "src/server/generation/read-generated-docx.ts": "keeps the Word file made for a download",
  "src/server/generation/rename-generated-document.ts": "only the name",
  "src/server/generation/sections/renew-batch-item.ts": "only which version of its template an unmade draft takes; making it keeps the version",
  "src/server/generation/signing/remake-batch-draft.ts": "starts an empty draft in the place of a lost one; making it keeps the first version",
  "src/server/generation/signing/set-aside-batch.ts": "takes away empty drafts that were never made",
  "src/server/generation/start-generation-batch.ts": "starts an empty draft; making it keeps the first version",
  "src/server/generation/unarchive-generated-document.ts": "only the status",
  "src/server/generation/unlock-generated-document.ts": "only the status",
  "src/server/recycle-bin/restore-generated-document.ts": "only takes the document out of the bin",
};
// The one text-keeping write that takes only the lock: it changes no text, and nothing out for signing is a draft.
const FINALISING = "src/server/generation/lock-finalised-document.ts";
const WRITES = /\.generatedDocument\s*\.(create|update|upsert)/;
const WRITES_TEXT = /\b(content: (?!"")|contentJson:|liveState:)/;

describe("every version of a generated document is kept", () => {
  const found = listSourceFiles(process.cwd(), "src", isAppSource).map((path) => ({ path, text: readFileSync(path, "utf8") })).filter((file) => WRITES.test(file.text));

  it("each file that writes one also keeps its version, or is on the reasoned list", () => {
    expect(found.length).toBeGreaterThanOrEqual(17);
    expect(found.filter((file) => !file.text.includes("keepDocumentVersion(") && !Object.hasOwn(SAME_TEXT, file.path)).map((file) => file.path)).toEqual([]);
    for (const path of Object.keys(SAME_TEXT)) {
      const file = found.find((item) => item.path === path);
      expect(file, path).toBeDefined();
      expect(WRITES_TEXT.test(file!.text), path).toBe(false);
    }
  });

  // The calls of a function's body in the order they are written. sure: it always runs (no if, loop or inner function around it).
  const callsIn = (body: ts.Node) => {
    const calls: { name: string; args: string[]; sure: boolean }[] = [];
    const visit = (node: ts.Node, sure: boolean) => {
      if (ts.isCallExpression(node)) calls.push({ name: node.expression.getText().replace(/\s+/g, ""), args: node.arguments.map((arg) => arg.getText()), sure });
      const branch = ts.isIfStatement(node) || ts.isConditionalExpression(node) || ts.isIterationStatement(node, false) || ts.isFunctionLike(node) || ts.isTryStatement(node);
      ts.forEachChild(node, (child) => visit(child, sure && !branch));
    };
    ts.forEachChild(body, (child) => visit(child, true));
    return calls;
  };
  const parse = (path: string, text = readFileSync(path, "utf8")) => ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  // The calls of each $transaction callback in a file.
  const transactions = (file: ts.SourceFile) => {
    const found: ReturnType<typeof callsIn>[] = [];
    const visit = (node: ts.Node) => {
      const callback = ts.isCallExpression(node) && node.expression.getText().endsWith("$transaction") ? node.arguments[0] : undefined;
      if (callback && ts.isArrowFunction(callback)) found.push(callsIn(callback.body));
      ts.forEachChild(node, visit);
    };
    visit(file);
    return found;
  };
  const at = (calls: ReturnType<typeof callsIn>, name: string, holds: (args: string[]) => boolean = () => true) => calls.findIndex((call) => call.name === name && call.sure && holds(call.args));
  const isWrite = (name: string) => /^tx\.generatedDocument\.(create|update|upsert)/.test(name);
  const usesTx = (args: string[]) => args.at(-1)?.includes("client: tx") ?? false;
  const problemOf = (path: string, text?: string): string | null => {
    const file = parse(path, text);
    const writing = transactions(file).filter((calls) => calls.some((call) => isWrite(call.name)));
    const all = callsIn(file).filter((call) => /\.generatedDocument\.(create|update|upsert)/.test(call.name)).length;
    if (writing.length === 0 || all !== writing.flat().filter((call) => isWrite(call.name)).length) return "writes outside a transaction";
    for (const calls of writing) {
      const names = calls.map((call) => call.name);
      const start = at(calls, path === FINALISING ? "lockGeneratedDocument" : "startDocumentChange", (args) => args[0] === "tx");
      if (start < 0 || start > names.findIndex(isWrite)) return "does not start with the lock and the signing check";
      if (at(calls, "keepDocumentVersion", (args) => args[0] === "tx") < names.findLastIndex(isWrite)) return "does not keep the version after the write";
    }
    return null;
  };

  it("each of them locks the document and checks signing before the write, and keeps the version after it, in one transaction", () => {
    const writers = found.filter((file) => !Object.hasOwn(SAME_TEXT, file.path));
    expect(writers.length).toBeGreaterThanOrEqual(6);
    expect(writers.flatMap((file) => problemOf(file.path) ?? []).map(String)).toEqual([]);
  });

  it("notices a writer that skips a step, or takes it too late, only sometimes, or on another connection", () => {
    const file = (...lines: string[]) => problemOf("zz.ts", "await db.$transaction(async (tx) => {" + lines.join("\n") + "});");
    const [start, write, keep] = ["await startDocumentChange(tx, ctx, id);", "await tx.generatedDocument.update({});", "await keepDocumentVersion(tx, ctx, {});"];
    expect(file(start, write, keep)).toBeNull();
    for (const bad of [[write, keep], [start, write], [write, start, keep], [start, keep, write], ["if (a) { " + start + " }", write, keep], [start.replace("tx", "db"), write, keep], [start, write, "if (a) " + keep]]) expect(file(...bad), bad.join(" ")).not.toBeNull();
    expect(problemOf("zz.ts", "await db.generatedDocument.update({});")).toBe("writes outside a transaction");
  });

  it("the first step locks, then reads, then checks signing, all in the caller's transaction", () => {
    const calls = callsIn(parse("src/server/generation/versions/start-document-change.ts").statements.find(ts.isFunctionDeclaration)!.body!);
    const steps = [at(calls, "lockGeneratedDocument", (args) => args[0] === "tx"), at(calls, "tx.generatedDocument.findFirst"), at(calls, "assertNotOutForSigning", usesTx)];
    expect(steps[0]).toBe(0);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps).not.toContain(-1);
  });

  it("unlocking a document, and saving an agreement, lock its document and check signing before they open it", () => {
    const openings = [
      ["src/server/generation/unlock-generated-document.ts", "tx.generatedDocument.updateMany", "assertNotOutForSigning"],
      ["src/server/agreements/update-agreement-draft.ts", "revertLetterToDraft", "assertNotOutForSigning"],
    ] as const;
    for (const [path, opens, check] of openings) {
      const [calls] = transactions(parse(path)).filter((one) => one.some((call) => call.name === opens));
      const steps = [at(calls!, "lockGeneratedDocument", (args) => args[0] === "tx"), at(calls!, check, usesTx), calls!.findIndex((call) => call.name === opens)];
      expect(steps.slice(0, 2), path).toEqual([0, 1]);
      expect(steps[2], path).toBeGreaterThan(1);
    }
    const openers = listSourceFiles(process.cwd(), "src", isAppSource).filter((path) => /\brevertLetterToDraft\(tx[,)]/.test(readFileSync(path, "utf8")));
    expect(openers).toEqual(["src/server/agreements/put-scope-copy.ts", "src/server/agreements/update-agreement-draft.ts"]);
    // Another scope of work: the same steps on a draft; the letter of an agreement in effect is never opened. assertNoLiveEnvelope refuses more: an envelope not sent yet, and a signed one.
    const path = "src/server/agreements/put-scope-copy.ts";
    const [calls] = transactions(parse(path));
    expect(at(calls!, "lockGeneratedDocument", (args) => args[0] === "tx")).toBe(0);
    const text = readFileSync(path, "utf8");
    const steps = ["const isDraft = agreement.status === \"DRAFT\";", "if (isDraft) await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId, tx);", "isDraft ? await revertLetterToDraft(tx, "].map((step) => text.indexOf(step));
    expect(steps).not.toContain(-1);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  });

  it("sending locks the documents before it claims the envelope, then checks them again", () => {
    const [calls] = transactions(parse("src/server/esigning/send-envelope.ts"));
    const steps = [at(calls!, "lockEnvelopeSources", (args) => args[0] === "tx"), at(calls!, "tx.esigningEnvelope.updateMany"), at(calls!, "checkGeneratedSources", (args) => args.at(-1) === "tx")];
    expect(steps).toEqual([0, 1, 2]);
  });
});
