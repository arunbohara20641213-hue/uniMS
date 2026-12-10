import { Pool } from "pg";

declare global {
  var uniMSDatabasePool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDatabasePool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for QR attendance.");
  }

  if (!globalThis.uniMSDatabasePool) {
    globalThis.uniMSDatabasePool = new Pool({ connectionString, max: 5 });
  }

  return globalThis.uniMSDatabasePool;
}
