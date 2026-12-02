// Prism Ricochet - Typed UI Controller & Main Loop

import { createAudioEngine } from './audio.ts'
import { GAME_MODES, STATES, getDailyDateKey } from './constants.ts'
import {
  cancelAim,
  chooseUpgrade,
  createInitialState,
  cycleSpeedMultiplier,
  deserializeState,
  drainEvents,
  fireVolley,
  hasDangerWarning,
  recallBalls,
  serializeState,
  step,
  updateAimFromPointer
} from './engine.ts'
import { createRenderer } from './renderer.ts'
import { createStorageAdapter } from './storage.ts'
import type { GameMode, GameState, ModeRecord, PrismCoreId } from './types.ts'
import {
  CORE_BY_ID,
  PRISM_CORES,
  UPGRADE_BY_ID,
  computeBuildStats,
  getArchetypeMeta
} from './upgrades.ts'

interface OrcaFrameBridge {
  on?: (event: string, handler: (payload: unknown) => void) => void
}

declare global {
  interface Window {
    orca?: OrcaFrameBridge
    __PRISM_RICOCHET__?: {
      getState: () => GameState
      triggerTestUpgrade: () => void
    }
  }
}

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Missing required element #${id}`)
  return el as T
}

const storage = createStorageAdapter()
const prefs = storage.loadPrefs()
const audio = createAudioEngine({ initialMuted: prefs.muted })

// DOM elements
const canvas = requireEl<HTMLCanvasElement>('game-canvas')
const stageWrap = requireEl<HTMLElement>('stage-wrap')
const hudModeBadge = requireEl<HTMLElement>('hud-mode-badge')
const hudWave = requireEl<HTMLElement>('hud-wave')
const hudScore = requireEl<HTMLElement>('hud-score')
const hudCombo = requireEl<HTMLElement>('hud-combo')
const hudBalls = requireEl<HTMLElement>('hud-balls')
const hudCore = requireEl<HTMLElement>('hud-core')
const hudDmg = requireEl<HTMLElement>('hud-dmg')
const hudShield = requireEl<HTMLElement>('hud-shield')
const hudDanger = requireEl<HTMLElement>('hud-danger')
const hudBest = requireEl<HTMLElement>('hud-best')

const btnSpeed = requireEl<HTMLButtonElement>('btn-speed')
const speedLabel = requireEl<HTMLElement>('speed-label')
const btnRecall = requireEl<HTMLButtonElement>('btn-recall')
const btnBuild = requireEl<HTMLButtonElement>('btn-build')
const relicBadge = requireEl<HTMLElement>('relic-badge')
const btnMute = requireEl<HTMLButtonElement>('btn-mute')
const muteIcon = requireEl<HTMLElement>('mute-icon')
const muteLabel = requireEl<HTMLElement>('mute-label')
const btnMenu = requireEl<HTMLButtonElement>('btn-menu')

const overlayMenu = requireEl<HTMLElement>('overlay-menu')
const btnCloseMenu = requireEl<HTMLButtonElement>('btn-close-menu')
const resumeBox = requireEl<HTMLElement>('resume-box')
const resumeInfo = requireEl<HTMLElement>('resume-info')
const resumeScore = requireEl<HTMLElement>('resume-score')
const btnResume = requireEl<HTMLButtonElement>('btn-resume')
const modeEndlessBtn = requireEl<HTMLButtonElement>('mode-endless')
const modeDailyBtn = requireEl<HTMLButtonElement>('mode-daily')
const recEndless = requireEl<HTMLElement>('rec-endless')
const recDaily = requireEl<HTMLElement>('rec-daily')
const coreListEl = requireEl<HTMLElement>('core-list')
const btnStartNew = requireEl<HTMLButtonElement>('btn-start-new')

const overlayUpgrade = requireEl<HTMLElement>('overlay-upgrade')
const upgradeTitle = requireEl<HTMLElement>('upgrade-title')
const upgradeSubtitle = requireEl<HTMLElement>('upgrade-subtitle')
const upgradeListEl = requireEl<HTMLElement>('upgrade-list')

