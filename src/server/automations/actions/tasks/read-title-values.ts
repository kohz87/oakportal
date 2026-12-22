import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readAnswerTexts } from "../documents/read-answer-texts";

// The values a task title template can name: the form's title, the company's name, the pipeline's name, and the response's answers (see
// readAnswerTexts). Reads only; a missing name is simply absent, and the title renders it blank.
export async function readTitleValues(
  ctx: Ctx,
  input: { subject: { id: string; trigger: string; formId: string | null }; companyId: string | null; pipelineName: string },
): Promise<Record<string, string>> {
  const scoped = getScopedDb(ctx);
  const values: Record<string, string> = { "pipeline.name": input.pipelineName };
  if (input.companyId) {
    const company = await scoped.company.findFirst({ where: { id: input.companyId }, select: { name: true } });
    if (company) values["company.name"] = company.name;
  }
  if (input.subject.trigger === "FORM_SUBMITTED") {
    const form = input.subject.formId ? await scoped.form.findFirst({ where: { id: input.subject.formId }, select: { title: true } }) : null;
    if (form) values["form.title"] = form.title;
    const answers = await readAnswerTexts(ctx, input.subject.id);
    for (const [key, text] of Object.entries(answers)) values["answer." + key] = text;
  }
  return values;
}
