import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  BALL_RADIUS,
  BALL_SPEED,
  BOARD_W,
  BRICK_TYPES,
  DANGER_ROW,
  GAME_MODES,
  LAUNCH_Y,
  STATES,
  STUCK_VY_RATIO,
  cellRect
} from '../src/constants.ts'
import {
  chooseUpgrade,
  circleVsPolygon,
  computeAimPreview,
  createInitialState,
  cycleSpeedMultiplier,
  deserializeState,
  drainEvents,
  enforceAntiStuck,
  fireVolley,
  getBrickPolygon,
  hasDangerWarning,
  recallBalls,
  resolveTurn,
  serializeState,
  setSpeedMultiplier,
  step,
  updateAimFromPointer
} from '../src/engine.ts'
import { createMemoryStorage, createStorageAdapter } from '../src/storage.ts'
import type { Brick, StorageBackend } from '../src/types.ts'
import { applyUpgradeToState, computeBuildStats } from '../src/upgrades.ts'

function makeBrick(col: number, row: number, overrides: Partial<Brick> = {}): Brick {
  const hp = overrides.hp ?? 10
  return {
    id: overrides.id ?? Math.floor(Math.random() * 100000) + 100,
    col,
    row,
    type: overrides.type ?? BRICK_TYPES.SQUARE,
    hp,
    maxHp: overrides.maxHp ?? hp,
    orientation: overrides.orientation ?? null,
    frozen: Boolean(overrides.frozen),
    burning: Boolean(overrides.burning),
    vulnerable: Boolean(overrides.vulnerable),
    hitFlash: 0
  }
}

