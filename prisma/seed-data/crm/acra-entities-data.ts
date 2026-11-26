import { COMPANY_SEEDS } from "./companies-data";
import { clientRow } from "./acra-client-row";
import { ACRA_NON_CLIENT_ROWS } from "./acra-non-client-rows";
import type { AcraEntitySeed } from "./acra-entity-seed";

export type { AcraEntitySeed };

export const ACRA_DATA_AS_OF = "2026-11-20";

// 20 rows: the 11 seeded client companies first, then 9 made-up companies that are not clients. The UENs are unique.
export const ACRA_ENTITY_SEEDS: AcraEntitySeed[] = [...COMPANY_SEEDS.map(clientRow), ...ACRA_NON_CLIENT_ROWS];
