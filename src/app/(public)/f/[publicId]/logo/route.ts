import { handleFormLogo } from "@/server/forms/public/handle-form-logo";

type RouteContext = { params: Promise<{ publicId: string }> };

// The workspace logo for a public form page. Read-only and cacheable for a few minutes; no cookie, no form post.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return handleFormLogo(request, publicId);
}
