import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const pgUrl = process.env.DATABASE_URL;
if (process.env.RENDER && !pgUrl)
  throw Error("Set DATABASE_URL on Render before deploying.");
let pool, sqlite;
if (pgUrl) {
  pool = new pg.Pool({
    connectionString: pgUrl,
    max: 5,
    connectionTimeoutMillis: 15000,
  });
  pool.on("error", (err) =>
    console.error("Idle database connection failed:", err.code),
  );
} else {
  const { DatabaseSync } = await import("node:sqlite");
  const dir = resolve(process.env.DATA_DIR || "data");
  mkdirSync(dir, { recursive: true });
  sqlite = new DatabaseSync(resolve(dir, "portfolio.sqlite"));
}

function accessor(client) {
  return async (sql, params = []) => {
    if (pool) {
      let n = 0;
      const result = await client.query(
        sql.replace(/\?/g, () => "$" + ++n),
        params,
      );
      return result.rows;
    }
    return sqlite.prepare(sql).all(...params);
  };
}
export const query = accessor(pool);
let queue = Promise.resolve();
export async function write(fn, connectionPool = pool) {
  if (pool) {
    const client = await connectionPool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(275341,1)");
      const result = await fn(accessor(client));
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
  const task = queue.then(async () => {
    sqlite.exec("BEGIN IMMEDIATE");
    try {
      const result = await fn(query);
      sqlite.exec("COMMIT");
      return result;
    } catch (err) {
      sqlite.exec("ROLLBACK");
      throw err;
    }
  });
  queue = task.catch(() => {});
  return task;
}
const migrationPool =
  pgUrl && process.env.DATABASE_URL_UNPOOLED
    ? new pg.Pool({
        connectionString: process.env.DATABASE_URL_UNPOOLED,
        max: 1,
        connectionTimeoutMillis: 15000,
      })
    : null;
try {
  await write(async (q) => {
    await q(
      "CREATE TABLE IF NOT EXISTS projects(url TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,created BIGINT NOT NULL)",
    );
    await q(
      "CREATE UNIQUE INDEX IF NOT EXISTS portfolio_repo_ci ON projects(lower(url))",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS card_edits(id TEXT PRIMARY KEY,fields TEXT NOT NULL)",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS card_images(id TEXT PRIMARY KEY,bytes " +
        (pool ? "BYTEA" : "BLOB") +
        " NOT NULL,mime TEXT NOT NULL)",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS site_settings(name TEXT PRIMARY KEY,value TEXT NOT NULL)",
    );
  }, migrationPool || pool);
} finally {
  if (migrationPool) await migrationPool.end();
}
