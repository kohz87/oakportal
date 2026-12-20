import { AuthCard } from "@/components/auth/AuthCard";
import type { PublicFormFrame } from "../_lib/form-page-state";
import { publicFormBrandOf } from "./public-form-brand-of";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";

/** A closed form carries its logo choice and public id; a link that does not work names no firm and shows the Oakportal mark. */
export type PublicFormStateCardProps =
  | { kind: "closed"; title: string; frame: PublicFormFrame; publicId: string }
  | { kind: "link-invalid"; title: string };

// Shown when a form is not taking answers, or a personal link is no longer open. Says nothing about staff.
export function PublicFormStateCard(props: PublicFormStateCardProps) {
  if (props.kind === "link-invalid") {
    return (
      <AuthCard title={DEAD_LINK_TITLE} subtitle={DEAD_LINK_TEXT} />
    );
  }
  return <AuthCard title={props.title} subtitle="This form is no longer taking answers. Ask the person who sent it if you still need to respond." brand={publicFormBrandOf(props.frame, props.publicId)} />;
}
