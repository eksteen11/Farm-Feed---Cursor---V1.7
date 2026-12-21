import type { Position, PositionInput } from './types'

/**
 * Position storage.
 *
 * Kept in the browser for now because there is no positions table in the
 * database yet. The four functions below are the only place storage is
 * touched, so moving to a database table later is a change in this file
 * only.
 */

const STORAGE_KEY = 'farmfeed_positions_v1'

function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

function readAll(): Position[] {
  if (!isBrowser()) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as Position[]
  } catch {
    return []
  }
}

function writeAll(positions: Position[]): void {
  if (!isBrowser()) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
}

export function listPositions(): Position[] {
  return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function createPosition(input: PositionInput): Position {
  const now = new Date().toISOString()
  const position: Position = {
    ...input,
    id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  }
  writeAll([position, ...readAll()])
  return position
}

export function updatePosition(id: string, input: PositionInput): Position | null {
  const positions = readAll()
  const index = positions.findIndex((position) => position.id === id)
  const existing = positions[index]
  if (index === -1 || !existing) return null

  const updated: Position = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  }
  positions[index] = updated
  writeAll(positions)
  return updated
}

export function deletePosition(id: string): boolean {
  const positions = readAll()
  const remaining = positions.filter((position) => position.id !== id)
  if (remaining.length === positions.length) return false
  writeAll(remaining)
  return true
}
