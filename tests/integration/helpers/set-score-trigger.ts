import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";

// The Score trigger of one kind, set up and switched on (or off) with a sealed made-up secret. The address is made up and never called: tests mock sendTrigger.
export async function setScoreTrigger(workspaceId: string, kind: "HAND_COMPANY" | "INTAKE_ITEM" | "PIPELINE_STEP" | "VAULT_DOCUMENT", enabled: boolean) {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const secretEncrypted = encryptText("whsec_" + Buffer.from("zz-ux-test-secret").toString("base64"));
  await db.scoreTrigger.upsert({
    where: { workspaceId_kind: { workspaceId, kind } },
    create: { workspaceId, kind, triggerUrl: "https://score.example.test/hooks/zz-ux-test", secretEncrypted, enabled },
    update: { enabled },
  });
}
