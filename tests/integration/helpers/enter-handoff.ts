import { GET } from "@/app/(public)/s/[token]/enter/route";
import { tokenOf } from "./token-of";

// Opens a hand-off address as the browser would.
export const enterHandoff = (url: string) => GET(new Request(url), { params: Promise.resolve({ token: tokenOf(url) }) });
