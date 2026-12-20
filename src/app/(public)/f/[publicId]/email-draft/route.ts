import { handleEmailDraftPost } from "@/server/forms/public/handle-email-draft-post";
import { runFormPost } from "@/server/forms/public/run-form-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// "Email me this link" from the saved-draft card. A plain post from the public page; answers 303 back to the page with a
// notice code only. The shared form-post limits apply, then the draft's own limits (3 per draft, 30 per form, per hour).
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleEmailDraftPost);
}
