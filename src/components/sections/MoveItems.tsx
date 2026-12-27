export interface MoveItemsProps {
  first: boolean;
  last: boolean;
  /** Closes the menu they stand in. */
  close: () => void;
  onStep: (by: -1 | 1) => void;
}

// Move up and Move down in the menu of a row. The one that leads nowhere stays, so the menu reads the same on every row.
export function MoveItems({ first, last, close, onStep }: MoveItemsProps) {
  return ([[-1, "Move up", first], [1, "Move down", last]] as const).map(([by, words, isEnd]) => (
    <button
      key={words}
      type="button"
      aria-disabled={isEnd}
      onClick={() => {
        if (isEnd) return;
        close();
        onStep(by);
      }}
    >
      {words}
    </button>
  ));
}
