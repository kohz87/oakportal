// The texts two system roles were first made with. They said the role is limited to assigned companies, which it is not.
const CORRECTED = new Map([
  ["Manage assigned companies and operational workflows", "Manage all companies and operational workflows in this workspace"],
  ["Read and work on assigned companies", "Read and work on all companies in this workspace"],
]);

// What a role says about itself on screen. The stored text of a system role that is still the first, untrue one is shown corrected; any other
// text is shown as it is.
export function roleDescription(role: { isSystem: boolean; description: string }): string {
  return (role.isSystem ? CORRECTED.get(role.description) : undefined) ?? role.description;
}
