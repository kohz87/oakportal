import { handleNameCheckPost } from "@/server/forms/name-check/handle-name-check-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// Checks a proposed company name for a public form. The body is read by the handler, which keeps the order of checks.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return handleNameCheckPost(request, publicId);
}
