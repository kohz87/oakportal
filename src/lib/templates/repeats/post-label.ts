import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import type { OfficerPost } from "./officer-posts";

// A post in words: "Managing director", "CEO".
export function postLabel(post: OfficerPost): string {
  return post === "ceo" || post === "cfo" ? post.toUpperCase() : formatOfficerRole(post.replaceAll("-", "_"));
}
