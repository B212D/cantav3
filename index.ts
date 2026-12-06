import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Database client shared by every route handler.
 *
 * Works with a local PostgreSQL instance and with Neon on Vercel:
 * - Neon's Vercel integration exposes the pooled connection string as DATABASE_URL
 *   (POSTGRES_URL is accepted as a fallback for older integrations).
 * - The pool is created lazily so `next build` never needs database credentials.
 * - On Vercel Fluid compute, attachDatabasePool closes idle connections before the
 *   instance is suspended (it is a no-op everywhere else).
 */

export class DatabaseConfigError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Add your Neon connection string in Vercel → Settings → Environment Variables, then redeploy.");
    this.name = "DatabaseConfigError";
  }
}

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

type DatabaseState = { pool: Pool; db: NodePgDatabase };

const globalForDb = globalThis as typeof globalThis & {
  __qslFacileDatabase?: DatabaseState;
};

function createDatabase(): DatabaseState {
  const connectionString = getDatabaseUrl();
  if (!connectionString) throw new DatabaseConfigError();

  const onVercel = Boolean(process.env.VERCEL);
  const pool = new Pool({
    connectionString,
    // Neon's PgBouncer endpoint does the heavy multiplexing; keep per-instance pools small.
    max: onVercel ? 2 : 10,
    idleTimeoutMillis: onVercel ? 5_000 : 30_000,
    // Leaves time for a Neon compute that scaled to zero to wake up.
    connectionTimeoutMillis: 10_000,
  });

  // Neon closes idle connections when its compute suspends. Without this listener the
  // resulting "error" event would crash the Node.js process.
  pool.on("error", (error) => {
    console.error("Idle PostgreSQL client error:", error.message);
  });

  attachDatabasePool(pool);
  return { pool, db: drizzle(pool) };
}

export function getDb(): NodePgDatabase {
  if (!globalForDb.__qslFacileDatabase) {
    globalForDb.__qslFacileDatabase = createDatabase();
  }
  return globalForDb.__qslFacileDatabase.db;
}
