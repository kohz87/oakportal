import type { InfoBlock } from "@/server/forms/public/public-form-view";

export interface PublicFormHeadingProps {
  info: InfoBlock;
}

// A heading that starts a card. Level 1 is h2, level 2 h3, level 3 h4. The title is plain text (React escapes it).
export function PublicFormHeading({ info }: PublicFormHeadingProps) {
  const level = info.level ?? 2;
  const className = "pub-heading pub-heading-" + level;
  const description = info.body?.kind === "text" ? info.body.text : null;
  return (
    <>
      {level === 1 ? <h2 className={className}>{info.title}</h2> : level === 2 ? <h3 className={className}>{info.title}</h3> : <h4 className={className}>{info.title}</h4>}
      {description ? <p className="foot-note">{description}</p> : null}
    </>
  );
}
