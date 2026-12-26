import { ConflictError } from "../../../src/lib/errors";
import { binMoveStops } from "../../../src/lib/templates/clear/bin-move-stops";
import { clearResult } from "../../../src/lib/templates/clear/clear-result";
import { clearTemplates } from "../../../src/server/templates/clear/clear-templates";
import { readClearFacts } from "../../../src/server/templates/clear/read-clear-facts";
import { CLEAR_WORD } from "../../../src/server/templates/clear/schemas";
import { undoBinGroup } from "../../../src/server/templates/clear/undo-bin-group";
import { staffCtx } from "../../migration/convert-word/staff-ctx";
import { assertCopyIsNow } from "./assert-copy-is-now";
import { clearPlanText } from "./clear-plan-text";
import { CLEAR_USAGE, parseClearArgs } from "./parse-clear-args";
import { readCopy } from "./read-copy";

// One call of the script with its arguments. What the server refuses with names in it is said here without them. Returns the exit code.
export async function runClearCommand(argv: readonly string[], database: string, print: (text: string) => void): Promise<number> {
  if (argv.includes("--help")) {
    print(CLEAR_USAGE);
    return 0;
  }
  const args = parseClearArgs(argv);
  // First of all, so that somebody in the folder of another install sees it before anything is read.
  print("Database: " + database);
  const ctx = await staffCtx(args.workspaceId, args.user);
  const copy = args.copy ? await readCopy(args.copy, database, args.workspaceId) : null;
  // Under the locks of the change itself, so nothing can come between the copy and it.
  const check = async (tx: Parameters<typeof assertCopyIsNow>[0]) => {
    if (!copy) throw new Error("No copy of the database was given.");
    await assertCopyIsNow(tx, args.workspaceId, copy);
  };
  try {
    if (args.step === "undo") {
      const undone = await undoBinGroup(ctx, { groupId: args.undo }, check);
      print("Brought back: " + undone.templates + " templates, " + undone.sections + " sections. Not there any more: " + undone.others + "." + (undone.missing ? " Printed by them and not brought back: " + undone.missing.length + "." : ""));
      return 0;
    }
    const facts = await readClearFacts(ctx);
    const known = new Set([...facts.templates, ...facts.sections].map((one) => one.id));
    const unknown = [...args.keep, ...args.release].filter((id) => !known.has(id));
    if (unknown.length > 0) throw new Error("Not a template or section of this workspace: " + unknown.join(", "));
    const suggested = facts.templates.filter((one) => one.suggested !== null && !args.release.includes(one.id)).map((one) => one.id);
    const result = clearResult(facts, { templateIds: [...args.keep, ...suggested], sectionIds: args.keep });
    const go = { templateIds: result.templates.go.map((one) => one.id), sectionIds: result.sections.go.map((one) => one.id) };
    print(clearPlanText(result, args.keep));
    const blocked = binMoveStops(facts, go).length > 0;
    if (args.step === "dry-run") {
      if (copy) await assertCopyIsNow(null, args.workspaceId, copy);
      print((copy ? "The copy holds every template and section as it is now.\n" : "") + "Dry run: nothing was changed." + (blocked ? " --apply would be refused while those automations are on." : ""));
      return 0;
    }
    if (go.templateIds.length !== args.expect!.templates || go.sectionIds.length !== args.expect!.sections) throw new Error("Refused, nothing was changed: --expect says " + args.expect!.templates + " templates and " + args.expect!.sections + " sections.");
    if (blocked) throw new Error("Refused, nothing was changed: the automations above are on. Pause them or give them another template first.");
    const moved = await clearTemplates(ctx, { go, word: CLEAR_WORD }, check);
    print("Moved to the recycle bin: " + moved.templates + " templates, " + moved.sections + " sections. Group: " + moved.groupId + "\nTo bring them back: --undo " + moved.groupId);
    return 0;
  } catch (err) {
    // Its message can hold names.
    if (err instanceof ConflictError) throw new Error(args.step === "undo" ? "Nothing of this group is in the recycle bin any more." : "Refused, nothing was changed: something here changed meanwhile. Do the dry run again.");
    throw err;
  }
}
