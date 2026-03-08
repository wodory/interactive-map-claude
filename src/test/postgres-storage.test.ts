import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PostgresStorageAdapter } from '../storage/PostgresStorageAdapter'
import type { FeedItem } from '../types/feed'
import type postgres from 'postgres'

function makeFeedItem(overrides: Partial<FeedItem> = {}): FeedItem {
  return {
    id: 'test-1',
    title: 'Test Title',
    excerpt: 'Test excerpt',
    content: '{"type":"doc","content":[]}',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    ...overrides,
  }
}

function makeRow(item: FeedItem) {
  return {
    id: item.id,
    title: item.title,
    excerpt: item.excerpt,
    content: item.content,
    created_at: String(item.createdAt),
    updated_at: String(item.updatedAt),
  }
}

// Create a mock postgres.Sql tagged template function
function createMockSql() {
  const results: Record<string, unknown[]> = {}
  let callIndex = 0
  const endFn = vi.fn(() => Promise.resolve())

  const fn = vi.fn((_strings: TemplateStringsArray, ..._values: unknown[]) => {
    const result = results[`call_${callIndex}`] ?? []
    callIndex++
    return Promise.resolve(result)
  })

  // Attach end method to the function
  const mockSql = Object.assign(fn, { end: endFn }) as unknown as postgres.Sql

  return {
    sql: mockSql,
    endFn,
    setResults(index: number, data: unknown[]) {
      results[`call_${index}`] = data
    },
    resetCallIndex() {
      callIndex = 0
    },
    getCallArgs() {
      return fn.mock.calls
    },
  }
}

describe('PostgresStorageAdapter', () => {
  let mock: ReturnType<typeof createMockSql>
  let adapter: PostgresStorageAdapter

  beforeEach(() => {
    mock = createMockSql()
    adapter = new PostgresStorageAdapter(mock.sql)
  })

  it('getAll returns mapped FeedItems', async () => {
    const item = makeFeedItem()
    mock.setResults(0, [makeRow(item)])

    const result = await adapter.getAll()
    expect(result).toEqual([item])
  })

  it('getAll returns empty array when no rows', async () => {
    mock.setResults(0, [])
    const result = await adapter.getAll()
    expect(result).toEqual([])
  })

  it('getById returns item when found', async () => {
    const item = makeFeedItem({ id: 'abc' })
    mock.setResults(0, [makeRow(item)])

    const result = await adapter.getById('abc')
    expect(result).toEqual(item)
  })

  it('getById returns null when not found', async () => {
    mock.setResults(0, [])
    const result = await adapter.getById('nonexistent')
    expect(result).toBeNull()
  })

  it('save calls sql with item values', async () => {
    const item = makeFeedItem({ id: 'save-1', title: 'Saved' })
    await adapter.save(item)
    const calls = mock.getCallArgs()
    expect(calls.length).toBe(1)
  })

  it('delete calls sql with id', async () => {
    await adapter.delete('del-1')
    const calls = mock.getCallArgs()
    expect(calls.length).toBe(1)
  })

  it('close calls sql.end()', async () => {
    await adapter.close()
    expect(mock.endFn).toHaveBeenCalled()
  })

  it('correctly converts BIGINT string to number', async () => {
    const row = {
      id: 'big',
      title: 'Big',
      excerpt: '',
      content: '',
      created_at: '9007199254740991',
      updated_at: '9007199254740991',
    }
    mock.setResults(0, [row])

    const result = await adapter.getAll()
    expect(result[0].createdAt).toBe(9007199254740991)
    expect(typeof result[0].createdAt).toBe('number')
  })
})

