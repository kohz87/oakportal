export interface CompleteStageNotesProps {
  /** Checklist items still not ticked on the stage being completed. */
  unticked: readonly string[];
  /** Completing this stage finishes the task. */
  isLast: boolean;
}

// What the confirmation before completing a stage says: the unticked checklist items, and that the last stage completes the task.
export function CompleteStageNotes({ unticked, isLast }: CompleteStageNotesProps) {
  return (
    <>
      {unticked.length > 0 ? (
        <>
          <p>{unticked.length === 1 ? "This checklist item is not ticked yet:" : "These checklist items are not ticked yet:"}</p>
          <ul>
            {unticked.map((label, index) => (
              <li key={index + label}>{label}</li>
            ))}
          </ul>
        </>
      ) : null}
      {isLast ? <p>This completes the task. It moves out of the open list and no more stages are waiting.</p> : null}
    </>
  );
}
