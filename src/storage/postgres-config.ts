export interface PostgresConfig {
  host: string
  port: number
  database: string
  username: string
  password: string
  ssl: boolean
}

/**
 * Load PostgreSQL config from environment variables.
 * Supports DATABASE_URL or individual PG_* variables.
 */
export function loadPostgresConfig(): PostgresConfig {
  const databaseUrl = process.env.DATABASE_URL

  if (databaseUrl) {
    return parseConnectionUrl(databaseUrl)
  }

  return {
    host: process.env.PG_HOST ?? 'localhost',
    port: Number(process.env.PG_PORT ?? 5432),
    database: process.env.PG_DATABASE ?? 'storytelling_map',
    username: process.env.PG_USERNAME ?? 'postgres',
    password: process.env.PG_PASSWORD ?? '',
    ssl: process.env.PG_SSL === 'true',
  }
}

function parseConnectionUrl(url: string): PostgresConfig {
  const parsed = new URL(url)
  return {
    host: parsed.hostname || 'localhost',
    port: Number(parsed.port) || 5432,
    database: parsed.pathname.replace(/^\//, '') || 'storytelling_map',
    username: decodeURIComponent(parsed.username) || 'postgres',
    password: decodeURIComponent(parsed.password) || '',
    ssl: parsed.searchParams.get('sslmode') === 'require' || parsed.searchParams.get('ssl') === 'true',
  }
}

export function configToConnectionUrl(config: PostgresConfig): string {
  const { host, port, database, username, password, ssl } = config
  const encodedUser = encodeURIComponent(username)
  const auth = password ? `${encodedUser}:${encodeURIComponent(password)}` : encodedUser
  const params = ssl ? '?sslmode=require' : ''
  return `postgres://${auth}@${host}:${port}/${database}${params}`
}
