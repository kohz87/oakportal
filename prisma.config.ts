import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';
import { assertOakportalDatabaseUrl } from './src/lib/db/assert-oakportal-db';

// Refuse to run any prisma command against another system's database.
assertOakportalDatabaseUrl(process.env.DATABASE_URL);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
