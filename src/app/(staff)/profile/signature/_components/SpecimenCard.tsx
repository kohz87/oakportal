import { Card } from "@/components/ui";
import type { SpecimenKind } from "@/server/profile/schemas";
import { RemoveSpecimenForm } from "./RemoveSpecimenForm";
import { SpecimenEditor } from "./SpecimenEditor";

export interface SpecimenCardProps {
  kind: SpecimenKind;
  title: string;
  /** The saved image as a PNG data URL, or null when none is saved. */
  image: string | null;
  width: number;
  height: number;
}

// One specimen: the saved image (or a note that none is saved), a remove button, and the pad to replace it.
export function SpecimenCard({ kind, title, image, width, height }: SpecimenCardProps) {
  return (
    <Card title={title} subtitle={image ? "Saved. Draw or upload a new one to replace it." : "Not saved yet."}>
      <div className="spec-current">
        {image ? (
          // A data URL of the person's own PNG; next/image has nothing to optimise here.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="spec-img" src={image} alt={"Your saved " + title.toLowerCase()} width={width} height={height} />
        ) : (
          <span className="foot-note">Nothing saved.</span>
        )}
      </div>
      <SpecimenEditor kind={kind} width={width} height={height} label={title.toLowerCase()} />
      {image ? <RemoveSpecimenForm kind={kind} label={title.toLowerCase()} /> : null}
    </Card>
  );
}
