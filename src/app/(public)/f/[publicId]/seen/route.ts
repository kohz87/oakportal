import { handleFormView } from "@/server/forms/public/handle-form-view";

type RouteContext = { params: Promise<{ publicId: string }> };

// Counts a view of the public form: the page loads this as a one-pixel image (no script). Plain GET, no body, so it stays
// inside the middleware matcher like the page.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return handleFormView(request, publicId);
}
