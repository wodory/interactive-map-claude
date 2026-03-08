import type postgres from 'postgres'

const MIGRATIONS: { version: number; name: string; sql: string }[] = [
  {
    version: 1,
    name: '001_create_feed_items',
    sql: `
      CREATE TABLE IF NOT EXISTS feed_items (
        id         TEXT PRIMARY KEY,
        title      TEXT NOT NULL DEFAULT '',
        excerpt    TEXT NOT NULL DEFAULT '',
        content    TEXT NOT NULL DEFAULT '',
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_feed_items_created_at ON feed_items (created_at DESC);
    `,
  },
]

export async function runMigrations(sql: postgres.Sql): Promise<void> {
  // Create schema_migrations tracking table
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version  INTEGER PRIMARY KEY,
      name     TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `

  // Get already-applied versions
  const applied = await sql<{ version: number }[]>`
    SELECT version FROM schema_migrations ORDER BY version
  `
  const appliedSet = new Set(applied.map((r) => r.version))

  // Apply pending migrations in order
  for (const migration of MIGRATIONS) {
    if (appliedSet.has(migration.version)) continue

    await sql.begin(async (tx) => {
      await tx.unsafe(migration.sql)
      await tx.unsafe(
        'INSERT INTO schema_migrations (version, name) VALUES ($1, $2)',
        [migration.version, migration.name],
      )
    })
  }
}