const overlayBuild = requireEl<HTMLElement>('overlay-build')
const btnCloseBuild = requireEl<HTMLButtonElement>('btn-close-build')
const buildCoreSummary = requireEl<HTMLElement>('build-core-summary')
const buildStatsGrid = requireEl<HTMLElement>('build-stats-grid')
const buildRelicList = requireEl<HTMLElement>('build-relic-list')

const overlayGameover = requireEl<HTMLElement>('overlay-gameover')
const gameoverModeDesc = requireEl<HTMLElement>('gameover-mode-desc')
const gameoverRecordBadge = requireEl<HTMLElement>('gameover-record-badge')
const goWave = requireEl<HTMLElement>('go-wave')
const goScore = requireEl<HTMLElement>('go-score')
const goCombo = requireEl<HTMLElement>('go-combo')
const goBest = requireEl<HTMLElement>('go-best')
const goRelicList = requireEl<HTMLElement>('go-relic-list')
const btnRetry = requireEl<HTMLButtonElement>('btn-retry')
const btnGoMenu = requireEl<HTMLButtonElement>('btn-go-menu')

const renderer = createRenderer(canvas)

let selectedMode: GameMode = prefs.lastMode
let selectedCoreId: PrismCoreId = prefs.lastCoreId
let gameState: GameState = createInitialState({ mode: selectedMode, coreId: selectedCoreId })
let hasActiveRun = false
let activePointerId: number | null = null
let lastSavedSignature = ''

function persistCurrentRun(): void {
  if (!hasActiveRun) return
  if (gameState.phase === STATES.GAMEOVER) {
    storage.clearRun()
    return
  }
  const snap = serializeState(gameState)
  const sig = `${snap.wave}|${snap.score}|${snap.phase}|${snap.bricks.length}|${snap.ballCount}|${Object.values(snap.relics).join(',')}`
  if (sig === lastSavedSignature) return
  lastSavedSignature = sig
  storage.saveRun(snap)
  storage.updateRecords({
    mode: gameState.mode,
    dailyKey: gameState.dailyKey,
    wave: gameState.wave,
    score: gameState.score,
    maxCombo: gameState.maxCombo
  })
}

function getCurrentBestForState(state: GameState): ModeRecord {
  const rec = storage.loadRecords()
  if (state.mode === GAME_MODES.DAILY && state.dailyKey) {
    return rec.daily[state.dailyKey] ?? { bestWave: 0, bestScore: 0, bestCombo: 0 }
  }
  return rec.endless
}

function syncMuteUI(): void {
  const muted = audio.isMuted()
  muteIcon.textContent = muted ? '✕' : '♪'
  muteLabel.textContent = muted ? '已静音' : '音效'
  btnMute.classList.toggle('active', !muted)
}

function syncHUD(): void {
  const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0]
  const isDaily = gameState.mode === GAME_MODES.DAILY
  hudModeBadge.textContent = isDaily
    ? `每日 ${gameState.dailyKey ?? getDailyDateKey()}`
    : '无尽模式'
  hudModeBadge.classList.toggle('daily', isDaily)

  hudWave.textContent = String(gameState.wave)
  hudScore.textContent = String(gameState.score)
  hudCombo.textContent = String(gameState.turnCombo || gameState.maxCombo)
  hudBalls.textContent =
    gameState.phase === STATES.FIRING
      ? `${gameState.ballsToLaunch + gameState.balls.filter((b) => b.isMain).length}/${gameState.ballCount}`
      : String(gameState.ballCount)

  hudCore.textContent = core.name
  hudDmg.textContent = `伤害 ${gameState.baseDamage}`
  hudShield.textContent = `护盾 ${gameState.shields}`

  const danger = hasDangerWarning(gameState)
  hudDanger.hidden = !danger

  const best = getCurrentBestForState(gameState)
  const displayBestWave = Math.max(best.bestWave, gameState.wave)
  hudBest.textContent = `最高 W${displayBestWave}`

  speedLabel.textContent = `${gameState.speedMultiplier}x`
  btnSpeed.classList.toggle('active', gameState.speedMultiplier > 1)

  const firing = gameState.phase === STATES.FIRING
  btnRecall.disabled = !firing
  btnRecall.classList.toggle('recall-ready', firing)

  const relicTotal = Object.values(gameState.relics).reduce((a, b) => a + b, 0)
  relicBadge.textContent = String(relicTotal)
}

