import { Button } from "@/components/ui";

export interface PreviewStopProps {
  /** Why there is no PDF. */
  reason: string;
  /** Goes to the place in the text it is about, when it is about one. */
  onShow: (() => void) | null;
}

// Beside the button that would have made a PDF: why it can't, and the way to the place that has to be put right.
export function PreviewStop({ reason, onShow }: PreviewStopProps) {
  return (
    <div role="alert" className="form-error pdf-stop">
      <span>{reason}</span>
      {onShow ? <Button size="sm" onClick={onShow}>Show the place</Button> : null}
    </div>
  );
}
