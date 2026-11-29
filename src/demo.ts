import type { Bindings } from './auth.server'
import { first, type Param } from './pegboard/db'
import { seedWork, type Sample } from './demo/work'
import { seedPlanning } from './demo/planning'
import { seedOperations } from './demo/operations'
import { seedReview } from './demo/review'

const sampleMarker = 'pegboard-sample'
const dayMs = 86_400_000

export async function seedDemo(env: Bindings, { ownerEmail, now }: { ownerEmail: string; now: Date }): Promise<void> {
  const db = env.DB
  const owner = await first<{ id: string; version: number }>(db,
    "SELECT id,version FROM oa_operators WHERE email=? AND role='owner' AND status='active'", ownerEmail)
  if (!owner) throw new Error('Pegboard demo owner does not exist')

  const at = now.getTime()
  const statements: D1PreparedStatement[] = []
  // The marker commits with the data, before Base records that the seeder returned.
  // Concurrent or interrupted starts therefore cannot duplicate work or history.
  const unseeded = 'NOT EXISTS (SELECT 1 FROM rer_demo WHERE name=?)'
  const insert = (table: string, row: Record<string, Param | number[]>, onConflict = '') => {
    const columns = Object.keys(row)
    statements.push(db.prepare(
      `INSERT INTO ${table} (${columns.join(',')}) SELECT ${columns.map(() => '?').join(',')} WHERE ${unseeded} ${onConflict}`).bind(...Object.values(row), sampleMarker))
  }
  const update = (sql: string, ...values: Param[]) => {
    statements.push(db.prepare(`${sql} AND ${unseeded}`).bind(...values, sampleMarker))
  }
  const sample: Sample = {
    insert, update, at, ownerId: owner.id, ownerVersion: owner.version,
    day: offset => new Date(at + offset * dayMs).toISOString().slice(0, 10),
  }

  insert('oa_first_run', { singleton: 1, completed_by: owner.id, completed_at: at }, 'ON CONFLICT(singleton) DO NOTHING')
  update("UPDATE oa_operators SET display_name='Wes Holloway' WHERE id=?", owner.id)
  seedWork(sample)
  seedPlanning(sample)
  await Promise.all([seedOperations(sample), seedReview(sample)])
  insert('rer_demo', { name: sampleMarker, value: now.toISOString() })
  await db.batch(statements)
}
