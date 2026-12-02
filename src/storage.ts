// Prism Ricochet - Fault-Tolerant Persistence Adapter

import { isLocalePref } from './i18n.ts'
import type {
  GameMode,
  RecordsData,
  SavedRunEnvelope,
  SerializedState,
  StorageBackend,
  UserPrefs
} from './types.ts'
import { isPrismCoreId } from './upgrades.ts'

const SAVE_KEY = 'prism_ricochet_run_v1'
const RECORDS_KEY = 'prism_ricochet_records_v1'
const PREFS_KEY = 'prism_ricochet_prefs_v1'

export interface UpdateRecordsInput {
  mode: GameMode
  dailyKey: string | null
  wave: number
  score: number
  maxCombo: number
  bricksBroken?: number
  runEnded?: boolean
}

export interface StorageAdapter {
  loadRecords(): RecordsData
  updateRecords(input: UpdateRecordsInput): RecordsData
  saveRun(snapshot: SerializedState): boolean
  loadRun(): SavedRunEnvelope | null
  clearRun(): void
  loadPrefs(): UserPrefs
  savePrefs(partial: Partial<UserPrefs>): UserPrefs
}

export function createMemoryStorage(): StorageBackend {
  const map = new Map<string, string>()
  return {
    getItem(k: string): string | null {
      return map.has(k) ? (map.get(k) ?? null) : null
    },
    setItem(k: string, v: string): void {
      map.set(k, String(v))
    },
    removeItem(k: string): void {
      map.delete(k)
    }
  }
}

function resolveDefaultBackend(): StorageBackend {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const probe = '__prism_probe__'
      globalThis.localStorage.setItem(probe, '1')
      globalThis.localStorage.removeItem(probe)
      return globalThis.localStorage
    }
  } catch {
    // Restricted or quota-exceeded environment: gracefully fall back to memory
  }
  return createMemoryStorage()
}

