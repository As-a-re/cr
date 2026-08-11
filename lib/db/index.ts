import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const hasDb = Boolean(process.env.DATABASE_URL)

let poolInstance: Pool

if (hasDb) {
  poolInstance = new Pool({
    connectionString: process.env.DATABASE_URL,
  })
  poolInstance.on('error', (err) => {
    console.warn('[AI Studio] Database pool error:', err.message)
  })
} else {
  console.warn('[AI Studio] DATABASE_URL not set — using mock pool')
  const dummyPool = new Pool({ connectionString: 'postgres://localhost:5432/mock' })
  poolInstance = new Proxy(dummyPool, {
    get(target, prop) {
      if (prop === 'query') {
        return async () => ({ rows: [], rowCount: 0, fields: [] })
      }
      if (prop === 'connect') {
        return async () => ({
          query: async () => ({ rows: [], rowCount: 0, fields: [] }),
          release: () => {},
          on: () => {},
        })
      }
      if (prop === 'on') {
        return () => {}
      }
      return (target as any)[prop]
    },
  })
}

export const pool = poolInstance
export const db = drizzle(pool, { schema })
