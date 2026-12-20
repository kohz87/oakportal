import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { readFormDraftCookie } from "@/server/forms/public/read-form-draft-cookie";
import { parseFormNotice } from "@/server/forms/public/parse-form-notice";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { loadFormPageState } from "./_lib/load-form-page-state";
import { PublicFormView } from "./_components/PublicFormView";
import { PublicFormStateCard } from "./_components/PublicFormStateCard";
import { PublicFormThanks } from "./_components/PublicFormThanks";

export const metadata: Metadata = { title: "Form · Oakportal" };

type Param = string | string[];

// A public form, opened from /f/<publicId>. Plain HTML: every post goes to a route handler under this page. ?page= is the
// page of a form with several pages (the key of the page break that starts it) and ?review=1 its review step.
export default async function Page(props: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ draft?: Param; link?: Param; msg?: Param; bad?: Param; done?: Param; page?: Param; review?: Param; step?: Param; r?: Param }>;
}) {
  const { publicId } = await props.params;
  const search = await props.searchParams;
  const found = await resolveFormByPublicId(publicId);
  if (!found) notFound();
  // A page opened without a draft in its address (the first page, after the browser's Back button) finds the draft this browser was carrying.
  const linked = firstParam(search.draft) ?? null;
  const cookieDraft = linked === null && firstParam(search.done) !== "1" ? readFormDraftCookie((await headers()).get("cookie"), found.publicId) : null;
  const state = await loadFormPageState({
    workspaceId: found.workspaceId,
    formId: found.formId,
    draft: linked ?? cookieDraft,
    draftFromCookie: cookieDraft !== null,
    stepped: firstParam(search.step) === "1",
    link: firstParam(search.link) ?? null,
    done: firstParam(search.done) === "1",
    receipt: firstParam(search.r) ?? null,
    msg: parseFormNotice(firstParam(search.msg)),
    bad: firstParam(search.bad),
    page: firstParam(search.page)?.slice(0, 200) ?? null,
    review: firstParam(search.review) === "1",
  });
  if (state.kind === "hidden") notFound();
  // A link that does not work names no firm. Every page of a form shows the footer unless the form hides it.
  const frame = state.kind === "form" ? state.form.frame : state.kind === "thanks" || state.kind === "closed" ? state.frame : undefined;
  const showFooter = frame?.showFooter ?? true;
  const firmName = state.kind === "link-invalid" ? null : frame ? frame.firmName : (await getWorkspaceFirm(found.workspaceId)).name;
  const card =
    state.kind === "closed" ? (
      <PublicFormStateCard kind="closed" title={state.title} frame={state.frame} publicId={found.publicId} />
    ) : state.kind === "link-invalid" ? (
      <PublicFormStateCard kind="link-invalid" title={state.title} />
    ) : state.kind === "thanks" ? (
      <PublicFormThanks publicId={found.publicId} frame={state.frame} heading={state.heading} message={state.message} receipt={state.receipt} notice={state.notice} expired={state.expired} />
    ) : (
      <PublicFormView form={state.form} />
    );
  return (
    <>
      {card}
      {showFooter ? <PublicFooter firmName={firmName} /> : null}
    </>
  );
}
