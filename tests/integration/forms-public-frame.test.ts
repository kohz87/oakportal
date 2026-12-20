import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const workspaces: string[] = [];

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function formWith(label: string, status: "PUBLISHED" | "ARCHIVED", settings: Record<string, unknown>) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "Kopi Lane onboarding", slug: "fr-" + randomBytes(4).toString("hex"), publicId: "fr-" + randomBytes(6).toString("hex"), status, settings: settings as never },
  });
  return { workspaceId, formId: form.id };
}

const input = (made: { workspaceId: string; formId: string }, done: boolean) => ({ ...made, draft: null, link: null, done, msg: null });

describe("the frame of a public form's closed and thank-you pages", () => {
  it("a closed form carries the form's own logo and footer choice", async () => {
    const made = await formWith("frame-closed", "ARCHIVED", { hideLogo: true, hideFooter: true });
    const state = await loadFormPageState(input(made, false));
    expect(state).toMatchObject({ kind: "closed", frame: { logo: "none", showFooter: false } });
  });

  it("a thank-you page carries the same choice", async () => {
    const made = await formWith("frame-thanks", "PUBLISHED", { hideLogo: true, hideFooter: true });
    const state = await loadFormPageState(input(made, true));
    expect(state).toMatchObject({ kind: "thanks", frame: { logo: "none", showFooter: false } });
  });

  it("a form that hides nothing shows the Oakportal mark and the footer when the workspace has no logo", async () => {
    const made = await formWith("frame-default", "ARCHIVED", {});
    const state = await loadFormPageState(input(made, false));
    expect(state).toMatchObject({ kind: "closed", frame: { logo: "product", showFooter: true } });
  });
});
