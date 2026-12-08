import { NextResponse } from "next/server";
import { currentSurface } from "@/lib/surface/current-surface";

// The sign-in routes belong to the staff portal only. On the public process they answer 404 here as well as in the middleware, so a changed
// middleware matcher could not let the public process create staff sessions. Null on the staff surface.
export function publicSurfaceRefusal(): NextResponse | null {
  return currentSurface() === "public" ? new NextResponse(null, { status: 404 }) : null;
}
