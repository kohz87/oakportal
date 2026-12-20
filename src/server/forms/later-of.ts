// The later of two dates. A draft save renews its life with it, so a later date that staff gave is never cut back.
export function laterOf(current: Date, renewed: Date): Date {
  return current.getTime() > renewed.getTime() ? current : renewed;
}
