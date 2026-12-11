import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { parseFormNotice } from "@/server/forms/public/parse-form-notice";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { loadFormPageState } from "./_lib/load-form-page-state";
import { PublicFormView } from "./_components/PublicFormView";
import { PublicFormStateCard } from "./_components/PublicFormStateCard";
import { PublicFormThanks } from "./_components/PublicFormThanks";

export const metadata: Metadata = { title: "Form · Oakportal" };

// A public form, opened from /f/<publicId>. Plain HTML: every post goes to a route handler under this page.
export default async function Page(props: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ draft?: string | string[]; link?: string | string[]; msg?: string | string[]; bad?: string | string[]; done?: string | string[] }>;
}) {
  const { publicId } = await props.params;
  const search = await props.searchParams;
  const found = await resolveFormByPublicId(publicId);
  if (!found) notFound();
  const state = await loadFormPageState({
    workspaceId: found.workspaceId,
    formId: found.formId,
    draft: firstParam(search.draft) ?? null,
    link: firstParam(search.link) ?? null,
    done: firstParam(search.done) === "1",
    msg: parseFormNotice(firstParam(search.msg)),
    bad: firstParam(search.bad),
  });
  if (state.kind === "hidden") notFound();
  // A link that does not work names no firm.
  const firmName = state.kind === "link-invalid" ? null : (await getWorkspaceFirm(found.workspaceId)).name;
  const card =
    state.kind === "closed" || state.kind === "link-invalid" ? (
      <PublicFormStateCard kind={state.kind} title={state.title} />
    ) : state.kind === "thanks" ? (
      <PublicFormThanks title={state.title} />
    ) : (
      <PublicFormView form={state.form} />
    );
  return (
    <>
      {card}
      <PublicFooter firmName={firmName} />
    </>
  );
}