function renderRelicChips(container: HTMLElement, relics: Record<string, number>): void {
  container.innerHTML = ''
  const entries = Object.entries(relics).filter(([, count]) => count > 0)
  if (entries.length === 0) {
    const empty = document.createElement('span')
    empty.className = 'modal-subtitle'
    empty.textContent = '尚未获得强化模组（每 3 波或击碎金色棱镜核心触发三选一）'
    container.appendChild(empty)
    return
  }
  for (const [id, count] of entries) {
    const def = UPGRADE_BY_ID[id]
    if (!def) continue
    const arch = getArchetypeMeta(def.archetype)
    const chip = document.createElement('span')
    chip.className = 'relic-chip'
    chip.style.setProperty('--arch-color', arch.color)
    chip.innerHTML = `${def.name} <em>Lv.${count}</em>`
    container.appendChild(chip)
  }
}

function renderCoreSelector(): void {
  coreListEl.innerHTML = ''
  for (const core of PRISM_CORES) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `core-card${core.id === selectedCoreId ? ' selected' : ''}`
    btn.style.setProperty('--core-color', core.color)
    btn.dataset.coreId = core.id
    btn.innerHTML = `
      <div class="core-card-head">
        <span class="core-name"><span class="core-dot"></span>${core.name}</span>
        <span class="core-tag">${core.tagline}</span>
      </div>
      <div class="core-desc">${core.description}</div>
    `
    btn.addEventListener('click', () => {
      audio.unlock()
      selectedCoreId = core.id
      storage.savePrefs({ lastCoreId: selectedCoreId })
      renderCoreSelector()
    })
    coreListEl.appendChild(btn)
  }
}

function openMenuOverlay(): void {
  const saved = storage.loadRun()
  const rec = storage.loadRecords()
  const todayKey = getDailyDateKey()
  const todayRec = rec.daily[todayKey]

  recEndless.textContent = `最高 W${rec.endless.bestWave} · ${rec.endless.bestScore}`
  recDaily.textContent = todayRec ? `${todayKey} · W${todayRec.bestWave}` : `${todayKey} 固定种子`

  modeEndlessBtn.classList.toggle('selected', selectedMode === GAME_MODES.ENDLESS)
  modeDailyBtn.classList.toggle('selected', selectedMode === GAME_MODES.DAILY)

  if (saved && saved.snapshot.phase !== STATES.GAMEOVER) {
    const s = saved.snapshot
    const coreName = CORE_BY_ID[s.coreId]?.name ?? '散射核心'
    const modeName = s.mode === GAME_MODES.DAILY ? '每日挑战' : '无尽模式'
    resumeBox.hidden = false
    resumeInfo.textContent = `${modeName} · ${coreName} · W${s.wave}`
    resumeScore.textContent = `${s.score} 分`
  } else {
    resumeBox.hidden = true
  }

  btnCloseMenu.hidden = !hasActiveRun || gameState.phase === STATES.GAMEOVER
  renderCoreSelector()
  overlayMenu.classList.remove('hidden')
}

function closeMenuOverlay(): void {
  overlayMenu.classList.add('hidden')
}

