export interface StagedCcListProps {
  people: { name: string; email: string }[];
  /** Takes one person off the staged list. */
  onRemove: (email: string) => void;
}

// The people picked in the Add to CC dialog and not yet Done, so they stay visible while the dialog is open. Nothing is shown when none are picked.
export function StagedCcList({ people, onRemove }: StagedCcListProps) {
  if (people.length === 0) return null;
  return (
    <div className="esg-staged">
      <p className="foot-note">To add ({people.length})</p>
      <div className="list">
        {people.map((person) => (
          <div className="li" key={person.email}>
            <span className="a">
              <b>{person.name}</b>
              <span>{person.email}</span>
            </span>
            <button type="button" className="esg-x" aria-label={"Remove " + person.email + " from the list"} onClick={() => onRemove(person.email)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
