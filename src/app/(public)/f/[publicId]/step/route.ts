import { handleStepPost } from "@/server/forms/public/handle-step-post";
import { runFormPost } from "@/server/forms/public/run-form-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// Continue or Back on a paged public form. Plain multipart post from the public page; answers 303 back to the page with
// the page to show next. Outside the middleware matcher, so the server action check is made in runFormPost.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleStepPost, "step");
}
