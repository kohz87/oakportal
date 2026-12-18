// The keyboard paragraph from Place fields, moved into a closed disclosure so the step stays short.
const LINES = [
  "Enter places the chosen field when the page has focus",
  "Arrow keys move the selected field (Shift for bigger steps)",
  "Delete removes it, Ctrl+D duplicates it",
  "Ctrl+Z undoes, Ctrl+Shift+Z redoes",
  "Esc stops placing",
];

export function KeyboardShortcuts() {
  return (
    <details className="esg-keys">
      <summary>Keyboard shortcuts</summary>
      <ul>
        {LINES.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}
