import type { PagingState } from "@/app/(public)/f/[publicId]/_lib/build-form-page-view";
import type { FormPage } from "@/server/forms/public/pages/plan-form-pages";
import { isStaticField } from "@/server/forms/public/static-field-types";

// The paging a respondent would see on one page of the form, for the staff preview (no draft and no rules run here, so
// every page counts). The buttons are shown but switched off by the preview.
export function previewPagingState(pages: readonly FormPage[], index: number, reviewStep: boolean, submitLabel = "Submit"): PagingState {
  const page = pages[index];
  const last = index === pages.length - 1;
  const total = pages.length + (reviewStep ? 1 : 0);
  const primary = !last ? "continue" : reviewStep ? "review" : "submit";
  return {
    mode: "page",
    pageKey: page?.key ?? null,
    title: page?.title ?? null,
    position: index + 1,
    total,
    percent: Math.round(((index + 1) / total) * 100),
    hasBack: index > 0,
    backHref: null,
    primary,
    primaryLabel: primary === "continue" ? "Continue" : primary === "review" ? "Review answers" : submitLabel,
    stopped: false,
    pageKeys: (page?.fields ?? []).filter((field) => !isStaticField(field.type)).map((field) => field.key),
    known: {},
    reviewTitle: "Review and submit",
    reviewIntro: null,
    submitLabel,
  };
}
