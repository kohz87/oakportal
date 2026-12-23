import { Button } from "@/components/ui/Button";

export interface SamePersonProps {
  before: string;
  after: string;
  onSame: () => void;
  onOther: () => void;
}

// Asked when the name of a listed person is changed: only the person who typed it knows whether it is a spelling or somebody else.
export function SamePerson({ before, after, onSame, onOther }: SamePersonProps) {
  return (
    <div>
      <h3>Same person?</h3>
      <p>{(before.trim() ? "“" + before + "”" : "A blank name") + " becomes “" + after.trim() + "”."}</p>
      <Button onClick={onSame}>Same person, name corrected</Button>
      <Button onClick={onOther}>Another person</Button>
      <p className="live-pop-from">For another person the ID number is cleared, and who signs is asked again. Check the other details too.</p>
    </div>
  );
}
