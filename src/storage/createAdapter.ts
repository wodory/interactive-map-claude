import type { StorageAdapter } from './StorageAdapter'
import { LocalStorageAdapter } from './LocalStorageAdapter'

/**
 * Factory function to create the appropriate StorageAdapter
 * based on the STORAGE_ADAPTER environment variable.
 *
 * - "local" (default): uses localStorage
 * - "postgres": dynamically imports postgres.js and creates PostgresStorageAdapter
 */
export async function createAdapter(): Promise<StorageAdapter> {
  const adapterType = (typeof process !== 'undefined' && process.env?.STORAGE_ADAPTER) || 'local'

  if (adapterType === 'postgres') {
    const [{ default: postgresLib }, { PostgresStorageAdapter }, { loadPostgresConfig, configToConnectionUrl }, { runMigrations }] =
      await Promise.all([
        import('postgres'),
        import('./PostgresStorageAdapter'),
        import('./postgres-config'),
        import('./runMigrations'),
      ])

    const config = loadPostgresConfig()
    const connectionUrl = configToConnectionUrl(config)
    const sql = postgresLib(connectionUrl)

    try {
      await runMigrations(sql)
    } catch (err) {
      await sql.end()
      throw new Error(`PostgreSQL 연결/마이그레이션 실패: ${err instanceof Error ? err.message : err}`)
    }

    return new PostgresStorageAdapter(sql)
  }

  return new LocalStorageAdapter()
}
