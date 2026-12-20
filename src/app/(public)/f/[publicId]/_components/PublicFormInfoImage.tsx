import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { infoBlockClasses } from "./info-block-classes";
import { infoBlockPadding } from "./info-block-padding";

export interface PublicFormInfoImageProps {
  info: InfoBlock;
  /** The staff preview: says why an image is missing, instead of showing nothing. */
  preview: boolean;
}

// An image block. Only a secure (https) address reaches here; a missing or refused address shows nothing to the public,
// and a staff note in the preview.
export function PublicFormInfoImage({ info, preview }: PublicFormInfoImageProps) {
  if (info.url === null) {
    return preview ? (
      <p className="foot-note">Staff note: this image address is missing or is not a secure (https) address, so the image is not shown.</p>
    ) : null;
  }
  return (
    <figure className={infoBlockClasses(info, "pub-info-image")} style={infoBlockPadding(info)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- an author-chosen https address, not optimised */}
      <img src={info.url} alt={info.title ?? "Image"} loading="lazy" referrerPolicy="no-referrer" />
      {info.body?.kind === "text" ? <figcaption>{info.body.text}</figcaption> : null}
    </figure>
  );
}
