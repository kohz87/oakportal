// What a checked connection string turns into. pg is given exactly these values, never the raw string, so what the
// guard looked at is what the connection uses. Query parameters and PG* environment variables cannot change it.
export interface CheckedPgConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password?: string;
  application_name?: string;
  ssl?: boolean | { rejectUnauthorized: boolean };
}
