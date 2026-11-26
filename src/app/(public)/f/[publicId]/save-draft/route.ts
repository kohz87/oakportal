import { handleSaveDraftPost } from "@/server/forms/public/handle-save-draft-post";
import { runFormPost } from "@/server/forms/public/run-form-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// Save and continue later. Plain multipart post from the public form page. Answers 303 back to the page with a notice code only.
// This route is outside the middleware matcher, so the server action check is made here too.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleSaveDraftPost);
}