function openUpgradeModal(): void {
  const isRelic = gameState.upgradeReason === 'relic_core'
  upgradeTitle.textContent = isRelic
    ? '金色棱镜核心 · 额外强化'
    : `波次 ${gameState.wave - 1} 突破 · 三选一`
  upgradeSubtitle.textContent = '选择 1 项光学模组构筑流派（点击或按 1 / 2 / 3）'
  upgradeListEl.innerHTML = ''

  gameState.upgradeChoices.forEach((upgradeId, idx) => {
    const def = UPGRADE_BY_ID[upgradeId]
    if (!def) return
    const arch = getArchetypeMeta(def.archetype)
    const owned = gameState.relics[upgradeId] ?? 0
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'upgrade-card'
    btn.dataset.upgradeId = upgradeId
    btn.style.setProperty('--arch-color', arch.color)
    btn.innerHTML = `
      <div class="upgrade-head">
        <span class="upgrade-name-wrap">
          <span class="upgrade-key">${idx + 1}</span>
          <span class="upgrade-name">${def.name}</span>
        </span>
        <span class="upgrade-pills">
          <span class="arch-pill">${arch.name}</span>
          <span class="stack-pill">Lv.${owned}→${owned + 1}</span>
        </span>
      </div>
      <div class="upgrade-desc">${def.summary}</div>
    `
    btn.addEventListener('click', () => {
      audio.unlock()
      pickUpgradeById(upgradeId)
    })
    upgradeListEl.appendChild(btn)
  })

  overlayUpgrade.classList.remove('hidden')
}

function pickUpgradeById(upgradeId: string): void {
  if (gameState.phase !== STATES.UPGRADE) return
  const ok = chooseUpgrade(gameState, upgradeId)
  if (!ok) return
  audio.handleEngineEvents(drainEvents(gameState))
  persistCurrentRun()
  syncHUD()

  if (gameState.phase === STATES.UPGRADE) {
    openUpgradeModal()
  } else {
    overlayUpgrade.classList.add('hidden')
  }
}

function openBuildDrawer(): void {
  const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0]
  const stats = computeBuildStats(gameState)
  buildCoreSummary.textContent = `${core.name}（${core.tagline}）`
  buildStatsGrid.innerHTML = `
    <div class="summary-box"><span>光子数量</span><strong>${gameState.ballCount} 颗</strong></div>
    <div class="summary-box"><span>基础伤害</span><strong>${stats.baseDamage}</strong></div>
    <div class="summary-box"><span>暴击概率</span><strong>${Math.round(stats.critChance * 100)}%</strong></div>
    <div class="summary-box"><span>底部护盾</span><strong>${gameState.shields} / 3</strong></div>
  `
  renderRelicChips(buildRelicList, gameState.relics)
  overlayBuild.classList.remove('hidden')
}

function openGameOverModal(): void {
  const prevBest = getCurrentBestForState(gameState)
  const isNewRecord =
    gameState.wave > prevBest.bestWave || gameState.score > prevBest.bestScore

  const updatedRec = storage.updateRecords({
    mode: gameState.mode,
    dailyKey: gameState.dailyKey,
    wave: gameState.wave,
    score: gameState.score,
    maxCombo: gameState.maxCombo,
    bricksBroken: gameState.bricksBroken,
    runEnded: true
  })
  storage.clearRun()

  const finalBest: ModeRecord =
    gameState.mode === GAME_MODES.DAILY && gameState.dailyKey
      ? (updatedRec.daily[gameState.dailyKey] ?? {
          bestWave: gameState.wave,
          bestScore: gameState.score,
          bestCombo: gameState.maxCombo
        })
      : updatedRec.endless

  const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0]
  gameoverModeDesc.textContent = `${
    gameState.mode === GAME_MODES.DAILY ? `每日挑战 ${gameState.dailyKey}` : '无尽模式'
  } · ${core.name}`
  gameoverRecordBadge.hidden = !isNewRecord
  goWave.textContent = `Wave ${gameState.wave}`
  goScore.textContent = String(gameState.score)
  goCombo.textContent = `${gameState.maxCombo} 连击`
  goBest.textContent = `W${finalBest.bestWave} · ${finalBest.bestScore}`
  renderRelicChips(goRelicList, gameState.relics)
  overlayGameover.classList.remove('hidden')
}

function startNewRun(mode: GameMode, coreId: PrismCoreId): void {
  selectedMode = mode
  selectedCoreId = coreId
  storage.savePrefs({ lastMode: mode, lastCoreId: coreId })

  gameState = createInitialState({ mode, coreId })
  hasActiveRun = true
  lastSavedSignature = ''
  persistCurrentRun()

  overlayMenu.classList.add('hidden')
  overlayUpgrade.classList.add('hidden')
  overlayBuild.classList.add('hidden')
  overlayGameover.classList.add('hidden')
  syncHUD()
}

