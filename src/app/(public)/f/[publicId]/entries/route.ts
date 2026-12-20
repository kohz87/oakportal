import { handleEntriesPost } from "@/server/forms/public/handle-entries-post";
import { runFormPost } from "@/server/forms/public/run-form-post";

type RouteContext = { params: Promise<{ publicId: string }> };

// Add or remove an entry of a repeating section (it counts against the page-step limit, like Continue). Plain multipart post from the public form page, like save-draft: it answers
// 303 back to the page with a notice code only. Outside the middleware matcher, so the server action check is made here too.
export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { publicId } = await params;
  return runFormPost(request, publicId, handleEntriesPost, "step");
}
