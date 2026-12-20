import { POST as entriesPost } from "@/app/(public)/f/[publicId]/entries/route";
import { POST as removeFilePost } from "@/app/(public)/f/[publicId]/remove-file/route";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as stepPost } from "@/app/(public)/f/[publicId]/step/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { socketIpHeaders } from "./socket-ip-headers";
import { ipFor } from "./paged-form-ip-for";

// A real multipart post, the way a browser sends it. Each call uses its own address unless one is given.
export type PostRoute = "step" | "submit" | "entries" | "remove-file" | "save-draft";
const HANDLERS = { step: stepPost, submit: submitPost, entries: entriesPost, "remove-file": removeFilePost, "save-draft": saveDraftPost };

export async function postResponse(route: PostRoute, publicId: string, build: (data: FormData) => void, ip: string = ipFor()): Promise<Response> {
  const data = new FormData();
  build(data);
  const encoded = new Response(data);
  const body = await encoded.arrayBuffer();
  const request = new Request("http://forms.test/f/" + publicId + "/" + route, {
    method: "POST",
    headers: { "content-type": encoded.headers.get("content-type") ?? "", "content-length": String(body.byteLength), ...socketIpHeaders(ip) },
    body,
  });
  return HANDLERS[route](request, { params: Promise.resolve({ publicId }) });
}
