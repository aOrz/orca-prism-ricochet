// Prism Ricochet - Core Constants & Seeded PRNG (100% Original)

import type {
  ArchetypeMeta,
  BrickType,
  CellRect,
  GameMode,
  GamePhase,
  TriOrientation
} from './types.ts'

export const BOARD_W = 360
export const BOARD_H = 516

export const GRID_COLS = 7
export const GRID_ROWS = 9 // Row 0..7 playable; reaching Row 8 (DANGER_ROW) triggers shield or game over
export const DANGER_ROW = GRID_ROWS - 1
export const WARN_ROW = GRID_ROWS - 2

export const BOARD_PAD_X = 10
export const BOARD_TOP = 16
export const CELL_GAP = 5
export const CELL_W = (BOARD_W - BOARD_PAD_X * 2 - CELL_GAP * (GRID_COLS - 1)) / GRID_COLS
export const CELL_H = 44

export const DANGER_LINE_Y = BOARD_TOP + DANGER_ROW * (CELL_H + CELL_GAP) - 2
export const LAUNCH_Y = BOARD_H - 22
export const LAUNCH_MIN_X = 24
export const LAUNCH_MAX_X = BOARD_W - 24

export const BALL_RADIUS = 5.5
export const MINI_BALL_RADIUS = 4.2
export const BALL_SPEED = 560 // logical units per second
export const LAUNCH_INTERVAL = 0.068 // seconds between consecutive balls in a volley
export const MAX_SUBSTEP_DIST = BALL_RADIUS * 0.45

// Aim constraints: at least 10 deg above horizontal so player cannot shoot purely sideways
export const MIN_AIM_ANGLE = -Math.PI + 0.175
export const MAX_AIM_ANGLE = -0.175
export const CANCEL_AIM_MARGIN = 18

// Anti-stuck horizontal bounce guard
export const STUCK_VY_RATIO = 0.145
export const STUCK_BOUNCE_LIMIT = 3
export const STUCK_DEFLECT_ANGLE = 0.24 // ~13.7 deg downward deflection
export const BALL_MAX_LIFETIME = 28 // hard safety cap in sim seconds

export const UPGRADE_WAVE_INTERVAL = 3

export const BRICK_TYPES: Record<
  'SQUARE' | 'TRIANGLE' | 'HEX' | 'DIAMOND' | 'ORB' | 'RELIC_CORE',
  BrickType
> = {
  SQUARE: 'square',
  TRIANGLE: 'triangle',
  HEX: 'hex',
  DIAMOND: 'diamond',
  ORB: 'orb',
  RELIC_CORE: 'relic_core'
}

export const ALL_BRICK_TYPES: readonly BrickType[] = [
  'square',
  'triangle',
  'hex',
  'diamond',
  'orb',
  'relic_core'
]

export const TRI_ORIENTATIONS: readonly TriOrientation[] = ['tl', 'tr', 'bl', 'br']

export const GAME_MODES: Record<'ENDLESS' | 'DAILY', GameMode> = {
  ENDLESS: 'endless',
  DAILY: 'daily'
}

export const STATES: Record<
  'MENU' | 'AIMING' | 'FIRING' | 'RESOLVING' | 'UPGRADE' | 'GAMEOVER',
  GamePhase
> = {
  MENU: 'menu',
  AIMING: 'aiming',
  FIRING: 'firing',
  RESOLVING: 'resolving',
  UPGRADE: 'upgrade',
  GAMEOVER: 'gameover'
}

export const ARCHETYPES: Record<
  'SPLIT' | 'LASER' | 'BLAST' | 'FROST' | 'BALLISTICS',
  ArchetypeMeta
> = {
  SPLIT: { id: 'split', nameKey: 'archetype.split', color: '#38bdf8' },
  LASER: { id: 'laser', nameKey: 'archetype.laser', color: '#f472b6' },
  BLAST: { id: 'blast', nameKey: 'archetype.blast', color: '#fb923c' },
  FROST: { id: 'frost', nameKey: 'archetype.frost', color: '#67e8f9' },
  BALLISTICS: { id: 'ballistics', nameKey: 'archetype.ballistics', color: '#a78bfa' }
}

export function cellRect(col: number, row: number): CellRect {
  const x = BOARD_PAD_X + col * (CELL_W + CELL_GAP)
  const y = BOARD_TOP + row * (CELL_H + CELL_GAP)
  return {
    x,
    y,
    w: CELL_W,
    h: CELL_H,
    cx: x + CELL_W * 0.5,
    cy: y + CELL_H * 0.5
  }
}

export function hashStringToSeed(str: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function getDailyDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Deterministic Mulberry32 PRNG whose internal uint32 state is trivially serializable
export function nextRand(rngState: number): { state: number; value: number } {
  let t = (rngState + 0x6d2b79f5) >>> 0
  const nextState = t
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  return { state: nextState, value }
}
