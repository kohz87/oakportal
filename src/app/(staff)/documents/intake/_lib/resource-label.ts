// The name of the record an intake item would change, as the detail pill shows it.
export function resourceLabel(resource: string): string {
  const labels: Record<string, string> = {
    companies: "Company profile",
    contacts: "Contact",
    communication: "Communication log",
    billing: "Billing occurrence",
    users: "Team member",
    workspace: "Workspace settings",
    backup: "Backup",
    services: "Client service",
    esigning: "E-signing envelope",
    templates: "Document template",
    partials: "Section",
  };
  return labels[resource] ?? resource.charAt(0).toUpperCase() + resource.slice(1);
}
