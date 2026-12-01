// "Hides in 30 seconds", "Hides in 1 second".
export function hidesInText(secondsLeft: number): string {
  return "Hides in " + secondsLeft + (secondsLeft === 1 ? " second" : " seconds");
}
