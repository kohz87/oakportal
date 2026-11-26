// Title for proposals written before the intake inbox had titles (agent writes).
export function fallbackIntakeTitle(resource: string): string {
  return resource.charAt(0).toUpperCase() + resource.slice(1) + " change";
}