export function createStorageAdapter(backend: StorageBackend = resolveDefaultBackend()): StorageAdapter {
  const fallback = createMemoryStorage()

  function safeRead(key: string): unknown {
    try {
      const raw = backend.getItem(key)
      if (raw == null) return null
      return JSON.parse(raw)
    } catch {
      try {
        const rawFallback = fallback.getItem(key)
        return rawFallback ? JSON.parse(rawFallback) : null
      } catch {
        return null
      }
    }
  }

  function safeWrite(key: string, value: unknown): boolean {
    const encoded = JSON.stringify(value)
    try {
      fallback.setItem(key, encoded)
    } catch {
      // ignore
    }
    try {
      backend.setItem(key, encoded)
      return true
    } catch {
      return false
    }
  }

  function safeRemove(key: string): void {
    try {
      fallback.removeItem(key)
    } catch {
      // ignore
    }
    try {
      backend.removeItem(key)
    } catch {
      // ignore
    }
  }

  function defaultRecords(): RecordsData {
    return {
      version: 1,
      endless: { bestWave: 0, bestScore: 0, bestCombo: 0 },
      daily: {},
      totalRuns: 0,
      totalBricksBroken: 0
    }
  }

  function loadRecords(): RecordsData {
    const data = safeRead(RECORDS_KEY)
    if (!data || typeof data !== 'object') return defaultRecords()
    const raw = data as Record<string, unknown>
    const base = defaultRecords()

    if (raw.endless && typeof raw.endless === 'object') {
      const e = raw.endless as Record<string, unknown>
      base.endless.bestWave = Math.max(0, Number(e.bestWave) || 0)
      base.endless.bestScore = Math.max(0, Number(e.bestScore) || 0)
      base.endless.bestCombo = Math.max(0, Number(e.bestCombo) || 0)
    }

    if (raw.daily && typeof raw.daily === 'object') {
      const entries = Object.entries(raw.daily as Record<string, unknown>).slice(-14)
      for (const [k, v] of entries) {
        if (v && typeof v === 'object') {
          const d = v as Record<string, unknown>
          base.daily[k] = {
            bestWave: Math.max(0, Number(d.bestWave) || 0),
            bestScore: Math.max(0, Number(d.bestScore) || 0),
            bestCombo: Math.max(0, Number(d.bestCombo) || 0)
          }
        }
      }
    }

    base.totalRuns = Math.max(0, Number(raw.totalRuns) || 0)
    base.totalBricksBroken = Math.max(0, Number(raw.totalBricksBroken) || 0)
    return base
  }

  function updateRecords({
    mode,
    dailyKey,
    wave,
    score,
    maxCombo,
    bricksBroken = 0,
    runEnded = false
  }: UpdateRecordsInput): RecordsData {
    const rec = loadRecords()
    if (mode === 'daily' && dailyKey) {
      const prev = rec.daily[dailyKey] ?? { bestWave: 0, bestScore: 0, bestCombo: 0 }
      rec.daily[dailyKey] = {
        bestWave: Math.max(prev.bestWave, wave || 0),
        bestScore: Math.max(prev.bestScore, score || 0),
        bestCombo: Math.max(prev.bestCombo, maxCombo || 0)
      }
    } else {
      rec.endless.bestWave = Math.max(rec.endless.bestWave, wave || 0)
      rec.endless.bestScore = Math.max(rec.endless.bestScore, score || 0)
      rec.endless.bestCombo = Math.max(rec.endless.bestCombo, maxCombo || 0)
    }
    if (runEnded) {
      rec.totalRuns += 1
      rec.totalBricksBroken += Math.max(0, bricksBroken)
    }
    safeWrite(RECORDS_KEY, rec)
    return rec
  }

  function saveRun(snapshot: SerializedState): boolean {
    if (!snapshot || typeof snapshot !== 'object') return false
    return safeWrite(SAVE_KEY, {
      version: 1,
      savedAt: Date.now(),
      snapshot
    })
  }

  function loadRun(): SavedRunEnvelope | null {
    const wrapper = safeRead(SAVE_KEY)
    if (!wrapper || typeof wrapper !== 'object') return null
    const w = wrapper as Record<string, unknown>
    if (w.version !== 1 || !w.snapshot || typeof w.snapshot !== 'object') return null
    const snap = w.snapshot as Record<string, unknown>
    if (typeof snap.wave !== 'number' || !Array.isArray(snap.bricks)) return null
    return {
      savedAt: Number(w.savedAt) || 0,
      snapshot: w.snapshot as SerializedState
    }
  }

  function clearRun(): void {
    safeRemove(SAVE_KEY)
  }

  function loadPrefs(): UserPrefs {
    const data = safeRead(PREFS_KEY)
    const raw = data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
    return {
      muted: Boolean(raw.muted),
      lastCoreId: isPrismCoreId(raw.lastCoreId) ? raw.lastCoreId : 'scatter',
      lastMode: raw.lastMode === 'daily' || raw.lastMode === 'endless' ? raw.lastMode : 'endless',
      locale: isLocalePref(raw.locale) ? raw.locale : 'auto'
    }
  }

  function savePrefs(partial: Partial<UserPrefs>): UserPrefs {
    const prev = loadPrefs()
    const merged: UserPrefs = {
      muted: partial.muted !== undefined ? Boolean(partial.muted) : prev.muted,
      lastCoreId:
        partial.lastCoreId !== undefined && isPrismCoreId(partial.lastCoreId)
          ? partial.lastCoreId
          : prev.lastCoreId,
      lastMode:
        partial.lastMode === 'daily' || partial.lastMode === 'endless'
          ? partial.lastMode
          : prev.lastMode,
      locale: partial.locale !== undefined && isLocalePref(partial.locale) ? partial.locale : prev.locale
    }
    safeWrite(PREFS_KEY, merged)
    return merged
  }

  return {
    loadRecords,
    updateRecords,
    saveRun,
    loadRun,
    clearRun,
    loadPrefs,
    savePrefs
  }
}
