// Helper for flows 16 to 19, run with tsx. "prepare" gives the demo workspace of the form a made-up AI connector when it has none enabled; "cleanup" switches
// that connector off again, so later flows find no AI; "run" runs the automations job once. fetch is replaced here, so no AI is ever called.
// "score-prepare" and "score-cleanup" add and remove a made-up "Hand a company" Score trigger. Score calls do not use fetch, so that trigger points at a
// port on this machine where only this helper listens, and "run" answers there with a made-up success: no Score call leaves the machine. "run" refuses
// when a Score step could be sent anywhere else. It refuses a database named fresh, live or prod, and a setup where the server runs its own jobs
// (that job would call the real AI and Score).
// Usage: npx tsx scripts/e2e/lib/run-automations-once.ts prepare|run|cleanup|score-prepare|score-cleanup <formId>
import "dotenv/config";
import { encryptText } from "../../../src/lib/crypto/encrypt-text";
import { assertOakportalDatabaseUrl } from "../../../src/lib/db/assert-oakportal-db";
import { db } from "../../../src/lib/db/client";
import { FAKE_SCORE_URL } from "./fake-score-address";
import { runJobWithFakeScore } from "./run-job-with-fake-score";

const REVIEW = { reviewRequired: true, severity: "medium", summary: "E2E made-up finding: check the role.", tags: ["e2e"], sections: [] };

async function main(): Promise<void> {
  const [mode, formId] = process.argv.slice(2);
  const name = "E2E made-up AI";
  const { database } = assertOakportalDatabaseUrl(process.env.DATABASE_URL);
  if (/fresh|live|prod/i.test(database)) throw new Error("Refusing to run on the database " + database);
  if (process.env.SCHEDULER_ENABLED === "true") throw new Error("Turn SCHEDULER_ENABLED off: the server's own job would call the real AI.");
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ model: "zz/e2e-fake", choices: [{ message: { content: JSON.stringify(REVIEW) } }] }), {
      headers: { "content-type": "application/json" },
    });

  if (mode === "score-prepare" || mode === "score-cleanup") {
    const { workspaceId } = await db.form.findFirstOrThrow({ where: { id: formId }, select: { workspaceId: true } });
    const trigger = await db.scoreTrigger.findFirst({ where: { workspaceId, kind: "HAND_COMPANY" }, select: { triggerUrl: true } });
    if (mode === "score-cleanup") {
      await db.scoreTrigger.deleteMany({ where: { workspaceId, kind: "HAND_COMPANY", triggerUrl: FAKE_SCORE_URL } });
    } else if (trigger && trigger.triggerUrl !== FAKE_SCORE_URL) {
      throw new Error("This workspace already has a Score trigger for companies, so the flow will not replace it.");
    } else {
      const secretEncrypted = encryptText("whsec_" + Buffer.from("zz-e2e-made-up-score-secret").toString("base64"));
      await db.scoreTrigger.upsert({
        where: { workspaceId_kind: { workspaceId, kind: "HAND_COMPANY" } },
        create: { workspaceId, kind: "HAND_COMPANY", triggerUrl: FAKE_SCORE_URL, secretEncrypted, enabled: true },
        update: { enabled: true },
      });
    }
  } else if (mode === "prepare" || mode === "cleanup") {
    const { workspaceId } = await db.form.findFirstOrThrow({ where: { id: formId }, select: { workspaceId: true } });
    if (mode === "cleanup") {
      await db.connector.updateMany({ where: { workspaceId, type: "AI", name }, data: { status: "DISABLED", isDefault: false } });
    } else if (
      (await db.automation.count({ where: { workspaceId, formId, deletedAt: null, steps: { some: { actionType: "AI_REVIEW" } } } })) > 0
    ) {
      throw new Error("This form already has an automation with an AI review. Archive it under Automations, then run the flow again.");
    } else if ((await db.connector.count({ where: { workspaceId, type: "AI", status: "ENABLED" } })) > 0) {
      if ((await db.connector.count({ where: { workspaceId, type: "AI", status: "ENABLED", isDefault: true } })) === 0) {
        throw new Error("An AI connector is on but none is the default. Make one the default in Setup > Connectors, then run the flow again.");
      }
    } else {
      const made = await db.connector.findFirst({ where: { workspaceId, type: "AI", name }, select: { id: true } });
      if (made) {
        await db.connector.update({ where: { id: made.id }, data: { status: "ENABLED", isDefault: true } });
      } else {
        const connector = await db.connector.create({
          data: {
            workspaceId,
            type: "AI",
            name,
            provider: "openrouter",
            isDefault: true,
            status: "ENABLED",
            configEncrypted: encryptText(JSON.stringify({ provider: "openrouter", apiKey: "sk-made-up-key", defaultModel: "openai/gpt-4o-mini", purposeModels: {} })),
          },
        });
        await db.connectorModelConfig.create({ data: { workspaceId, connectorId: connector.id, modelId: "openai/gpt-4o-mini", isEnabled: true } });
      }
    }
  } else if (mode === "run") {
    await runJobWithFakeScore();
  } else {
    throw new Error("Say prepare, run, cleanup, score-prepare or score-cleanup.");
  }
  await db.$disconnect();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
