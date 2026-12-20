import { handleRemoveFilePost } from "@/server/forms/public/handle-remove-file-post";
import { runFormPost } from "@/server/forms/public/run-form-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// Remove one kept file from a draft. Plain multipart post from the public form page; answers 303 back to the page with a notice
// code only. Like the upload route, it is checked here as well as in the middleware, so a server action cannot reach it.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleRemoveFilePost);
}
