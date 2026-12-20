import { buildFormDraftCookie } from "@/server/forms/public/build-form-draft-cookie";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { seeOther } from "@/server/forms/public/see-other";
import { formPagePath } from "@/server/forms/public/form-page-path";

type RouteContext = { params: Promise<{ publicId: string }> };

// "Start again": forgets the draft this browser was carrying and opens the form's first page. Changes nothing stored.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const found = await resolveFormByPublicId((await params).publicId);
  if (!found) return new Response("Not found", { status: 404 });
  const publicId = found.publicId;
  const link = new URL(request.url).searchParams.get("link");
  return seeOther(formPagePath(publicId, link ? { link, stepped: true } : { stepped: true }), buildFormDraftCookie(publicId, null));
}
