// Prism Ricochet - Pure Headless Physics & Roguelike Game Engine (100% Original)
import { ALL_BRICK_TYPES, BALL_MAX_LIFETIME, BALL_RADIUS, BALL_SPEED, BOARD_H, BOARD_W, BRICK_TYPES, CANCEL_AIM_MARGIN, DANGER_ROW, GAME_MODES, GRID_COLS, LAUNCH_INTERVAL, LAUNCH_MAX_X, LAUNCH_MIN_X, LAUNCH_Y, MAX_AIM_ANGLE, MAX_SUBSTEP_DIST, MIN_AIM_ANGLE, MINI_BALL_RADIUS, STATES, STUCK_BOUNCE_LIMIT, STUCK_DEFLECT_ANGLE, STUCK_VY_RATIO, TRI_ORIENTATIONS, UPGRADE_WAVE_INTERVAL, WARN_ROW, cellRect, getDailyDateKey, hashStringToSeed, nextRand } from "./constants.js";
import { CORE_BY_ID, applyUpgradeToState, computeBuildStats, isPrismCoreId, rollUpgradeChoices } from "./upgrades.js";
const MAX_MINI_BALLS = 28;
const MAX_PARTICLES = 180;
const MAX_FLOATING_TEXTS = 40;
// --- Pure Geometry Helpers ---
export function getBrickPolygon(brick) {
    const r = cellRect(brick.col, brick.row);
    const pad = 1.5;
    const x0 = r.x + pad;
    const y0 = r.y + pad;
    const x1 = r.x + r.w - pad;
    const y1 = r.y + r.h - pad;
    if (brick.type === BRICK_TYPES.TRIANGLE) {
        switch (brick.orientation) {
            case 'tl':
                return [
                    { x: x0, y: y0 },
                    { x: x1, y: y0 },
                    { x: x0, y: y1 }
                ];
            case 'tr':
                return [
                    { x: x0, y: y0 },
                    { x: x1, y: y0 },
                    { x: x1, y: y1 }
                ];
            case 'bl':
                return [
                    { x: x0, y: y0 },
                    { x: x1, y: y1 },
                    { x: x0, y: y1 }
                ];
            case 'br':
            default:
                return [
                    { x: x1, y: y0 },
                    { x: x1, y: y1 },
                    { x: x0, y: y1 }
                ];
        }
    }
    if (brick.type === BRICK_TYPES.HEX) {
        const cx = r.cx;
        const cy = r.cy;
        const rx = (r.w - pad * 2) * 0.5;
        const ry = (r.h - pad * 2) * 0.5;
        const pts = [];
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 6;
            pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
        }
        return pts;
    }
    return [
        { x: x0, y: y0 },
        { x: x1, y: y0 },
        { x: x1, y: y1 },
        { x: x0, y: y1 }
    ];
}
function pointInPolygon(px, py, verts) {
    let inside = false;
    for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
        const xi = verts[i].x;
        const yi = verts[i].y;
        const xj = verts[j].x;
        const yj = verts[j].y;
        const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
        if (intersect)
            inside = !inside;
    }
    return inside;
}
export function circleVsPolygon(cx, cy, radius, verts) {
    let minDistSq = Infinity;
    let closestX = cx;
    let closestY = cy;
    let edgeNx = 0;
    let edgeNy = -1;
    for (let i = 0; i < verts.length; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % verts.length];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const lenSq = abx * abx + aby * aby;
        let t = 0;
        if (lenSq > 1e-9) {
            t = Math.max(0, Math.min(1, ((cx - a.x) * abx + (cy - a.y) * aby) / lenSq));
        }
        const px = a.x + abx * t;
        const py = a.y + aby * t;
        const dx = cx - px;
        const dy = cy - py;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDistSq) {
            minDistSq = distSq;
            closestX = px;
            closestY = py;
            const len = Math.sqrt(lenSq) || 1;
            edgeNx = aby / len;
            edgeNy = -abx / len;
        }
    }
    const inside = pointInPolygon(cx, cy, verts);
    const dist = Math.sqrt(minDistSq);
    if (!inside && dist >= radius) {
        return null;
    }
    let nx;
    let ny;
    let penetration;
    if (inside) {
        nx = edgeNx;
        ny = edgeNy;
        penetration = radius + dist + 0.25;
    }
    else if (dist > 1e-6) {
        nx = (cx - closestX) / dist;
        ny = (cy - closestY) / dist;
        penetration = radius - dist + 0.1;
    }
    else {
        nx = edgeNx;
        ny = edgeNy;
        penetration = radius + 0.1;
    }
    return { nx, ny, penetration, hitX: closestX, hitY: closestY };
}
function raySegmentIntersect(ox, oy, dx, dy, ax, ay, bx, by) {
    const sx = bx - ax;
    const sy = by - ay;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-9)
        return null;
    const qpx = ax - ox;
    const qpy = ay - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 1e-3 && u >= 0 && u <= 1) {
        const len = Math.hypot(sx, sy) || 1;
        let nx = sy / len;
        let ny = -sx / len;
        if (nx * dx + ny * dy > 0) {
            nx = -nx;
            ny = -ny;
        }
        return { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
    }
    return null;
}
function castRay(ox, oy, dx, dy, bricks, maxDist = 700) {
    let best = {
        t: maxDist,
        x: ox + dx * maxDist,
        y: oy + dy * maxDist,
        nx: 0,
        ny: 1,
        hit: false
    };
    const minX = BALL_RADIUS;
    const maxX = BOARD_W - BALL_RADIUS;
    const minY = BALL_RADIUS;
    const wallEdges = [
        [minX, BOARD_H, minX, minY],
        [minX, minY, maxX, minY],
        [maxX, minY, maxX, BOARD_H]
    ];
    for (const [ax, ay, bx, by] of wallEdges) {
        const res = raySegmentIntersect(ox, oy, dx, dy, ax, ay, bx, by);
        if (res && res.t < best.t) {
            best = { ...res, hit: true };
        }
    }
    for (const brick of bricks) {
        if (brick.type === BRICK_TYPES.ORB || brick.type === BRICK_TYPES.DIAMOND)
            continue;
        const verts = getBrickPolygon(brick);
        for (let i = 0; i < verts.length; i++) {
            const a = verts[i];
            const b = verts[(i + 1) % verts.length];
            const res = raySegmentIntersect(ox, oy, dx, dy, a.x, a.y, b.x, b.y);
            if (res && res.t < best.t) {
                best = { ...res, hit: true };
            }
        }
    }
    return best;
}
// --- Engine State Creation & Helpers ---
export function createInitialState({ mode = GAME_MODES.ENDLESS, coreId = 'scatter', seed = null, dailyKey = null } = {}) {
    const core = CORE_BY_ID[coreId] ?? CORE_BY_ID.scatter;
    const resolvedDailyKey = mode === GAME_MODES.DAILY ? (dailyKey ?? getDailyDateKey()) : null;
    const resolvedSeed = seed !== null && seed !== undefined
        ? seed >>> 0
        : mode === GAME_MODES.DAILY
            ? hashStringToSeed(`prism-ricochet-daily-${resolvedDailyKey}`)
            : hashStringToSeed(`prism-ricochet-endless-${Date.now()}-${Math.random()}`);
    const state = {
        version: 1,
        mode,
        dailyKey: resolvedDailyKey,
        coreId: core.id,
        seed: resolvedSeed,
        rngState: resolvedSeed,
        phase: STATES.AIMING,
        wave: 1,
        score: 0,
        bricksBroken: 0,
        ballCount: core.startingBalls,
        baseDamage: core.startingDamage,
        shields: core.startingShields,
        relics: { ...core.startingRelics },
        launchX: BOARD_W * 0.5,
        nextLaunchX: null,
        speedMultiplier: 1,
        aiming: false,
        aimAngle: -Math.PI * 0.5,
        aimCancelled: false,
        balls: [],
        ballsToLaunch: 0,
        launchTimer: 0,
        launchAngle: -Math.PI * 0.5,
        launchedCount: 0,
        pendingBallGain: 0,
        pendingBonusUpgrade: 0,
        turnCombo: 0,
        maxCombo: 0,
        turnHitCount: 0,
        totalHitCount: 0,
        nextEntityId: 1,
        bricks: [],
        upgradeChoices: [],
        upgradeReason: 'wave',
        effects: {
            particles: [],
            lasers: [],
            shockwaves: [],
            floatingTexts: [],
            shake: 0,
            shieldFlash: 0
        },
        events: []
    };
    spawnWaveRow(state, 1);
    return state;
}
export function rand(state) {
    const res = nextRand(state.rngState);
    state.rngState = res.state;
    return res.value;
}
function pushEvent(state, evt) {
    if (state.events.length < 120) {
        state.events.push(evt);
    }
}
export function drainEvents(state) {
    if (state.events.length === 0)
        return [];
    const out = state.events;
    state.events = [];
    return out;
}
function addParticles(state, x, y, color, count = 8, speed = 130) {
    for (let i = 0; i < count; i++) {
        if (state.effects.particles.length >= MAX_PARTICLES) {
            state.effects.particles.shift();
        }
        const a = rand(state) * Math.PI * 2;
        const sp = speed * (0.4 + rand(state) * 0.9);
        state.effects.particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0.25 + rand(state) * 0.3,
            maxLife: 0.55,
            size: 1.8 + rand(state) * 2.6,
            color
        });
    }
}
function addFloatingText(state, x, y, text, color = '#f8fafc', scale = 1, textKey, textParams) {
    if (state.effects.floatingTexts.length >= MAX_FLOATING_TEXTS) {
        state.effects.floatingTexts.shift();
    }
    state.effects.floatingTexts.push({
        x,
        y,
        vy: -34,
        text,
        textKey,
        textParams,
        color,
        scale,
        life: 0.65,
        maxLife: 0.65
    });
}
function addLocalizedFloatingText(state, x, y, textKey, color = '#f8fafc', scale = 1, textParams) {
    addFloatingText(state, x, y, '', color, scale, textKey, textParams);
}
function addShockwave(state, x, y, maxRadius, color) {
    state.effects.shockwaves.push({
        x,
        y,
        radius: 6,
        maxRadius,
        color,
        life: 0.32,
        maxLife: 0.32
    });
}
function addLaserBeam(state, orientation, x1, y1, x2, y2, color) {
    state.effects.lasers.push({
        orientation,
        x1,
        y1,
        x2,
        y2,
        color,
        life: 0.22,
        maxLife: 0.22
    });
}
// --- Wave Generation ---
export function spawnWaveRow(state, targetRow = 1) {
    const wave = state.wave;
    const stats = computeBuildStats(state);
    const baseHp = Math.max(2, Math.round((2.2 + wave * 2.1 + Math.pow(Math.max(0, wave - 4), 1.32) * 0.85) *
        (0.75 + stats.baseDamage * 0.28)));
    const occupied = new Set(state.bricks.filter((b) => b.row === targetRow).map((b) => b.col));
    const freeCols = [];
    for (let c = 0; c < GRID_COLS; c++) {
        if (!occupied.has(c))
            freeCols.push(c);
    }
    if (freeCols.length === 0)
        return;
    for (let i = freeCols.length - 1; i > 0; i--) {
        const j = Math.floor(rand(state) * (i + 1));
        const tmp = freeCols[i];
        freeCols[i] = freeCols[j];
        freeCols[j] = tmp;
    }
    let cursor = 0;
    if (cursor < freeCols.length && (wave <= 8 || rand(state) < 0.78)) {
        const col = freeCols[cursor++];
        state.bricks.push({
            id: state.nextEntityId++,
            col,
            row: targetRow,
            type: BRICK_TYPES.ORB,
            hp: 1,
            maxHp: 1,
            orientation: null,
            frozen: false,
            burning: false,
            vulnerable: false,
            hitFlash: 0
        });
    }
    const hasRelicCore = state.bricks.some((b) => b.type === BRICK_TYPES.RELIC_CORE);
    if (cursor < freeCols.length &&
        !hasRelicCore &&
        wave >= 4 &&
        (wave % 4 === 0 || rand(state) < 0.14)) {
        const col = freeCols[cursor++];
        const coreHp = Math.round(baseHp * 1.45);
        state.bricks.push({
            id: state.nextEntityId++,
            col,
            row: targetRow,
            type: BRICK_TYPES.RELIC_CORE,
            hp: coreHp,
            maxHp: coreHp,
            orientation: null,
            frozen: false,
            burning: false,
            vulnerable: false,
            hitFlash: 0
        });
    }
    const diamondCount = state.bricks.filter((b) => b.type === BRICK_TYPES.DIAMOND).length;
    if (cursor < freeCols.length && wave >= 2 && diamondCount < 2 && rand(state) < 0.42) {
        const col = freeCols[cursor++];
        state.bricks.push({
            id: state.nextEntityId++,
            col,
            row: targetRow,
            type: BRICK_TYPES.DIAMOND,
            hp: 3,
            maxHp: 3,
            orientation: null,
            frozen: false,
            burning: false,
            vulnerable: false,
            hitFlash: 0
        });
    }
    const minBricks = wave === 1 ? 3 : Math.min(4, 2 + Math.floor(wave / 5));
    const maxBricks = Math.min(GRID_COLS - cursor, wave <= 2 ? 4 : 5);
    const brickCount = Math.max(1, Math.min(freeCols.length - cursor, minBricks + Math.floor(rand(state) * Math.max(1, maxBricks - minBricks + 1))));
    for (let i = 0; i < brickCount && cursor < freeCols.length; i++) {
        const col = freeCols[cursor++];
        const roll = rand(state);
        let type = BRICK_TYPES.SQUARE;
        let orientation = null;
        let hpMult = 0.85 + rand(state) * 0.35;
        if (wave >= 3 && roll < 0.22) {
            type = BRICK_TYPES.HEX;
            hpMult = 1.45 + rand(state) * 0.35;
        }
        else if (roll < 0.48) {
            type = BRICK_TYPES.TRIANGLE;
            orientation = TRI_ORIENTATIONS[Math.floor(rand(state) * TRI_ORIENTATIONS.length)];
            hpMult = 0.78 + rand(state) * 0.28;
        }
        const hp = Math.max(2, Math.round(baseHp * hpMult));
        state.bricks.push({
            id: state.nextEntityId++,
            col,
            row: targetRow,
            type,
            hp,
            maxHp: hp,
            orientation,
            frozen: false,
            burning: false,
            vulnerable: false,
            hitFlash: 0
        });
    }
}
// --- Aiming & Launch Controls ---
export function updateAimFromPointer(state, px, py) {
    if (state.phase !== STATES.AIMING)
        return;
    const dx = px - state.launchX;
    const dy = py - LAUNCH_Y;
    const dist = Math.hypot(dx, dy);
    if (dy > -12 || dist < CANCEL_AIM_MARGIN) {
        state.aiming = true;
        state.aimCancelled = true;
        return;
    }
    let angle = Math.atan2(dy, dx);
    if (angle < MIN_AIM_ANGLE)
        angle = MIN_AIM_ANGLE;
    if (angle > MAX_AIM_ANGLE)
        angle = MAX_AIM_ANGLE;
    state.aiming = true;
    state.aimCancelled = false;
    state.aimAngle = angle;
}
export function cancelAim(state) {
    state.aiming = false;
    state.aimCancelled = false;
}
export function computeAimPreview(state, angle = state.aimAngle) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const p0 = { x: state.launchX, y: LAUNCH_Y };
    const firstHit = castRay(p0.x, p0.y, dx, dy, state.bricks, 640);
    const p1 = { x: firstHit.x, y: firstHit.y };
    if (!firstHit.hit) {
        return { points: [p0, p1], reflected: false };
    }
    const dot = dx * firstHit.nx + dy * firstHit.ny;
    const rdx = dx - 2 * dot * firstHit.nx;
    const rdy = dy - 2 * dot * firstHit.ny;
    const secondHit = castRay(p1.x + firstHit.nx * 0.5, p1.y + firstHit.ny * 0.5, rdx, rdy, state.bricks, 130);
    const p2 = { x: secondHit.x, y: secondHit.y };
    return { points: [p0, p1, p2], reflected: true };
}
export function fireVolley(state, angle = state.aimAngle) {
    if (state.phase !== STATES.AIMING)
        return false;
    const clamped = Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, angle));
    state.aiming = false;
    state.aimCancelled = false;
    state.phase = STATES.FIRING;
    state.launchAngle = clamped;
    state.ballsToLaunch = state.ballCount;
    state.launchedCount = 0;
    state.launchTimer = 0;
    state.nextLaunchX = null;
    state.pendingBallGain = 0;
    state.turnCombo = 0;
    state.turnHitCount = 0;
    pushEvent(state, { type: 'fire', count: state.ballCount });
    return true;
}
export function setSpeedMultiplier(state, mult) {
    state.speedMultiplier = mult;
}
export function cycleSpeedMultiplier(state) {
    state.speedMultiplier = state.speedMultiplier === 1 ? 2 : state.speedMultiplier === 2 ? 4 : 1;
    return state.speedMultiplier;
}
export function recallBalls(state) {
    if (state.phase !== STATES.FIRING)
        return false;
    state.ballsToLaunch = 0;
    const targetX = state.nextLaunchX !== null ? state.nextLaunchX : state.launchX;
    state.nextLaunchX = targetX;
    state.balls = state.balls.filter((b) => b.isMain);
    for (const ball of state.balls) {
        ball.recalling = true;
    }
    pushEvent(state, { type: 'recall' });
    if (state.balls.length === 0) {
        resolveTurn(state);
    }
    return true;
}
// --- Combat & Synergy Execution ---
function spawnMiniPhoton(state, x, y, angle, damageMult, bouncesLeft = 4) {
    const miniCount = state.balls.reduce((acc, b) => acc + (b.isMain ? 0 : 1), 0);
    if (miniCount >= MAX_MINI_BALLS)
        return;
    state.balls.push({
        id: state.nextEntityId++,
        x,
        y,
        vx: Math.cos(angle) * BALL_SPEED * 1.05,
        vy: Math.sin(angle) * BALL_SPEED * 1.05,
        radius: MINI_BALL_RADIUS,
        isMain: false,
        volleyIndex: -1,
        usedFirstLaser: true,
        bouncesLeft,
        damageMult,
        lowVyBounces: 0,
        age: 0,
        recalling: false,
        diamondCooldowns: {},
        trail: []
    });
}
function triggerLaser(state, orientation, rowOrCol, stats) {
    const dmg = Math.max(1, Math.round(stats.baseDamage * 2.4 * stats.laserDamageMult));
    if (orientation === 'h') {
        const sample = cellRect(0, rowOrCol);
        addLaserBeam(state, 'h', 6, sample.cy, BOARD_W - 6, sample.cy, '#f472b6');
        pushEvent(state, { type: 'laser', orientation: 'h' });
        const targets = state.bricks.filter((b) => b.row === rowOrCol && b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND);
        for (const target of targets) {
            const rect = cellRect(target.col, target.row);
            if (stats.laserVulnerable)
                target.vulnerable = true;
            applyBrickDamage(state, target, dmg, 'laser', rect.cx, rect.cy);
        }
    }
    else {
        const sample = cellRect(rowOrCol, 0);
        addLaserBeam(state, 'v', sample.cx, 8, sample.cx, LAUNCH_Y - 12, '#e879f9');
        pushEvent(state, { type: 'laser', orientation: 'v' });
        const targets = state.bricks.filter((b) => b.col === rowOrCol && b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND);
        for (const target of targets) {
            const rect = cellRect(target.col, target.row);
            if (stats.laserVulnerable)
                target.vulnerable = true;
            applyBrickDamage(state, target, dmg, 'laser', rect.cx, rect.cy);
        }
    }
}
function triggerNovaBlast(state, centerCol, centerRow, damage, spreadBurn = false) {
    const origin = cellRect(centerCol, centerRow);
    addShockwave(state, origin.cx, origin.cy, 88, '#fb923c');
    state.effects.shake = Math.min(7, state.effects.shake + 2.5);
    pushEvent(state, { type: 'nova' });
    const neighbors = state.bricks.filter((b) => b.hp > 0 &&
        b.type !== BRICK_TYPES.ORB &&
        b.type !== BRICK_TYPES.DIAMOND &&
        Math.abs(b.col - centerCol) <= 1 &&
        Math.abs(b.row - centerRow) <= 1 &&
        !(b.col === centerCol && b.row === centerRow));
    for (const nb of neighbors) {
        if (spreadBurn)
            nb.burning = true;
        const rect = cellRect(nb.col, nb.row);
        applyBrickDamage(state, nb, damage, 'blast', rect.cx, rect.cy);
    }
}
function applyBrickDamage(state, brick, rawDamage, source, hitX, hitY, ball = null) {
    if (brick.hp <= 0)
        return { killed: false, crit: false };
    const stats = computeBuildStats(state);
    let dmg = rawDamage;
    let isCrit = false;
    if (source === 'photon' && stats.critChance > 0 && rand(state) < stats.critChance) {
        isCrit = true;
        dmg = Math.round(dmg * stats.critMult);
    }
    if (brick.frozen && stats.brittleMult > 1) {
        dmg = Math.round(dmg * stats.brittleMult);
    }
    if (brick.vulnerable) {
        dmg = Math.round(dmg * 1.25);
    }
    dmg = Math.max(1, Math.round(dmg));
    brick.hp -= dmg;
    brick.hitFlash = 1;
    state.turnCombo += 1;
    if (state.turnCombo > state.maxCombo)
        state.maxCombo = state.turnCombo;
    state.score += dmg * (1 + Math.min(4, Math.floor(state.turnCombo / 15)));
    if (isCrit) {
        addFloatingText(state, hitX, hitY - 6, `${dmg}!`, '#fde047', 1.2);
        addParticles(state, hitX, hitY, '#fde047', 7, 160);
    }
    else if (source === 'laser') {
        addFloatingText(state, hitX, hitY - 4, `${dmg}`, '#f472b6', 0.95);
    }
    else if (source === 'burn') {
        addFloatingText(state, hitX, hitY - 4, `-${dmg}`, '#fb923c', 0.9);
    }
    if (source === 'photon') {
        state.turnHitCount += 1;
        state.totalHitCount += 1;
        if (stats.burnDamage > 0) {
            brick.burning = true;
        }
        if (stats.freezeChance > 0 && !brick.frozen && rand(state) < stats.freezeChance) {
            brick.frozen = true;
            addParticles(state, hitX, hitY, '#67e8f9', 6, 100);
            pushEvent(state, { type: 'freeze' });
        }
        if (isCrit && brick.frozen && (state.relics.brittle_shatter ?? 0) > 0) {
            const nb = state.bricks.find((b) => b.id !== brick.id &&
                !b.frozen &&
                b.type !== BRICK_TYPES.ORB &&
                Math.abs(b.col - brick.col) <= 1 &&
                Math.abs(b.row - brick.row) <= 1);
            if (nb)
                nb.frozen = true;
        }
        if (ball && ball.isMain && stats.splitChance > 0 && rand(state) < stats.splitChance) {
            const baseA = Math.atan2(ball.vy, ball.vx);
            const offset = (rand(state) < 0.5 ? 1 : -1) * (0.35 + rand(state) * 0.45);
            spawnMiniPhoton(state, hitX, hitY, baseA + offset, stats.miniDamageMult, 4);
        }
        if (stats.echoEvery > 0 && state.turnCombo % stats.echoEvery === 0) {
            const echoAngle = -Math.PI * 0.25 - rand(state) * Math.PI * 0.5;
            spawnMiniPhoton(state, hitX, hitY, echoAngle, stats.miniDamageMult, 4);
        }
        if (ball && ball.isMain && !ball.usedFirstLaser && ball.volleyIndex < stats.firstLaserCount) {
            ball.usedFirstLaser = true;
            triggerLaser(state, 'h', brick.row, stats);
        }
        if (stats.verticalLaserEvery > 0 && state.turnHitCount % stats.verticalLaserEvery === 0) {
            triggerLaser(state, 'v', brick.col, stats);
        }
    }
    let killed = false;
    if (brick.hp <= 0) {
        killed = true;
        brick.hp = 0;
        state.bricksBroken += 1;
        state.score +=
            brick.type === BRICK_TYPES.HEX ? 40 : brick.type === BRICK_TYPES.RELIC_CORE ? 120 : 15;
        const rect = cellRect(brick.col, brick.row);
        const shardColor = brick.type === BRICK_TYPES.RELIC_CORE
            ? '#facc15'
            : brick.type === BRICK_TYPES.HEX
                ? '#a78bfa'
                : brick.frozen
                    ? '#67e8f9'
                    : '#38bdf8';
        addParticles(state, rect.cx, rect.cy, shardColor, 14, 180);
        pushEvent(state, { type: 'shatter', brickType: brick.type, combo: state.turnCombo });
        if (brick.type === BRICK_TYPES.RELIC_CORE) {
            state.pendingBonusUpgrade += 1;
            addLocalizedFloatingText(state, rect.cx, rect.cy, 'canvas.bonusUpgrade', '#fde047', 1.2);
            addShockwave(state, rect.cx, rect.cy, 110, '#facc15');
        }
        if (stats.novaDamage > 0 && source !== 'blast') {
            triggerNovaBlast(state, brick.col, brick.row, stats.novaDamage, false);
        }
        if (stats.chainDetonate > 0 && brick.burning && source !== 'chain') {
            const chainDmg = Math.max(1, Math.round(stats.baseDamage * (1.8 + stats.chainDetonate)));
            const origin = cellRect(brick.col, brick.row);
            addShockwave(state, origin.cx, origin.cy, 74, '#f97316');
            const neighbors = state.bricks.filter((b) => b.hp > 0 &&
                b.id !== brick.id &&
                b.type !== BRICK_TYPES.ORB &&
                b.type !== BRICK_TYPES.DIAMOND &&
                Math.abs(b.col - brick.col) <= 1 &&
                Math.abs(b.row - brick.row) <= 1);
            for (const nb of neighbors) {
                nb.burning = true;
                const nRect = cellRect(nb.col, nb.row);
                applyBrickDamage(state, nb, chainDmg, 'chain', nRect.cx, nRect.cy);
            }
        }
    }
    else {
        pushEvent(state, {
            type: 'hit',
            combo: state.turnCombo,
            crit: isCrit,
            brickType: brick.type
        });
    }
    return { killed, crit: isCrit };
}
// --- Anti-Stuck Guard ---
export function enforceAntiStuck(ball, state) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 1e-3)
        return false;
    if (Math.abs(ball.vy) < speed * STUCK_VY_RATIO) {
        ball.lowVyBounces += 1;
        if (ball.lowVyBounces >= STUCK_BOUNCE_LIMIT) {
            const dirX = ball.vx >= 0 ? 1 : -1;
            const newAngle = dirX > 0 ? STUCK_DEFLECT_ANGLE : Math.PI - STUCK_DEFLECT_ANGLE;
            ball.vx = Math.cos(newAngle) * speed;
            ball.vy = Math.abs(Math.sin(newAngle)) * speed;
            ball.lowVyBounces = 0;
            addParticles(state, ball.x, ball.y, '#67e8f9', 5, 90);
            pushEvent(state, { type: 'deflect' });
            return true;
        }
    }
    else {
        ball.lowVyBounces = 0;
    }
    return false;
}
// --- Physics Step ---
function stepEffects(state, dt) {
    const fx = state.effects;
    if (fx.shake > 0)
        fx.shake = Math.max(0, fx.shake - dt * 22);
    if (fx.shieldFlash > 0)
        fx.shieldFlash = Math.max(0, fx.shieldFlash - dt * 2.2);
    for (let i = fx.particles.length - 1; i >= 0; i--) {
        const p = fx.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0)
            fx.particles.splice(i, 1);
    }
    for (let i = fx.lasers.length - 1; i >= 0; i--) {
        const l = fx.lasers[i];
        l.life -= dt;
        if (l.life <= 0)
            fx.lasers.splice(i, 1);
    }
    for (let i = fx.shockwaves.length - 1; i >= 0; i--) {
        const sw = fx.shockwaves[i];
        sw.life -= dt;
        const t = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.radius = 6 + (sw.maxRadius - 6) * t;
        if (sw.life <= 0)
            fx.shockwaves.splice(i, 1);
    }
    for (let i = fx.floatingTexts.length - 1; i >= 0; i--) {
        const ft = fx.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0)
            fx.floatingTexts.splice(i, 1);
    }
    for (const brick of state.bricks) {
        if (brick.hitFlash > 0)
            brick.hitFlash = Math.max(0, brick.hitFlash - dt * 6);
    }
}
export function step(state, dt) {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    stepEffects(state, clampedDt);
    if (state.phase !== STATES.FIRING) {
        return;
    }
    const simDt = clampedDt * state.speedMultiplier;
    const substeps = Math.max(2, Math.min(32, Math.ceil((BALL_SPEED * simDt) / MAX_SUBSTEP_DIST)));
    const subDt = simDt / substeps;
    const stats = computeBuildStats(state);
    for (let s = 0; s < substeps; s++) {
        if (state.ballsToLaunch > 0) {
            state.launchTimer -= subDt;
            while (state.ballsToLaunch > 0 && state.launchTimer <= 0) {
                const idx = state.launchedCount;
                state.balls.push({
                    id: state.nextEntityId++,
                    x: state.launchX,
                    y: LAUNCH_Y,
                    vx: Math.cos(state.launchAngle) * BALL_SPEED,
                    vy: Math.sin(state.launchAngle) * BALL_SPEED,
                    radius: BALL_RADIUS,
                    isMain: true,
                    volleyIndex: idx,
                    usedFirstLaser: false,
                    bouncesLeft: Infinity,
                    damageMult: 1,
                    lowVyBounces: 0,
                    age: 0,
                    recalling: false,
                    diamondCooldowns: {},
                    trail: []
                });
                state.ballsToLaunch -= 1;
                state.launchedCount += 1;
                state.launchTimer += LAUNCH_INTERVAL;
            }
        }
        for (let bi = state.balls.length - 1; bi >= 0; bi--) {
            const ball = state.balls[bi];
            ball.age += subDt;
            for (const key of Object.keys(ball.diamondCooldowns)) {
                const numKey = Number(key);
                ball.diamondCooldowns[numKey] -= subDt;
                if (ball.diamondCooldowns[numKey] <= 0)
                    delete ball.diamondCooldowns[numKey];
            }
            if (ball.age > BALL_MAX_LIFETIME) {
                if (ball.isMain) {
                    ball.recalling = true;
                }
                else {
                    state.balls.splice(bi, 1);
                    continue;
                }
            }
            if (ball.recalling) {
                const tx = state.nextLaunchX !== null ? state.nextLaunchX : state.launchX;
                const dx = tx - ball.x;
                const dy = LAUNCH_Y - ball.y;
                const dist = Math.hypot(dx, dy);
                const zipDist = 1400 * subDt;
                if (dist <= zipDist + 4) {
                    state.balls.splice(bi, 1);
                    continue;
                }
                ball.x += (dx / dist) * zipDist;
                ball.y += (dy / dist) * zipDist;
                continue;
            }
            ball.x += ball.vx * subDt;
            ball.y += ball.vy * subDt;
            if (s === substeps - 1) {
                ball.trail.push({ x: ball.x, y: ball.y });
                if (ball.trail.length > 7)
                    ball.trail.shift();
            }
            let wallBounced = false;
            if (ball.x - ball.radius < 0) {
                ball.x = ball.radius;
                ball.vx = Math.abs(ball.vx);
                wallBounced = true;
            }
            else if (ball.x + ball.radius > BOARD_W) {
                ball.x = BOARD_W - ball.radius;
                ball.vx = -Math.abs(ball.vx);
                wallBounced = true;
            }
            if (ball.y - ball.radius < 0) {
                ball.y = ball.radius;
                ball.vy = Math.abs(ball.vy);
                wallBounced = true;
            }
            if (wallBounced) {
                enforceAntiStuck(ball, state);
                if (!ball.isMain) {
                    ball.bouncesLeft -= 1;
                    if (ball.bouncesLeft <= 0) {
                        state.balls.splice(bi, 1);
                        continue;
                    }
                }
            }
            if (ball.y + ball.radius >= LAUNCH_Y && ball.vy > 0) {
                if (ball.isMain && state.nextLaunchX === null) {
                    state.nextLaunchX = Math.max(LAUNCH_MIN_X, Math.min(LAUNCH_MAX_X, ball.x));
                }
                state.balls.splice(bi, 1);
                continue;
            }
            let ballRemoved = false;
            for (let k = state.bricks.length - 1; k >= 0; k--) {
                const brick = state.bricks[k];
                if (brick.hp <= 0)
                    continue;
                const rect = cellRect(brick.col, brick.row);
                if (ball.x + ball.radius < rect.x - 2 ||
                    ball.x - ball.radius > rect.x + rect.w + 2 ||
                    ball.y + ball.radius < rect.y - 2 ||
                    ball.y - ball.radius > rect.y + rect.h + 2) {
                    continue;
                }
                if (brick.type === BRICK_TYPES.ORB) {
                    const dist = Math.hypot(ball.x - rect.cx, ball.y - rect.cy);
                    if (dist < ball.radius + 11) {
                        brick.hp = 0;
                        state.pendingBallGain += 1;
                        addParticles(state, rect.cx, rect.cy, '#34d399', 10, 140);
                        addLocalizedFloatingText(state, rect.cx, rect.cy, 'canvas.orbGain', '#34d399', 1.05);
                        pushEvent(state, { type: 'orb' });
                    }
                    continue;
                }
                if (brick.type === BRICK_TYPES.DIAMOND) {
                    if (ball.diamondCooldowns[brick.id])
                        continue;
                    const dist = Math.hypot(ball.x - rect.cx, ball.y - rect.cy);
                    if (dist < ball.radius + 13) {
                        ball.diamondCooldowns[brick.id] = 0.16;
                        brick.hitFlash = 1;
                        brick.hp -= 1;
                        const baseA = Math.atan2(ball.vy, ball.vx);
                        const spawnTotal = 1 + stats.diamondBonusSpawns;
                        for (let m = 0; m < spawnTotal; m++) {
                            const spread = (m % 2 === 0 ? 1 : -1) * (0.38 + m * 0.22);
                            spawnMiniPhoton(state, rect.cx, rect.cy, baseA + spread, stats.miniDamageMult, 4);
                        }
                        addParticles(state, rect.cx, rect.cy, '#38bdf8', 9, 150);
                        pushEvent(state, { type: 'prism_split' });
                    }
                    continue;
                }
                const verts = getBrickPolygon(brick);
                const hit = circleVsPolygon(ball.x, ball.y, ball.radius, verts);
                if (!hit)
                    continue;
                const photonDmg = Math.max(1, Math.round(stats.baseDamage * ball.damageMult));
                const result = applyBrickDamage(state, brick, photonDmg, 'photon', hit.hitX, hit.hitY, ball);
                const shouldPierce = result.killed && result.crit && (state.relics.critical_lens ?? 0) > 0;
                if (!shouldPierce) {
                    ball.x += hit.nx * hit.penetration;
                    ball.y += hit.ny * hit.penetration;
                    const dot = ball.vx * hit.nx + ball.vy * hit.ny;
                    if (dot < 0) {
                        ball.vx -= 2 * dot * hit.nx;
                        ball.vy -= 2 * dot * hit.ny;
                    }
                    enforceAntiStuck(ball, state);
                }
                if (!ball.isMain) {
                    ball.bouncesLeft -= 1;
                    if (ball.bouncesLeft <= 0) {
                        state.balls.splice(bi, 1);
                        ballRemoved = true;
                        break;
                    }
                }
                break;
            }
            if (ballRemoved)
                continue;
        }
        state.bricks = state.bricks.filter((b) => b.hp > 0);
        if (state.ballsToLaunch === 0 && state.balls.length === 0) {
            resolveTurn(state);
            return;
        }
    }
}
// --- Turn Resolution & Wave Progression ---
export function resolveTurn(state) {
    if (state.phase === STATES.GAMEOVER)
        return;
    state.phase = STATES.RESOLVING;
    const stats = computeBuildStats(state);
    if (state.nextLaunchX !== null) {
        state.launchX = Math.max(LAUNCH_MIN_X, Math.min(LAUNCH_MAX_X, state.nextLaunchX));
        state.nextLaunchX = null;
    }
    if (state.pendingBallGain > 0) {
        state.ballCount += state.pendingBallGain;
        state.pendingBallGain = 0;
    }
    if (stats.burnDamage > 0) {
        const burningBricks = state.bricks.filter((b) => b.burning && b.hp > 0);
        for (const b of burningBricks) {
            const rect = cellRect(b.col, b.row);
            applyBrickDamage(state, b, stats.burnDamage, 'burn', rect.cx, rect.cy);
        }
        state.bricks = state.bricks.filter((b) => b.hp > 0);
    }
    if (stats.gravityEvery > 0 && state.wave % stats.gravityEvery === 0) {
        const solidBricks = state.bricks.filter((b) => b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND);
        if (solidBricks.length > 0) {
            const maxRow = solidBricks.reduce((m, b) => Math.max(m, b.row), 0);
            let frozeAny = false;
            for (const b of solidBricks) {
                if (b.row >= maxRow - 1) {
                    b.frozen = true;
                    frozeAny = true;
                }
            }
            if (frozeAny) {
                pushEvent(state, { type: 'freeze' });
            }
        }
    }
    for (const brick of state.bricks) {
        if (brick.frozen) {
            brick.frozen = false;
        }
        else {
            brick.row += 1;
        }
    }
    state.bricks = state.bricks.filter((b) => !((b.type === BRICK_TYPES.ORB || b.type === BRICK_TYPES.DIAMOND) && b.row >= DANGER_ROW));
    const breached = state.bricks.some((b) => b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND && b.row >= DANGER_ROW);
    if (breached) {
        if (state.shields > 0) {
            state.shields -= 1;
            state.effects.shieldFlash = 1;
            state.effects.shake = 7;
            for (const b of state.bricks) {
                if (b.row >= WARN_ROW) {
                    const r = cellRect(b.col, b.row);
                    addParticles(state, r.cx, r.cy, '#a78bfa', 14, 210);
                }
            }
            state.bricks = state.bricks.filter((b) => b.row < WARN_ROW);
            addLocalizedFloatingText(state, BOARD_W * 0.5, LAUNCH_Y - 40, 'canvas.shieldSave', '#c4b5fd', 1.2);
            pushEvent(state, { type: 'shield_save' });
        }
        else {
            state.phase = STATES.GAMEOVER;
            pushEvent(state, { type: 'gameover', wave: state.wave, score: state.score });
            return;
        }
    }
    const remainingSolid = state.bricks.some((b) => b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND);
    if (!remainingSolid) {
        const clearBonus = state.wave * 50;
        state.score += clearBonus;
        addLocalizedFloatingText(state, BOARD_W * 0.5, BOARD_H * 0.4, 'canvas.boardClear', '#38bdf8', 1.2, {
            bonus: clearBonus
        });
    }
    const completedWave = state.wave;
    state.wave += 1;
    spawnWaveRow(state, 1);
    const scheduledUpgrade = completedWave % UPGRADE_WAVE_INTERVAL === 0;
    if (scheduledUpgrade || state.pendingBonusUpgrade > 0) {
        const reason = state.pendingBonusUpgrade > 0 ? 'relic_core' : 'wave';
        if (state.pendingBonusUpgrade > 0)
            state.pendingBonusUpgrade -= 1;
        const choices = rollUpgradeChoices(state, () => rand(state), 3);
        if (choices.length > 0) {
            state.upgradeChoices = choices;
            state.upgradeReason = reason;
            state.phase = STATES.UPGRADE;
            pushEvent(state, { type: 'upgrade_ready', reason });
            return;
        }
    }
    state.phase = STATES.AIMING;
    pushEvent(state, { type: 'turn_ready', wave: state.wave });
}
export function chooseUpgrade(state, upgradeId) {
    if (state.phase !== STATES.UPGRADE)
        return false;
    if (!state.upgradeChoices.includes(upgradeId))
        return false;
    const applied = applyUpgradeToState(state, upgradeId);
    if (!applied)
        return false;
    state.upgradeChoices = [];
    pushEvent(state, { type: 'upgrade_picked', upgradeId });
    if (state.pendingBonusUpgrade > 0) {
        state.pendingBonusUpgrade -= 1;
        const nextChoices = rollUpgradeChoices(state, () => rand(state), 3);
        if (nextChoices.length > 0) {
            state.upgradeChoices = nextChoices;
            state.upgradeReason = 'relic_core';
            return true;
        }
    }
    state.phase = STATES.AIMING;
    return true;
}
export function hasDangerWarning(state) {
    return state.bricks.some((b) => b.type !== BRICK_TYPES.ORB && b.type !== BRICK_TYPES.DIAMOND && b.row >= WARN_ROW);
}
// --- Serialization (Save / Load) ---
export function serializeState(state) {
    const resumablePhase = state.phase === STATES.UPGRADE || state.phase === STATES.GAMEOVER ? state.phase : STATES.AIMING;
    return {
        version: 1,
        mode: state.mode,
        dailyKey: state.dailyKey,
        coreId: state.coreId,
        seed: state.seed,
        rngState: state.rngState,
        phase: resumablePhase,
        wave: state.wave,
        score: state.score,
        bricksBroken: state.bricksBroken,
        ballCount: state.ballCount,
        baseDamage: state.baseDamage,
        shields: state.shields,
        relics: { ...state.relics },
        launchX: state.launchX,
        speedMultiplier: state.speedMultiplier,
        maxCombo: state.maxCombo,
        totalHitCount: state.totalHitCount,
        pendingBonusUpgrade: state.pendingBonusUpgrade,
        nextEntityId: state.nextEntityId,
        upgradeChoices: [...state.upgradeChoices],
        upgradeReason: state.upgradeReason,
        bricks: state.bricks.map((b) => ({
            id: b.id,
            col: b.col,
            row: b.row,
            type: b.type,
            hp: b.hp,
            maxHp: b.maxHp,
            orientation: b.orientation,
            frozen: Boolean(b.frozen),
            burning: Boolean(b.burning),
            vulnerable: Boolean(b.vulnerable)
        }))
    };
}
export function deserializeState(snap) {
    if (!snap || typeof snap !== 'object')
        return null;
    const raw = snap;
    if (raw.version !== 1 || !Array.isArray(raw.bricks) || typeof raw.wave !== 'number' || raw.wave < 1) {
        return null;
    }
    const validPhase = raw.phase === STATES.UPGRADE &&
        Array.isArray(raw.upgradeChoices) &&
        raw.upgradeChoices.length > 0
        ? STATES.UPGRADE
        : raw.phase === STATES.GAMEOVER
            ? STATES.GAMEOVER
            : STATES.AIMING;
    const speed = raw.speedMultiplier === 2 || raw.speedMultiplier === 4 ? raw.speedMultiplier : 1;
    const bricks = raw.bricks
        .filter((b) => b && typeof b.col === 'number' && typeof b.row === 'number' && b.hp > 0)
        .map((b, i) => ({
        id: Number(b.id) || i + 1,
        col: Math.max(0, Math.min(GRID_COLS - 1, Math.floor(b.col))),
        row: Math.max(0, Math.min(DANGER_ROW, Math.floor(b.row))),
        type: ALL_BRICK_TYPES.includes(b.type) ? b.type : BRICK_TYPES.SQUARE,
        hp: Math.max(1, Math.floor(b.hp)),
        maxHp: Math.max(1, Math.floor(b.maxHp || b.hp)),
        orientation: b.orientation && TRI_ORIENTATIONS.includes(b.orientation) ? b.orientation : null,
        frozen: Boolean(b.frozen),
        burning: Boolean(b.burning),
        vulnerable: Boolean(b.vulnerable),
        hitFlash: 0
    }));
    return {
        version: 1,
        mode: raw.mode === GAME_MODES.DAILY ? GAME_MODES.DAILY : GAME_MODES.ENDLESS,
        dailyKey: typeof raw.dailyKey === 'string' ? raw.dailyKey : null,
        coreId: isPrismCoreId(raw.coreId) ? raw.coreId : 'scatter',
        seed: (Number(raw.seed) || 1) >>> 0,
        rngState: (Number(raw.rngState) || 1) >>> 0,
        phase: validPhase,
        wave: Math.max(1, Math.floor(raw.wave)),
        score: Math.max(0, Math.floor(Number(raw.score) || 0)),
        bricksBroken: Math.max(0, Math.floor(Number(raw.bricksBroken) || 0)),
        ballCount: Math.max(1, Math.floor(Number(raw.ballCount) || 5)),
        baseDamage: Math.max(1, Math.floor(Number(raw.baseDamage) || 1)),
        shields: Math.max(0, Math.min(3, Math.floor(Number(raw.shields) || 0))),
        relics: raw.relics && typeof raw.relics === 'object' ? { ...raw.relics } : {},
        launchX: Math.max(LAUNCH_MIN_X, Math.min(LAUNCH_MAX_X, Number(raw.launchX) || BOARD_W * 0.5)),
        nextLaunchX: null,
        speedMultiplier: speed,
        aiming: false,
        aimAngle: -Math.PI * 0.5,
        aimCancelled: false,
        balls: [],
        ballsToLaunch: 0,
        launchTimer: 0,
        launchAngle: -Math.PI * 0.5,
        launchedCount: 0,
        pendingBallGain: 0,
        pendingBonusUpgrade: Math.max(0, Math.floor(Number(raw.pendingBonusUpgrade) || 0)),
        turnCombo: 0,
        maxCombo: Math.max(0, Math.floor(Number(raw.maxCombo) || 0)),
        turnHitCount: 0,
        totalHitCount: Math.max(0, Math.floor(Number(raw.totalHitCount) || 0)),
        nextEntityId: Math.max(1, Math.floor(Number(raw.nextEntityId) || raw.bricks.length + 1)),
        bricks,
        upgradeChoices: validPhase === STATES.UPGRADE && raw.upgradeChoices ? [...raw.upgradeChoices] : [],
        upgradeReason: raw.upgradeReason === 'relic_core' ? 'relic_core' : 'wave',
        effects: {
            particles: [],
            lasers: [],
            shockwaves: [],
            floatingTexts: [],
            shake: 0,
            shieldFlash: 0
        },
        events: []
    };
}