function resumeSavedRun(): void {
  const saved = storage.loadRun()
  if (!saved) return
  const restored = deserializeState(saved.snapshot)
  if (!restored) {
    storage.clearRun()
    openMenuOverlay()
    return
  }
  gameState = restored
  selectedMode = gameState.mode
  selectedCoreId = gameState.coreId
  hasActiveRun = true
  lastSavedSignature = ''

  overlayMenu.classList.add('hidden')
  overlayGameover.classList.add('hidden')
  overlayBuild.classList.add('hidden')
  syncHUD()

  if (gameState.phase === STATES.UPGRADE) {
    openUpgradeModal()
  }
}

// --- Event Wiring ---

modeEndlessBtn.addEventListener('click', () => {
  audio.unlock()
  selectedMode = GAME_MODES.ENDLESS
  modeEndlessBtn.classList.add('selected')
  modeDailyBtn.classList.remove('selected')
  storage.savePrefs({ lastMode: selectedMode })
})

modeDailyBtn.addEventListener('click', () => {
  audio.unlock()
  selectedMode = GAME_MODES.DAILY
  modeDailyBtn.classList.add('selected')
  modeEndlessBtn.classList.remove('selected')
  storage.savePrefs({ lastMode: selectedMode })
})

btnStartNew.addEventListener('click', () => {
  audio.unlock()
  startNewRun(selectedMode, selectedCoreId)
})

btnResume.addEventListener('click', () => {
  audio.unlock()
  resumeSavedRun()
})

btnCloseMenu.addEventListener('click', () => {
  closeMenuOverlay()
})

btnMenu.addEventListener('click', () => {
  audio.unlock()
  if (gameState.phase === STATES.AIMING) persistCurrentRun()
  openMenuOverlay()
})

btnSpeed.addEventListener('click', () => {
  audio.unlock()
  cycleSpeedMultiplier(gameState)
  syncHUD()
})

btnRecall.addEventListener('click', () => {
  audio.unlock()
  recallBalls(gameState)
  audio.handleEngineEvents(drainEvents(gameState))
  syncHUD()
})

btnBuild.addEventListener('click', () => {
  audio.unlock()
  openBuildDrawer()
})

btnCloseBuild.addEventListener('click', () => {
  overlayBuild.classList.add('hidden')
})

btnMute.addEventListener('click', () => {
  audio.unlock()
  const next = !audio.isMuted()
  audio.setMuted(next)
  storage.savePrefs({ muted: next })
  syncMuteUI()
})

btnRetry.addEventListener('click', () => {
  audio.unlock()
  startNewRun(gameState.mode, gameState.coreId)
})

btnGoMenu.addEventListener('click', () => {
  audio.unlock()
  overlayGameover.classList.add('hidden')
  openMenuOverlay()
})

canvas.addEventListener('pointerdown', (e: PointerEvent) => {
  if (!hasActiveRun || gameState.phase !== STATES.AIMING) return
  if (!overlayMenu.classList.contains('hidden')) return
  if (!overlayUpgrade.classList.contains('hidden')) return
  if (!overlayBuild.classList.contains('hidden')) return

  audio.unlock()
  activePointerId = e.pointerId
  try {
    canvas.setPointerCapture(e.pointerId)
  } catch {
    // ignore in synthetic test environments
  }
  const pt = renderer.clientToBoard(e.clientX, e.clientY)
  updateAimFromPointer(gameState, pt.x, pt.y)
})

canvas.addEventListener('pointermove', (e: PointerEvent) => {
  if (activePointerId !== e.pointerId || !gameState.aiming) return
  const pt = renderer.clientToBoard(e.clientX, e.clientY)
  updateAimFromPointer(gameState, pt.x, pt.y)
})