describe('Prism Ricochet Core Engine (TypeScript)', () => {
  it('sub-stepping prevents tunneling through bricks even at 4x speed', () => {
    const state = createInitialState({ coreId: 'beam', seed: 42 })
    state.bricks = [makeBrick(3, 4, { hp: 50 })]
    state.ballCount = 1
    state.launchX = cellRect(3, 4).cx
    setSpeedMultiplier(state, 4)

    fireVolley(state, -Math.PI * 0.5)

    let hitDetected = false
    for (let i = 0; i < 12; i++) {
      step(state, 0.05)
      if (state.bricks[0] && state.bricks[0].hp < 50) {
        hitDetected = true
        break
      }
    }

    assert.equal(hitDetected, true)
    assert.ok(state.bricks[0].hp < 50)
  })

  it('right-triangle prism reflects ball cleanly off 45-degree hypotenuse', () => {
    const tri = makeBrick(3, 3, { type: BRICK_TYPES.TRIANGLE, orientation: 'tl', hp: 20 })
    const rect = cellRect(3, 3)
    const verts = getBrickPolygon(tri)

    const hit = circleVsPolygon(rect.cx + 3, rect.cy + 3, BALL_RADIUS, verts)
    assert.ok(hit)
    assert.ok(hit.nx > 0.4 && hit.ny > 0.4)
  })

  it('anti-horizontal stuck guard deflects near-horizontal bouncing ball downward', () => {
    const state = createInitialState({ coreId: 'scatter', seed: 101 })
    state.bricks = []
    state.phase = STATES.FIRING
    state.ballsToLaunch = 0
    state.balls = [
      {
        id: 99,
        x: BOARD_W * 0.5,
        y: 120,
        vx: BALL_SPEED * 0.999,
        vy: -BALL_SPEED * 0.02,
        radius: BALL_RADIUS,
        isMain: true,
        volleyIndex: 0,
        usedFirstLaser: true,
        bouncesLeft: Infinity,
        damageMult: 1,
        lowVyBounces: 0,
        age: 0,
        recalling: false,
        diamondCooldowns: {},
        trail: []
      }
    ]

    let deflected = false
    for (let i = 0; i < 120; i++) {
      step(state, 0.03)
      const evts = drainEvents(state)
      if (evts.some((e) => e.type === 'deflect')) {
        deflected = true
        break
      }
    }

    assert.equal(deflected, true)
    if (state.balls.length > 0) {
      const ball = state.balls[0]
      const speed = Math.hypot(ball.vx, ball.vy)
      assert.ok(ball.vy > speed * STUCK_VY_RATIO)
    }

    const unitBall = { x: 100, y: 100, vx: BALL_SPEED, vy: 5, lowVyBounces: 2 }
    assert.equal(enforceAntiStuck(unitBall, state), true)
    assert.ok(unitBall.vy > 80)
  })

  it('aiming raycast computes first reflection and dragging near bottom cancels aim', () => {
    const state = createInitialState({ coreId: 'scatter', seed: 7 })
    state.bricks = [makeBrick(3, 3, { hp: 10 })]
    state.launchX = 180

    const preview = computeAimPreview(state, -Math.PI * 0.25)
    assert.equal(preview.reflected, true)
    assert.equal(preview.points.length, 3)
    assert.ok(preview.points[1].x > preview.points[0].x)
    assert.ok(preview.points[2].x < preview.points[1].x)

    updateAimFromPointer(state, 220, LAUNCH_Y - 120)
    assert.equal(state.aiming, true)
    assert.equal(state.aimCancelled, false)

    updateAimFromPointer(state, 180, LAUNCH_Y + 5)
    assert.equal(state.aimCancelled, true)
  })

  it('speed multiplier cycles 1x/2x/4x and recall ends turn smoothly', () => {
    const state = createInitialState({ coreId: 'scatter', seed: 9 })
    assert.equal(cycleSpeedMultiplier(state), 2)
    assert.equal(cycleSpeedMultiplier(state), 4)
    assert.equal(cycleSpeedMultiplier(state), 1)

    state.bricks = [makeBrick(0, 1, { hp: 99 })]
    fireVolley(state, -Math.PI * 0.5)
    step(state, 0.05)
    assert.equal(state.phase, STATES.FIRING)
    assert.ok(state.balls.length > 0)

    assert.equal(recallBalls(state), true)
    assert.equal(state.ballsToLaunch, 0)

    for (let i = 0; i < 30 && state.phase === STATES.FIRING; i++) {
      step(state, 0.03)
    }
    assert.equal(state.phase, STATES.AIMING)
    assert.equal(state.wave, 2)
  })

  it('Beam Core horizontal laser damages entire row on first ball hit', () => {
    const state = createInitialState({ coreId: 'beam', seed: 55 })
    const bLeft = makeBrick(1, 3, { hp: 20 })
    const bCenter = makeBrick(3, 3, { hp: 20 })
    const bRight = makeBrick(5, 3, { hp: 20 })
    state.bricks = [bLeft, bCenter, bRight]
    state.ballCount = 1
    state.launchX = cellRect(3, 3).cx

    fireVolley(state, -Math.PI * 0.5)
    for (let i = 0; i < 60 && state.phase === STATES.FIRING; i++) {
      step(state, 0.025)
    }

    assert.ok(bLeft.hp < 20)
    assert.ok(bRight.hp < 20)
  })

  it('Nova Core splash, Thermal Burn, and Cryo Frost mechanics work accurately', () => {
    const sNova = createInitialState({ coreId: 'nova', seed: 12 })
    const center = makeBrick(3, 3, { hp: 1 })
    const neighbor = makeBrick(4, 3, { hp: 20 })
    sNova.bricks = [center, neighbor]
    sNova.ballCount = 1
    sNova.launchX = cellRect(3, 3).cx

    fireVolley(sNova, -Math.PI * 0.5)
    for (let i = 0; i < 60 && sNova.phase === STATES.FIRING; i++) {
      step(sNova, 0.025)
    }
    assert.ok(neighbor.hp < 20)

    const sStatus = createInitialState({ coreId: 'scatter', seed: 19 })
    applyUpgradeToState(sStatus, 'thermal_burn')
    const burnBrick = makeBrick(1, 2, { hp: 10, burning: true })
    const frozenBrick = makeBrick(2, 2, { hp: 10, frozen: true })
    const normalBrick = makeBrick(4, 2, { hp: 10 })
    sStatus.bricks = [burnBrick, frozenBrick, normalBrick]

    resolveTurn(sStatus)

    assert.ok(burnBrick.hp < 10)
    assert.equal(frozenBrick.row, 2)
    assert.equal(frozenBrick.frozen, false)
    assert.equal(normalBrick.row, 3)
  })

  it('Diamond splitter refracts mini-photons and Relic Core grants bonus 3-pick upgrade', () => {
    const state = createInitialState({ coreId: 'scatter', seed: 77 })
    applyUpgradeToState(state, 'diamond_amplify')
    const diamond = makeBrick(3, 5, { type: BRICK_TYPES.DIAMOND, hp: 3 })
    const relicCore = makeBrick(3, 3, { type: BRICK_TYPES.RELIC_CORE, hp: 1 })
    state.bricks = [diamond, relicCore]
    state.ballCount = 1
    state.launchX = cellRect(3, 5).cx

    let sawMiniPhoton = false
    fireVolley(state, -Math.PI * 0.5)
    for (let i = 0; i < 200 && state.phase === STATES.FIRING; i++) {
      step(state, 0.025)
      if (state.balls.some((b) => !b.isMain)) sawMiniPhoton = true
    }

    assert.equal(sawMiniPhoton, true)
    assert.equal(state.phase, STATES.UPGRADE)
    assert.equal(state.upgradeReason, 'relic_core')
    assert.equal(state.upgradeChoices.length, 3)
    assert.equal(new Set(state.upgradeChoices).size, 3)

    const chosen = state.upgradeChoices[0]
    assert.equal(chooseUpgrade(state, chosen), true)
    assert.equal(state.phase, STATES.AIMING)
    assert.ok((state.relics[chosen] ?? 0) >= 1)
  })

  it('Aegis Shield saves from danger-line breach, and 0 shields triggers Game Over', () => {
    const state = createInitialState({ coreId: 'nova', seed: 33 })
    assert.equal(state.shields, 1)
    state.bricks = [makeBrick(3, DANGER_ROW - 1, { hp: 25 })]
    assert.equal(hasDangerWarning(state), true)

    resolveTurn(state)
    assert.equal(state.shields, 0)
    assert.equal(state.phase, STATES.AIMING)
    assert.equal(state.bricks.some((b) => b.row >= DANGER_ROW - 1), false)

    state.bricks = [makeBrick(3, DANGER_ROW - 1, { hp: 25 })]
    resolveTurn(state)
    assert.equal(state.phase, STATES.GAMEOVER)
  })

  it('scheduled 3-wave upgrade triggers after completing Wave 3', () => {
    const state = createInitialState({ coreId: 'scatter', seed: 88 })
    state.bricks = []
    resolveTurn(state)
    assert.equal(state.wave, 2)
    assert.equal(state.phase, STATES.AIMING)

    state.bricks = []
    resolveTurn(state)
    assert.equal(state.wave, 3)
    assert.equal(state.phase, STATES.AIMING)

    state.bricks = []
    resolveTurn(state)
    assert.equal(state.wave, 4)
    assert.equal(state.phase, STATES.UPGRADE)
    assert.equal(state.upgradeChoices.length, 3)
  })

  it('Daily Challenge produces identical starting boards for identical UTC date keys', () => {
    const runA = createInitialState({ mode: GAME_MODES.DAILY, dailyKey: '2026-12-02', coreId: 'beam' })
    const runB = createInitialState({ mode: GAME_MODES.DAILY, dailyKey: '2026-12-02', coreId: 'beam' })
    const runOther = createInitialState({ mode: GAME_MODES.DAILY, dailyKey: '2026-12-03', coreId: 'beam' })

    assert.equal(runA.seed, runB.seed)
    assert.deepEqual(
      runA.bricks.map((b) => [b.col, b.row, b.type, b.hp, b.orientation]),
      runB.bricks.map((b) => [b.col, b.row, b.type, b.hp, b.orientation])
    )
    assert.notEqual(runA.seed, runOther.seed)
  })

  it('serialize/deserialize round-trip and corrupt storage fault tolerance', () => {
    const state = createInitialState({ coreId: 'nova', seed: 515 })
    applyUpgradeToState(state, 'photon_pack')
    applyUpgradeToState(state, 'high_energy')
    state.wave = 7
    state.score = 1420
    state.maxCombo = 44

    const snap = serializeState(state)
    const restored = deserializeState(snap)
    assert.ok(restored)
    assert.equal(restored.wave, 7)
    assert.equal(restored.score, 1420)
    assert.equal(restored.ballCount, state.ballCount)
    assert.equal(restored.baseDamage, state.baseDamage)
    assert.deepEqual(restored.relics, state.relics)
    assert.equal(computeBuildStats(restored).baseDamage, computeBuildStats(state).baseDamage)

    const mem = createMemoryStorage()
    mem.setItem('prism_ricochet_run_v1', '{not valid json')
    mem.setItem('prism_ricochet_records_v1', 'broken')
    const adapter = createStorageAdapter(mem)
    assert.equal(adapter.loadRun(), null)
    assert.equal(adapter.loadRecords().endless.bestWave, 0)

    assert.equal(adapter.saveRun(snap), true)
    const loaded = adapter.loadRun()
    assert.ok(loaded)
    assert.equal(loaded.snapshot.wave, 7)

    const rec = adapter.updateRecords({
      mode: 'endless',
      dailyKey: null,
      wave: 7,
      score: 1420,
      maxCombo: 44,
      runEnded: true
    })
    assert.equal(rec.endless.bestWave, 7)
    assert.equal(rec.endless.bestScore, 1420)
    assert.equal(rec.totalRuns, 1)

    const throwingBackend: StorageBackend = {
      getItem() {
        throw new Error('storage disabled')
      },
      setItem() {
        throw new Error('quota exceeded')
      },
      removeItem() {
        throw new Error('storage disabled')
      }
    }
    const resilient = createStorageAdapter(throwingBackend)
    resilient.saveRun(snap)
    assert.equal(resilient.loadRun()?.snapshot.score, 1420)
  })
})
