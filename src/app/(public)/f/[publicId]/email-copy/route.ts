import { runFormPost } from "@/server/forms/public/run-form-post";
import { handleEmailCopyPost } from "@/server/forms/public/receipt/handle-email-copy-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// "Email me a copy" from the confirmation page. Plain form post (no script needed), answered with a redirect back to the page with a notice.
// The same checks as the other public posts run first (see run-form-post).
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleEmailCopyPost, "post", { fromConfirmation: true });
}
