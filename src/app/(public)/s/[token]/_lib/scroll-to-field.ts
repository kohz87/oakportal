// Brings a field button to the centre of the screen and focuses it without a second scroll. Motion is off for reduced motion.
export function scrollToField(target: HTMLElement, reducedMotion: boolean): void {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center", inline: "center", behavior: reducedMotion ? "auto" : "smooth" });
}
