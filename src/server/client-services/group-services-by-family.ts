export type FamilyServiceRow = {
  id: string;
  companyId: string;
  companyName: string;
  uen: string;
  serviceName: string;
  familyName: string;
  status: string;
};

export type FamilyGroup = { familyName: string; services: FamilyServiceRow[] };

// Services grouped by family name, groups and services in name order.
export function groupServicesByFamily(services: FamilyServiceRow[]): FamilyGroup[] {
  const groups = new Map<string, FamilyServiceRow[]>();
  for (const service of services) groups.set(service.familyName, [...(groups.get(service.familyName) ?? []), service]);
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([familyName, rows]) => ({
      familyName,
      services: [...rows].sort((a, b) => a.companyName.localeCompare(b.companyName) || a.serviceName.localeCompare(b.serviceName)),
    }));
}
