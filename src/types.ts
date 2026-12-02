// Prism Ricochet - Strict TypeScript Domain Types

import type { I18nKey, I18nParams } from './i18n.ts'

export type Locale = 'zh' | 'en' | 'ja'
export type LocalePref = 'auto' | Locale

export type BrickType = 'square' | 'triangle' | 'hex' | 'diamond' | 'orb' | 'relic_core'
export type TriOrientation = 'tl' | 'tr' | 'bl' | 'br'
export type GameMode = 'endless' | 'daily'
export type GamePhase = 'menu' | 'aiming' | 'firing' | 'resolving' | 'upgrade' | 'gameover'
export type ArchetypeId = 'split' | 'laser' | 'blast' | 'frost' | 'ballistics'
export type PrismCoreId = 'scatter' | 'beam' | 'nova'
export type SpeedMultiplier = 1 | 2 | 4
export type UpgradeReason = 'wave' | 'relic_core'

export interface Vec2 {
  x: number
  y: number
}

export interface CellRect {
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
}

export interface ArchetypeMeta {
  id: ArchetypeId
  nameKey: I18nKey
  color: string
}

export interface PrismCoreDef {
  id: PrismCoreId
  nameKey: I18nKey
  taglineKey: I18nKey
  descriptionKey: I18nKey
  archetype: ArchetypeId
  color: string
  startingBalls: number
  startingDamage: number
  startingShields: number
  startingRelics: Record<string, number>
}

export interface UpgradeDef {
  id: string
  nameKey: I18nKey
  summaryKey: I18nKey
  archetype: ArchetypeId
  maxStacks: number
  weight: number
  icon: string
}

export interface BuildStats {
  baseDamage: number
  splitChance: number
  diamondBonusSpawns: number
  miniDamageMult: number
  echoEvery: number
  firstLaserCount: number
  verticalLaserEvery: number
  laserDamageMult: number
  laserVulnerable: boolean
  novaDamage: number
  burnDamage: number
  chainDetonate: number
  freezeChance: number
  brittleMult: number
  gravityEvery: number
  critChance: number
  critMult: number
}

export interface Brick {
  id: number
  col: number
  row: number
  type: BrickType
  hp: number
  maxHp: number
  orientation: TriOrientation | null
  frozen: boolean
  burning: boolean
  vulnerable: boolean
  hitFlash: number
}

export interface Ball {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  isMain: boolean
  volleyIndex: number
  usedFirstLaser: boolean
  bouncesLeft: number
  damageMult: number
  lowVyBounces: number
  age: number
  recalling: boolean
  diamondCooldowns: Record<number, number>
  trail: Vec2[]
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

export interface LaserBeam {
  orientation: 'h' | 'v'
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  life: number
  maxLife: number
}

export interface Shockwave {
  x: number
  y: number
  radius: number
  maxRadius: number
  color: string
  life: number
  maxLife: number
}

export interface FloatingText {
  x: number
  y: number
  vy: number
  text: string
  textKey?: I18nKey
  textParams?: I18nParams
  color: string
  scale: number
  life: number
  maxLife: number
}

export interface VisualEffects {
  particles: Particle[]
  lasers: LaserBeam[]
  shockwaves: Shockwave[]
  floatingTexts: FloatingText[]
  shake: number
  shieldFlash: number
}

export type GameEvent =
  | { type: 'fire'; count: number }
  | { type: 'recall' }
  | { type: 'hit'; combo: number; crit: boolean; brickType: BrickType }
  | { type: 'shatter'; brickType: BrickType; combo: number }
  | { type: 'laser'; orientation: 'h' | 'v' }
  | { type: 'nova' }
  | { type: 'freeze' }
  | { type: 'orb' }
  | { type: 'prism_split' }
  | { type: 'deflect' }
  | { type: 'shield_save' }
  | { type: 'upgrade_ready'; reason: UpgradeReason }
  | { type: 'upgrade_picked'; upgradeId: string }
  | { type: 'turn_ready'; wave: number }
  | { type: 'gameover'; wave: number; score: number }

export interface GameState {
  version: 1
  mode: GameMode
  dailyKey: string | null
  coreId: PrismCoreId
  seed: number
  rngState: number
  phase: GamePhase
  wave: number
  score: number
  bricksBroken: number
  ballCount: number
  baseDamage: number
  shields: number
  relics: Record<string, number>
  launchX: number
  nextLaunchX: number | null
  speedMultiplier: SpeedMultiplier
  aiming: boolean
  aimAngle: number
  aimCancelled: boolean
  balls: Ball[]
  ballsToLaunch: number
  launchTimer: number
  launchAngle: number
  launchedCount: number
  pendingBallGain: number
  pendingBonusUpgrade: number
  turnCombo: number
  maxCombo: number
  turnHitCount: number
  totalHitCount: number
  nextEntityId: number
  bricks: Brick[]
  upgradeChoices: string[]
  upgradeReason: UpgradeReason
  effects: VisualEffects
  events: GameEvent[]
}

export interface SerializedBrick {
  id: number
  col: number
  row: number
  type: BrickType
  hp: number
  maxHp: number
  orientation: TriOrientation | null
  frozen: boolean
  burning: boolean
  vulnerable: boolean
}

export interface SerializedState {
  version: 1
  mode: GameMode
  dailyKey: string | null
  coreId: PrismCoreId
  seed: number
  rngState: number
  phase: GamePhase
  wave: number
  score: number
  bricksBroken: number
  ballCount: number
  baseDamage: number
  shields: number
  relics: Record<string, number>
  launchX: number
  speedMultiplier: SpeedMultiplier
  maxCombo: number
  totalHitCount: number
  pendingBonusUpgrade: number
  nextEntityId: number
  upgradeChoices: string[]
  upgradeReason: UpgradeReason
  bricks: SerializedBrick[]
}

export interface ModeRecord {
  bestWave: number
  bestScore: number
  bestCombo: number
}

export interface RecordsData {
  version: 1
  endless: ModeRecord
  daily: Record<string, ModeRecord>
  totalRuns: number
  totalBricksBroken: number
}

export interface UserPrefs {
  muted: boolean
  lastCoreId: PrismCoreId
  lastMode: GameMode
  locale: LocalePref
}

export interface StorageBackend {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface SavedRunEnvelope {
  savedAt: number
  snapshot: SerializedState
}

export interface AimPreview {
  points: Vec2[]
  reflected: boolean
}

export interface PolygonHit {
  nx: number
  ny: number
  penetration: number
  hitX: number
  hitY: number
}
