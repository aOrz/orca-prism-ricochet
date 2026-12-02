// Prism Ricochet - Typed UI Controller & Main Loop
import { createAudioEngine } from "./audio.js";
import { GAME_MODES, STATES, getDailyDateKey } from "./constants.js";
import { cancelAim, chooseUpgrade, createInitialState, cycleSpeedMultiplier, deserializeState, drainEvents, fireVolley, hasDangerWarning, recallBalls, serializeState, step, updateAimFromPointer } from "./engine.js";
import { getHtmlLang, getLocale, getLocalePref, hasKey, isLocalePref, setLocalePref, t } from "./i18n.js";
import { createRenderer } from "./renderer.js";
import { createStorageAdapter } from "./storage.js";
import { CORE_BY_ID, PRISM_CORES, UPGRADE_BY_ID, computeBuildStats, getArchetypeMeta } from "./upgrades.js";
function requireEl(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Missing required element #${id}`);
    return el;
}
const storage = createStorageAdapter();
const prefs = storage.loadPrefs();
setLocalePref(prefs.locale);
const audio = createAudioEngine({ initialMuted: prefs.muted });
// DOM elements
const canvas = requireEl('game-canvas');
const stageWrap = requireEl('stage-wrap');
const hudModeBadge = requireEl('hud-mode-badge');
const hudWave = requireEl('hud-wave');
const hudScore = requireEl('hud-score');
const hudCombo = requireEl('hud-combo');
const hudBalls = requireEl('hud-balls');
const hudCore = requireEl('hud-core');
const hudDmg = requireEl('hud-dmg');
const hudShield = requireEl('hud-shield');
const hudDanger = requireEl('hud-danger');
const hudBest = requireEl('hud-best');
const btnSpeed = requireEl('btn-speed');
const speedLabel = requireEl('speed-label');
const btnRecall = requireEl('btn-recall');
const btnBuild = requireEl('btn-build');
const relicBadge = requireEl('relic-badge');
const btnMute = requireEl('btn-mute');
const muteIcon = requireEl('mute-icon');
const muteLabel = requireEl('mute-label');
const btnMenu = requireEl('btn-menu');
const overlayMenu = requireEl('overlay-menu');
const btnCloseMenu = requireEl('btn-close-menu');
const langSwitchEl = requireEl('lang-switch');
const resumeBox = requireEl('resume-box');
const resumeInfo = requireEl('resume-info');
const resumeScore = requireEl('resume-score');
const btnResume = requireEl('btn-resume');
const modeEndlessBtn = requireEl('mode-endless');
const modeDailyBtn = requireEl('mode-daily');
const recEndless = requireEl('rec-endless');
const recDaily = requireEl('rec-daily');
const coreListEl = requireEl('core-list');
const btnStartNew = requireEl('btn-start-new');
const overlayUpgrade = requireEl('overlay-upgrade');
const upgradeTitle = requireEl('upgrade-title');
const upgradeSubtitle = requireEl('upgrade-subtitle');
const upgradeListEl = requireEl('upgrade-list');
const overlayBuild = requireEl('overlay-build');
const btnCloseBuild = requireEl('btn-close-build');
const buildCoreSummary = requireEl('build-core-summary');
const buildStatsGrid = requireEl('build-stats-grid');
const buildRelicList = requireEl('build-relic-list');
const overlayGameover = requireEl('overlay-gameover');
const gameoverModeDesc = requireEl('gameover-mode-desc');
const gameoverRecordBadge = requireEl('gameover-record-badge');
const goWave = requireEl('go-wave');
const goScore = requireEl('go-score');
const goCombo = requireEl('go-combo');
const goBest = requireEl('go-best');
const goRelicList = requireEl('go-relic-list');
const btnRetry = requireEl('btn-retry');
const btnGoMenu = requireEl('btn-go-menu');
const renderer = createRenderer(canvas);
let selectedMode = prefs.lastMode;
let selectedCoreId = prefs.lastCoreId;
let gameState = createInitialState({ mode: selectedMode, coreId: selectedCoreId });
let hasActiveRun = false;
let activePointerId = null;
let lastSavedSignature = '';
let lastGameOverSummary = null;
function persistCurrentRun() {
    if (!hasActiveRun)
        return;
    if (gameState.phase === STATES.GAMEOVER) {
        storage.clearRun();
        return;
    }
    const snap = serializeState(gameState);
    const sig = `${snap.wave}|${snap.score}|${snap.phase}|${snap.bricks.length}|${snap.ballCount}|${Object.values(snap.relics).join(',')}`;
    if (sig === lastSavedSignature)
        return;
    lastSavedSignature = sig;
    storage.saveRun(snap);
    storage.updateRecords({
        mode: gameState.mode,
        dailyKey: gameState.dailyKey,
        wave: gameState.wave,
        score: gameState.score,
        maxCombo: gameState.maxCombo
    });
}
function getCurrentBestForState(state) {
    const rec = storage.loadRecords();
    if (state.mode === GAME_MODES.DAILY && state.dailyKey) {
        return rec.daily[state.dailyKey] ?? { bestWave: 0, bestScore: 0, bestCombo: 0 };
    }
    return rec.endless;
}
function syncStaticTranslations() {
    document.documentElement.lang = getHtmlLang();
    document.documentElement.dataset.i18nManaged = 'true';
    document.title = t('app.pageTitle');
    const textNodes = document.querySelectorAll('[data-i18n]');
    for (const el of textNodes) {
        const key = el.dataset.i18n;
        if (key && hasKey(key)) {
            el.textContent = t(key);
        }
    }
    const titleNodes = document.querySelectorAll('[data-i18n-title]');
    for (const el of titleNodes) {
        const key = el.dataset.i18nTitle;
        if (key && hasKey(key)) {
            el.title = t(key);
        }
    }
    const ariaNodes = document.querySelectorAll('[data-i18n-aria-label]');
    for (const el of ariaNodes) {
        const key = el.dataset.i18nAriaLabel;
        if (key && hasKey(key)) {
            el.setAttribute('aria-label', t(key));
        }
    }
}
function syncLocaleSwitcher() {
    const pref = getLocalePref();
    const active = getLocale();
    const activeLabel = active === 'zh' ? t('lang.zh') : active === 'ja' ? t('lang.ja') : t('lang.en');
    const buttons = langSwitchEl.querySelectorAll('[data-locale-pref]');
    for (const btn of buttons) {
        const btnPref = btn.dataset.localePref;
        const isSelected = btnPref === pref;
        btn.classList.toggle('selected', isSelected);
        btn.setAttribute('aria-pressed', String(isSelected));
        if (btnPref === 'auto') {
            btn.title = t('lang.autoTitle', { lang: activeLabel });
        }
    }
}
function syncMuteUI() {
    const muted = audio.isMuted();
    muteIcon.textContent = muted ? '✕' : '♪';
    muteLabel.textContent = muted ? t('controls.soundMuted') : t('controls.soundOn');
    btnMute.classList.toggle('active', !muted);
}
function syncHUD() {
    const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0];
    const isDaily = gameState.mode === GAME_MODES.DAILY;
    hudModeBadge.textContent = isDaily
        ? t('hud.modeDaily', { date: gameState.dailyKey ?? getDailyDateKey() })
        : t('mode.endless');
    hudModeBadge.classList.toggle('daily', isDaily);
    hudWave.textContent = String(gameState.wave);
    hudScore.textContent = String(gameState.score);
    hudCombo.textContent = String(gameState.turnCombo || gameState.maxCombo);
    hudBalls.textContent =
        gameState.phase === STATES.FIRING
            ? `${gameState.ballsToLaunch + gameState.balls.filter((b) => b.isMain).length}/${gameState.ballCount}`
            : String(gameState.ballCount);
    hudCore.textContent = t(core.nameKey);
    hudDmg.textContent = t('hud.damage', { value: gameState.baseDamage });
    hudShield.textContent = t('hud.shield', { value: gameState.shields });
    const danger = hasDangerWarning(gameState);
    hudDanger.hidden = !danger;
    const best = getCurrentBestForState(gameState);
    const displayBestWave = Math.max(best.bestWave, gameState.wave);
    hudBest.textContent = t('hud.bestWave', { wave: displayBestWave });
    speedLabel.textContent = `${gameState.speedMultiplier}x`;
    btnSpeed.classList.toggle('active', gameState.speedMultiplier > 1);
    const firing = gameState.phase === STATES.FIRING;
    btnRecall.disabled = !firing;
    btnRecall.classList.toggle('recall-ready', firing);
    const relicTotal = Object.values(gameState.relics).reduce((a, b) => a + b, 0);
    relicBadge.textContent = String(relicTotal);
}
function renderRelicChips(container, relics) {
    container.innerHTML = '';
    const entries = Object.entries(relics).filter(([, count]) => count > 0);
    if (entries.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'modal-subtitle';
        empty.textContent = t('relics.empty');
        container.appendChild(empty);
        return;
    }
    for (const [id, count] of entries) {
        const def = UPGRADE_BY_ID[id];
        if (!def)
            continue;
        const arch = getArchetypeMeta(def.archetype);
        const chip = document.createElement('span');
        chip.className = 'relic-chip';
        chip.style.setProperty('--arch-color', arch.color);
        const nameText = document.createTextNode(`${t(def.nameKey)} `);
        const levelEl = document.createElement('em');
        levelEl.textContent = t('relics.level', { count });
        chip.appendChild(nameText);
        chip.appendChild(levelEl);
        container.appendChild(chip);
    }
}
function renderCoreSelector() {
    coreListEl.innerHTML = '';
    for (const core of PRISM_CORES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `core-card${core.id === selectedCoreId ? ' selected' : ''}`;
        btn.style.setProperty('--core-color', core.color);
        btn.dataset.coreId = core.id;
        btn.innerHTML = `
      <div class="core-card-head">
        <span class="core-name"><span class="core-dot"></span>${t(core.nameKey)}</span>
        <span class="core-tag">${t(core.taglineKey)}</span>
      </div>
      <div class="core-desc">${t(core.descriptionKey)}</div>
    `;
        btn.addEventListener('click', () => {
            audio.unlock();
            selectedCoreId = core.id;
            storage.savePrefs({ lastCoreId: selectedCoreId });
            renderCoreSelector();
        });
        coreListEl.appendChild(btn);
    }
}
function syncMenuDynamicContent() {
    const saved = storage.loadRun();
    const rec = storage.loadRecords();
    const todayKey = getDailyDateKey();
    const todayRec = rec.daily[todayKey];
    recEndless.textContent = t('menu.recEndless', {
        wave: rec.endless.bestWave,
        score: rec.endless.bestScore
    });
    recDaily.textContent = todayRec
        ? t('menu.recDailyPlayed', { date: todayKey, wave: todayRec.bestWave })
        : t('menu.recDailySeed', { date: todayKey });
    modeEndlessBtn.classList.toggle('selected', selectedMode === GAME_MODES.ENDLESS);
    modeDailyBtn.classList.toggle('selected', selectedMode === GAME_MODES.DAILY);
    if (saved && saved.snapshot.phase !== STATES.GAMEOVER) {
        const s = saved.snapshot;
        const coreDef = CORE_BY_ID[s.coreId] ?? PRISM_CORES[0];
        const coreName = t(coreDef.nameKey);
        const modeName = s.mode === GAME_MODES.DAILY ? t('mode.daily') : t('mode.endless');
        resumeBox.hidden = false;
        resumeInfo.textContent = t('menu.resumeInfo', { mode: modeName, core: coreName, wave: s.wave });
        resumeScore.textContent = t('menu.resumeScore', { score: s.score });
    }
    else {
        resumeBox.hidden = true;
    }
    btnCloseMenu.hidden = !hasActiveRun || gameState.phase === STATES.GAMEOVER;
    syncLocaleSwitcher();
    renderCoreSelector();
}
function openMenuOverlay() {
    syncMenuDynamicContent();
    overlayMenu.classList.remove('hidden');
}
function closeMenuOverlay() {
    overlayMenu.classList.add('hidden');
}
function renderUpgradeModalContent() {
    const isRelic = gameState.upgradeReason === 'relic_core';
    upgradeTitle.textContent = isRelic
        ? t('upgrade.titleRelic')
        : t('upgrade.titleWave', { wave: Math.max(1, gameState.wave - 1) });
    upgradeSubtitle.textContent = t('upgrade.subtitle');
    upgradeListEl.innerHTML = '';
    gameState.upgradeChoices.forEach((upgradeId, idx) => {
        const def = UPGRADE_BY_ID[upgradeId];
        if (!def)
            return;
        const arch = getArchetypeMeta(def.archetype);
        const owned = gameState.relics[upgradeId] ?? 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upgrade-card';
        btn.dataset.upgradeId = upgradeId;
        btn.style.setProperty('--arch-color', arch.color);
        btn.innerHTML = `
      <div class="upgrade-head">
        <span class="upgrade-name-wrap">
          <span class="upgrade-key">${idx + 1}</span>
          <span class="upgrade-name">${t(def.nameKey)}</span>
        </span>
        <span class="upgrade-pills">
          <span class="arch-pill">${t(arch.nameKey)}</span>
          <span class="stack-pill">${t('upgrade.stackDelta', { from: owned, to: owned + 1 })}</span>
        </span>
      </div>
      <div class="upgrade-desc">${t(def.summaryKey)}</div>
    `;
        btn.addEventListener('click', () => {
            audio.unlock();
            pickUpgradeById(upgradeId);
        });
        upgradeListEl.appendChild(btn);
    });
}
function openUpgradeModal() {
    renderUpgradeModalContent();
    overlayUpgrade.classList.remove('hidden');
}
function pickUpgradeById(upgradeId) {
    if (gameState.phase !== STATES.UPGRADE)
        return;
    const ok = chooseUpgrade(gameState, upgradeId);
    if (!ok)
        return;
    audio.handleEngineEvents(drainEvents(gameState));
    persistCurrentRun();
    syncHUD();
    if (gameState.phase === STATES.UPGRADE) {
        openUpgradeModal();
    }
    else {
        overlayUpgrade.classList.add('hidden');
    }
}
function renderBuildDrawerContent() {
    const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0];
    const stats = computeBuildStats(gameState);
    buildCoreSummary.textContent = t('build.coreSummary', {
        core: t(core.nameKey),
        tagline: t(core.taglineKey)
    });
    buildStatsGrid.innerHTML = `
    <div class="summary-box"><span>${t('build.statPhotons')}</span><strong>${t('build.photonCount', { count: gameState.ballCount })}</strong></div>
    <div class="summary-box"><span>${t('build.statDamage')}</span><strong>${stats.baseDamage}</strong></div>
    <div class="summary-box"><span>${t('build.statCrit')}</span><strong>${Math.round(stats.critChance * 100)}%</strong></div>
    <div class="summary-box"><span>${t('build.statShields')}</span><strong>${gameState.shields} / 3</strong></div>
  `;
    renderRelicChips(buildRelicList, gameState.relics);
}
function openBuildDrawer() {
    renderBuildDrawerContent();
    overlayBuild.classList.remove('hidden');
}
function renderGameOverContent() {
    const summary = lastGameOverSummary;
    if (!summary)
        return;
    const core = CORE_BY_ID[gameState.coreId] ?? PRISM_CORES[0];
    gameoverModeDesc.textContent =
        gameState.mode === GAME_MODES.DAILY
            ? t('gameover.modeDaily', {
                date: gameState.dailyKey ?? getDailyDateKey(),
                core: t(core.nameKey)
            })
            : t('gameover.modeEndless', { core: t(core.nameKey) });
    gameoverRecordBadge.hidden = !summary.isNewRecord;
    goWave.textContent = t('gameover.waveValue', { wave: gameState.wave });
    goScore.textContent = String(gameState.score);
    goCombo.textContent = t('gameover.comboValue', { combo: gameState.maxCombo });
    goBest.textContent = t('gameover.bestValue', {
        wave: summary.finalBest.bestWave,
        score: summary.finalBest.bestScore
    });
    renderRelicChips(goRelicList, gameState.relics);
}
function openGameOverModal() {
    const prevBest = getCurrentBestForState(gameState);
    const isNewRecord = gameState.wave > prevBest.bestWave || gameState.score > prevBest.bestScore;
    const updatedRec = storage.updateRecords({
        mode: gameState.mode,
        dailyKey: gameState.dailyKey,
        wave: gameState.wave,
        score: gameState.score,
        maxCombo: gameState.maxCombo,
        bricksBroken: gameState.bricksBroken,
        runEnded: true
    });
    storage.clearRun();
    const finalBest = gameState.mode === GAME_MODES.DAILY && gameState.dailyKey
        ? (updatedRec.daily[gameState.dailyKey] ?? {
            bestWave: gameState.wave,
            bestScore: gameState.score,
            bestCombo: gameState.maxCombo
        })
        : updatedRec.endless;
    lastGameOverSummary = { isNewRecord, finalBest };
    renderGameOverContent();
    overlayGameover.classList.remove('hidden');
}
function applyTranslations() {
    syncStaticTranslations();
    syncLocaleSwitcher();
    syncMuteUI();
    syncHUD();
    syncMenuDynamicContent();
    if (!overlayUpgrade.classList.contains('hidden')) {
        renderUpgradeModalContent();
    }
    if (!overlayBuild.classList.contains('hidden')) {
        renderBuildDrawerContent();
    }
    if (!overlayGameover.classList.contains('hidden')) {
        renderGameOverContent();
    }
}
function selectLocalePref(pref) {
    const nextLocale = setLocalePref(pref);
    storage.savePrefs({ locale: getLocalePref() });
    applyTranslations();
    return nextLocale;
}
function startNewRun(mode, coreId) {
    selectedMode = mode;
    selectedCoreId = coreId;
    storage.savePrefs({ lastMode: mode, lastCoreId: coreId });
    gameState = createInitialState({ mode, coreId });
    hasActiveRun = true;
    lastSavedSignature = '';
    lastGameOverSummary = null;
    persistCurrentRun();
    overlayMenu.classList.add('hidden');
    overlayUpgrade.classList.add('hidden');
    overlayBuild.classList.add('hidden');
    overlayGameover.classList.add('hidden');
    syncHUD();
}
function resumeSavedRun() {
    const saved = storage.loadRun();
    if (!saved)
        return;
    const restored = deserializeState(saved.snapshot);
    if (!restored) {
        storage.clearRun();
        openMenuOverlay();
        return;
    }
    gameState = restored;
    selectedMode = gameState.mode;
    selectedCoreId = gameState.coreId;
    hasActiveRun = true;
    lastSavedSignature = '';
    lastGameOverSummary = null;
    overlayMenu.classList.add('hidden');
    overlayGameover.classList.add('hidden');
    overlayBuild.classList.add('hidden');
    syncHUD();
    if (gameState.phase === STATES.UPGRADE) {
        openUpgradeModal();
    }
}
// --- Event Wiring ---
langSwitchEl.addEventListener('click', (e) => {
    const target = e.target?.closest('[data-locale-pref]');
    if (!target)
        return;
    const rawPref = target.dataset.localePref;
    if (!isLocalePref(rawPref))
        return;
    audio.unlock();
    selectLocalePref(rawPref);
});
modeEndlessBtn.addEventListener('click', () => {
    audio.unlock();
    selectedMode = GAME_MODES.ENDLESS;
    modeEndlessBtn.classList.add('selected');
    modeDailyBtn.classList.remove('selected');
    storage.savePrefs({ lastMode: selectedMode });
});
modeDailyBtn.addEventListener('click', () => {
    audio.unlock();
    selectedMode = GAME_MODES.DAILY;
    modeDailyBtn.classList.add('selected');
    modeEndlessBtn.classList.remove('selected');
    storage.savePrefs({ lastMode: selectedMode });
});
btnStartNew.addEventListener('click', () => {
    audio.unlock();
    startNewRun(selectedMode, selectedCoreId);
});
btnResume.addEventListener('click', () => {
    audio.unlock();
    resumeSavedRun();
});
btnCloseMenu.addEventListener('click', () => {
    closeMenuOverlay();
});
btnMenu.addEventListener('click', () => {
    audio.unlock();
    if (gameState.phase === STATES.AIMING)
        persistCurrentRun();
    openMenuOverlay();
});
btnSpeed.addEventListener('click', () => {
    audio.unlock();
    cycleSpeedMultiplier(gameState);
    syncHUD();
});
btnRecall.addEventListener('click', () => {
    audio.unlock();
    recallBalls(gameState);
    audio.handleEngineEvents(drainEvents(gameState));
    syncHUD();
});
btnBuild.addEventListener('click', () => {
    audio.unlock();
    openBuildDrawer();
});
btnCloseBuild.addEventListener('click', () => {
    overlayBuild.classList.add('hidden');
});
btnMute.addEventListener('click', () => {
    audio.unlock();
    const next = !audio.isMuted();
    audio.setMuted(next);
    storage.savePrefs({ muted: next });
    syncMuteUI();
});
btnRetry.addEventListener('click', () => {
    audio.unlock();
    startNewRun(gameState.mode, gameState.coreId);
});
btnGoMenu.addEventListener('click', () => {
    audio.unlock();
    overlayGameover.classList.add('hidden');
    openMenuOverlay();
});
canvas.addEventListener('pointerdown', (e) => {
    if (!hasActiveRun || gameState.phase !== STATES.AIMING)
        return;
    if (!overlayMenu.classList.contains('hidden'))
        return;
    if (!overlayUpgrade.classList.contains('hidden'))
        return;
    if (!overlayBuild.classList.contains('hidden'))
        return;
    audio.unlock();
    activePointerId = e.pointerId;
    try {
        canvas.setPointerCapture(e.pointerId);
    }
    catch {
        // ignore in synthetic test environments
    }
    const pt = renderer.clientToBoard(e.clientX, e.clientY);
    updateAimFromPointer(gameState, pt.x, pt.y);
});
canvas.addEventListener('pointermove', (e) => {
    if (activePointerId !== e.pointerId || !gameState.aiming)
        return;
    const pt = renderer.clientToBoard(e.clientX, e.clientY);
    updateAimFromPointer(gameState, pt.x, pt.y);
});
function finishPointerAim(e, cancelled = false) {
    if (activePointerId !== e.pointerId)
        return;
    activePointerId = null;
    try {
        if (canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
        }
    }
    catch {
        // ignore
    }
    if (cancelled || !gameState.aiming || gameState.aimCancelled) {
        cancelAim(gameState);
        return;
    }
    const fired = fireVolley(gameState, gameState.aimAngle);
    if (fired) {
        audio.handleEngineEvents(drainEvents(gameState));
        syncHUD();
    }
}
canvas.addEventListener('pointerup', (e) => finishPointerAim(e, false));
canvas.addEventListener('pointercancel', (e) => finishPointerAim(e, true));
window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey)
        return;
    if (e.key === 'Escape') {
        if (gameState.aiming) {
            cancelAim(gameState);
            activePointerId = null;
        }
        else if (!overlayBuild.classList.contains('hidden')) {
            overlayBuild.classList.add('hidden');
        }
        else if (!overlayMenu.classList.contains('hidden') &&
            hasActiveRun &&
            gameState.phase !== STATES.GAMEOVER) {
            closeMenuOverlay();
        }
        return;
    }
    if (gameState.phase === STATES.UPGRADE && !overlayUpgrade.classList.contains('hidden')) {
        if (e.key === '1' || e.key === '2' || e.key === '3') {
            const idx = Number(e.key) - 1;
            const id = gameState.upgradeChoices[idx];
            if (id) {
                audio.unlock();
                pickUpgradeById(id);
            }
        }
        return;
    }
    if (e.code === 'Space') {
        if (!overlayMenu.classList.contains('hidden'))
            return;
        e.preventDefault();
        audio.unlock();
        cycleSpeedMultiplier(gameState);
        syncHUD();
    }
    else if (e.key === 'r' || e.key === 'R') {
        if (gameState.phase === STATES.FIRING) {
            audio.unlock();
            recallBalls(gameState);
            audio.handleEngineEvents(drainEvents(gameState));
            syncHUD();
        }
    }
    else if (e.key === 'm' || e.key === 'M') {
        audio.unlock();
        const next = !audio.isMuted();
        audio.setMuted(next);
        storage.savePrefs({ muted: next });
        syncMuteUI();
    }
    else if (e.key === 'b' || e.key === 'B') {
        if (!overlayMenu.classList.contains('hidden'))
            return;
        if (overlayBuild.classList.contains('hidden'))
            openBuildDrawer();
        else
            overlayBuild.classList.add('hidden');
    }
});
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
        persistCurrentRun();
    }
});
window.addEventListener('beforeunload', () => {
    persistCurrentRun();
});
function fitCanvas() {
    const rect = stageWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        renderer.resize(rect.width - 2, rect.height - 2);
    }
}
if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => fitCanvas());
    ro.observe(stageWrap);
}
window.addEventListener('resize', fitCanvas);
if (window.orca && typeof window.orca.on === 'function') {
    try {
        window.orca.on('theme', () => {
            fitCanvas();
        });
    }
    catch {
        // ignore if event subscription is unavailable
    }
}
let lastFrameTs = performance.now();
function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    const prevPhase = gameState.phase;
    step(gameState, dt);
    const events = drainEvents(gameState);
    if (events.length > 0) {
        audio.handleEngineEvents(events);
    }
    if (prevPhase !== gameState.phase) {
        if (gameState.phase === STATES.AIMING) {
            persistCurrentRun();
        }
        else if (gameState.phase === STATES.UPGRADE) {
            persistCurrentRun();
            openUpgradeModal();
        }
        else if (gameState.phase === STATES.GAMEOVER) {
            openGameOverModal();
        }
        syncHUD();
    }
    else if (gameState.phase === STATES.FIRING) {
        syncHUD();
    }
    renderer.render(gameState, ts / 1000);
    requestAnimationFrame(frame);
}
window.__PRISM_RICOCHET__ = {
    getState: () => gameState,
    triggerTestUpgrade: () => {
        gameState.pendingBonusUpgrade += 1;
        if (gameState.phase === STATES.FIRING)
            recallBalls(gameState);
    },
    getLocale,
    getLocalePref,
    setLocalePref: selectLocalePref
};
applyTranslations();
fitCanvas();
openMenuOverlay();
requestAnimationFrame(frame);