describe('postgres-config', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('loads config from individual env vars', async () => {
    process.env.PG_HOST = 'myhost'
    process.env.PG_PORT = '5433'
    process.env.PG_DATABASE = 'mydb'
    process.env.PG_USERNAME = 'myuser'
    process.env.PG_PASSWORD = 'mypass'
    process.env.PG_SSL = 'true'
    delete process.env.DATABASE_URL

    const { loadPostgresConfig } = await import('../storage/postgres-config')
    const config = loadPostgresConfig()

    expect(config).toEqual({
      host: 'myhost',
      port: 5433,
      database: 'mydb',
      username: 'myuser',
      password: 'mypass',
      ssl: true,
    })
  })

  it('loads config from DATABASE_URL', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass%40word@db.example.com:5433/mydb?sslmode=require'

    const { loadPostgresConfig } = await import('../storage/postgres-config')
    const config = loadPostgresConfig()

    expect(config.host).toBe('db.example.com')
    expect(config.port).toBe(5433)
    expect(config.database).toBe('mydb')
    expect(config.username).toBe('user')
    expect(config.password).toBe('pass@word')
    expect(config.ssl).toBe(true)
  })

  it('returns defaults when no env vars set', async () => {
    delete process.env.DATABASE_URL
    delete process.env.PG_HOST
    delete process.env.PG_PORT
    delete process.env.PG_DATABASE
    delete process.env.PG_USERNAME
    delete process.env.PG_PASSWORD
    delete process.env.PG_SSL

    const { loadPostgresConfig } = await import('../storage/postgres-config')
    const config = loadPostgresConfig()

    expect(config.host).toBe('localhost')
    expect(config.port).toBe(5432)
    expect(config.database).toBe('storytelling_map')
  })

  it('configToConnectionUrl builds correct URL', async () => {
    const { configToConnectionUrl } = await import('../storage/postgres-config')
    const url = configToConnectionUrl({
      host: 'localhost',
      port: 5432,
      database: 'test_db',
      username: 'postgres',
      password: 'secret',
      ssl: false,
    })
    expect(url).toBe('postgres://postgres:secret@localhost:5432/test_db')
  })

  it('configToConnectionUrl includes ssl param', async () => {
    const { configToConnectionUrl } = await import('../storage/postgres-config')
    const url = configToConnectionUrl({
      host: 'localhost',
      port: 5432,
      database: 'test_db',
      username: 'postgres',
      password: '',
      ssl: true,
    })
    expect(url).toContain('?sslmode=require')
  })
})

describe('runMigrations', () => {
  it('creates schema_migrations table and runs migrations', async () => {
    const executed: string[] = []

    const mockSql = Object.assign(
      (_strings: TemplateStringsArray, ..._values: unknown[]) => {
        executed.push('query')
        return Promise.resolve([])
      },
      {
        begin: vi.fn(async (fn: (tx: unknown) => Promise<void>) => {
          const tx = Object.assign(
            (_strings: TemplateStringsArray, ..._values: unknown[]) => Promise.resolve([]),
            { unsafe: (_s: string, _p?: unknown[]) => Promise.resolve([]) },
          )
          await fn(tx)
        }),
        end: vi.fn(),
        unsafe: vi.fn(() => Promise.resolve([])),
      },
    ) as unknown as postgres.Sql

    const { runMigrations } = await import('../storage/runMigrations')
    await runMigrations(mockSql)

    // Should have called sql for CREATE TABLE and SELECT
    expect(executed.length).toBeGreaterThanOrEqual(2)
    // begin should have been called for the migration
    expect(mockSql.begin).toHaveBeenCalled()
  })

  it('skips already-applied migrations', async () => {
    const mockSql = Object.assign(
      vi.fn()
        .mockResolvedValueOnce([]) // CREATE TABLE schema_migrations
        .mockResolvedValueOnce([{ version: 1 }]), // SELECT already applied
      {
        begin: vi.fn(),
        end: vi.fn(),
        unsafe: vi.fn(() => Promise.resolve([])),
      },
    ) as unknown as postgres.Sql

    const { runMigrations } = await import('../storage/runMigrations')
    await runMigrations(mockSql)

    // begin should NOT have been called since migration 1 is already applied
    expect(mockSql.begin).not.toHaveBeenCalled()
  })
})