function finishPointerAim(e: PointerEvent, cancelled = false): void {
  if (activePointerId !== e.pointerId) return
  activePointerId = null
  try {
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId)
    }
  } catch {
    // ignore
  }

  if (cancelled || !gameState.aiming || gameState.aimCancelled) {
    cancelAim(gameState)
    return
  }

  const fired = fireVolley(gameState, gameState.aimAngle)
  if (fired) {
    audio.handleEngineEvents(drainEvents(gameState))
    syncHUD()
  }
}

canvas.addEventListener('pointerup', (e: PointerEvent) => finishPointerAim(e, false))
canvas.addEventListener('pointercancel', (e: PointerEvent) => finishPointerAim(e, true))

window.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return

  if (e.key === 'Escape') {
    if (gameState.aiming) {
      cancelAim(gameState)
      activePointerId = null
    } else if (!overlayBuild.classList.contains('hidden')) {
      overlayBuild.classList.add('hidden')
    } else if (
      !overlayMenu.classList.contains('hidden') &&
      hasActiveRun &&
      gameState.phase !== STATES.GAMEOVER
    ) {
      closeMenuOverlay()
    }
    return
  }

  if (gameState.phase === STATES.UPGRADE && !overlayUpgrade.classList.contains('hidden')) {
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const idx = Number(e.key) - 1
      const id = gameState.upgradeChoices[idx]
      if (id) {
        audio.unlock()
        pickUpgradeById(id)
      }
    }
    return
  }

  if (e.code === 'Space') {
    if (!overlayMenu.classList.contains('hidden')) return
    e.preventDefault()
    audio.unlock()
    cycleSpeedMultiplier(gameState)
    syncHUD()
  } else if (e.key === 'r' || e.key === 'R') {
    if (gameState.phase === STATES.FIRING) {
      audio.unlock()
      recallBalls(gameState)
      audio.handleEngineEvents(drainEvents(gameState))
      syncHUD()
    }
  } else if (e.key === 'm' || e.key === 'M') {
    audio.unlock()
    const next = !audio.isMuted()
    audio.setMuted(next)
    storage.savePrefs({ muted: next })
    syncMuteUI()
  } else if (e.key === 'b' || e.key === 'B') {
    if (!overlayMenu.classList.contains('hidden')) return
    if (overlayBuild.classList.contains('hidden')) openBuildDrawer()
    else overlayBuild.classList.add('hidden')
  }
})

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    persistCurrentRun()
  }
})
window.addEventListener('beforeunload', () => {
  persistCurrentRun()
})

function fitCanvas(): void {
  const rect = stageWrap.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
    renderer.resize(rect.width - 2, rect.height - 2)
  }
}

if (typeof ResizeObserver !== 'undefined') {
  const ro = new ResizeObserver(() => fitCanvas())
  ro.observe(stageWrap)
}
window.addEventListener('resize', fitCanvas)

if (window.orca && typeof window.orca.on === 'function') {
  try {
    window.orca.on('theme', () => {
      fitCanvas()
    })
  } catch {
    // ignore if event subscription is unavailable
  }
}

let lastFrameTs = performance.now()

function frame(ts: number): void {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000))
  lastFrameTs = ts

  const prevPhase = gameState.phase
  step(gameState, dt)

  const events = drainEvents(gameState)
  if (events.length > 0) {
    audio.handleEngineEvents(events)
  }

  if (prevPhase !== gameState.phase) {
    if (gameState.phase === STATES.AIMING) {
      persistCurrentRun()
    } else if (gameState.phase === STATES.UPGRADE) {
      persistCurrentRun()
      openUpgradeModal()
    } else if (gameState.phase === STATES.GAMEOVER) {
      openGameOverModal()
    }
    syncHUD()
  } else if (gameState.phase === STATES.FIRING) {
    syncHUD()
  }

  renderer.render(gameState, ts / 1000)
  requestAnimationFrame(frame)
}

window.__PRISM_RICOCHET__ = {
  getState: () => gameState,
  triggerTestUpgrade: () => {
    gameState.pendingBonusUpgrade += 1
    if (gameState.phase === STATES.FIRING) recallBalls(gameState)
  }
}

syncMuteUI()
fitCanvas()
syncHUD()
openMenuOverlay()
requestAnimationFrame(frame)
