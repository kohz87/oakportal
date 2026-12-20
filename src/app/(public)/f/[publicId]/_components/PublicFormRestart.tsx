export interface PublicFormRestartProps {
  href: string;
}

// Shown when this browser's own carried answers were filled in on opening the form: a person on a shared computer can clear them.
export function PublicFormRestart({ href }: PublicFormRestartProps) {
  return (
    <p className="foot-note" role="status">
      We kept the answers you gave earlier in this browser. <a href={href}>Start again</a>
    </p>
  );
}
