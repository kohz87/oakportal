import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { hasPublicFormLogo } from "@/server/forms/public/has-public-form-logo";
import type { Ctx } from "@/lib/ctx/types";
import type { PublicFormFrame } from "./form-page-state";

// What sits around every page of a public form: the logo (the firm's own, none when the form hides it, else the Oakportal mark)
// and whether the footer shows. Read once per request and given to the form, thank-you and closed pages alike.
export async function loadFormFrame(ctx: Ctx, workspaceId: string, settings: { hideLogo: boolean; hideFooter: boolean }): Promise<PublicFormFrame> {
  const logo = settings.hideLogo ? "none" : (await hasPublicFormLogo(ctx)) ? "firm" : "product";
  return { logo, showFooter: !settings.hideFooter, firmName: (await getWorkspaceFirm(workspaceId)).name };
}
