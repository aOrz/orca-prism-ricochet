// Prism Ricochet - Fault-Tolerant Persistence Adapter
import { isLocalePref } from "./i18n.js";
import { isPrismCoreId } from "./upgrades.js";
const SAVE_KEY = 'prism_ricochet_run_v1';
const RECORDS_KEY = 'prism_ricochet_records_v1';
const PREFS_KEY = 'prism_ricochet_prefs_v1';
export function createMemoryStorage() {
    const map = new Map();
    return {
        getItem(k) {
            return map.has(k) ? (map.get(k) ?? null) : null;
        },
        setItem(k, v) {
            map.set(k, String(v));
        },
        removeItem(k) {
            map.delete(k);
        }
    };
}
function resolveDefaultBackend() {
    try {
        if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
            const probe = '__prism_probe__';
            globalThis.localStorage.setItem(probe, '1');
            globalThis.localStorage.removeItem(probe);
            return globalThis.localStorage;
        }
    }
    catch {
        // Restricted or quota-exceeded environment: gracefully fall back to memory
    }
    return createMemoryStorage();
}
export function createStorageAdapter(backend = resolveDefaultBackend()) {
    const fallback = createMemoryStorage();
    function safeRead(key) {
        try {
            const raw = backend.getItem(key);
            if (raw == null)
                return null;
            return JSON.parse(raw);
        }
        catch {
            try {
                const rawFallback = fallback.getItem(key);
                return rawFallback ? JSON.parse(rawFallback) : null;
            }
            catch {
                return null;
            }
        }
    }
    function safeWrite(key, value) {
        const encoded = JSON.stringify(value);
        try {
            fallback.setItem(key, encoded);
        }
        catch {
            // ignore
        }
        try {
            backend.setItem(key, encoded);
            return true;
        }
        catch {
            return false;
        }
    }
    function safeRemove(key) {
        try {
            fallback.removeItem(key);
        }
        catch {
            // ignore
        }
        try {
            backend.removeItem(key);
        }
        catch {
            // ignore
        }
    }
    function defaultRecords() {
        return {
            version: 1,
            endless: { bestWave: 0, bestScore: 0, bestCombo: 0 },
            daily: {},
            totalRuns: 0,
            totalBricksBroken: 0
        };
    }
    function loadRecords() {
        const data = safeRead(RECORDS_KEY);
        if (!data || typeof data !== 'object')
            return defaultRecords();
        const raw = data;
        const base = defaultRecords();
        if (raw.endless && typeof raw.endless === 'object') {
            const e = raw.endless;
            base.endless.bestWave = Math.max(0, Number(e.bestWave) || 0);
            base.endless.bestScore = Math.max(0, Number(e.bestScore) || 0);
            base.endless.bestCombo = Math.max(0, Number(e.bestCombo) || 0);
        }
        if (raw.daily && typeof raw.daily === 'object') {
            const entries = Object.entries(raw.daily).slice(-14);
            for (const [k, v] of entries) {
                if (v && typeof v === 'object') {
                    const d = v;
                    base.daily[k] = {
                        bestWave: Math.max(0, Number(d.bestWave) || 0),
                        bestScore: Math.max(0, Number(d.bestScore) || 0),
                        bestCombo: Math.max(0, Number(d.bestCombo) || 0)
                    };
                }
            }
        }
        base.totalRuns = Math.max(0, Number(raw.totalRuns) || 0);
        base.totalBricksBroken = Math.max(0, Number(raw.totalBricksBroken) || 0);
        return base;
    }
    function updateRecords({ mode, dailyKey, wave, score, maxCombo, bricksBroken = 0, runEnded = false }) {
        const rec = loadRecords();
        if (mode === 'daily' && dailyKey) {
            const prev = rec.daily[dailyKey] ?? { bestWave: 0, bestScore: 0, bestCombo: 0 };
            rec.daily[dailyKey] = {
                bestWave: Math.max(prev.bestWave, wave || 0),
                bestScore: Math.max(prev.bestScore, score || 0),
                bestCombo: Math.max(prev.bestCombo, maxCombo || 0)
            };
        }
        else {
            rec.endless.bestWave = Math.max(rec.endless.bestWave, wave || 0);
            rec.endless.bestScore = Math.max(rec.endless.bestScore, score || 0);
            rec.endless.bestCombo = Math.max(rec.endless.bestCombo, maxCombo || 0);
        }
        if (runEnded) {
            rec.totalRuns += 1;
            rec.totalBricksBroken += Math.max(0, bricksBroken);
        }
        safeWrite(RECORDS_KEY, rec);
        return rec;
    }
    function saveRun(snapshot) {
        if (!snapshot || typeof snapshot !== 'object')
            return false;
        return safeWrite(SAVE_KEY, {
            version: 1,
            savedAt: Date.now(),
            snapshot
        });
    }
    function loadRun() {
        const wrapper = safeRead(SAVE_KEY);
        if (!wrapper || typeof wrapper !== 'object')
            return null;
        const w = wrapper;
        if (w.version !== 1 || !w.snapshot || typeof w.snapshot !== 'object')
            return null;
        const snap = w.snapshot;
        if (typeof snap.wave !== 'number' || !Array.isArray(snap.bricks))
            return null;
        return {
            savedAt: Number(w.savedAt) || 0,
            snapshot: w.snapshot
        };
    }
    function clearRun() {
        safeRemove(SAVE_KEY);
    }
    function loadPrefs() {
        const data = safeRead(PREFS_KEY);
        const raw = data && typeof data === 'object' ? data : {};
        return {
            muted: Boolean(raw.muted),
            lastCoreId: isPrismCoreId(raw.lastCoreId) ? raw.lastCoreId : 'scatter',
            lastMode: raw.lastMode === 'daily' || raw.lastMode === 'endless' ? raw.lastMode : 'endless',
            locale: isLocalePref(raw.locale) ? raw.locale : 'auto'
        };
    }
    function savePrefs(partial) {
        const prev = loadPrefs();
        const merged = {
            muted: partial.muted !== undefined ? Boolean(partial.muted) : prev.muted,
            lastCoreId: partial.lastCoreId !== undefined && isPrismCoreId(partial.lastCoreId)
                ? partial.lastCoreId
                : prev.lastCoreId,
            lastMode: partial.lastMode === 'daily' || partial.lastMode === 'endless'
                ? partial.lastMode
                : prev.lastMode,
            locale: partial.locale !== undefined && isLocalePref(partial.locale) ? partial.locale : prev.locale
        };
        safeWrite(PREFS_KEY, merged);
        return merged;
    }
    return {
        loadRecords,
        updateRecords,
        saveRun,
        loadRun,
        clearRun,
        loadPrefs,
        savePrefs
    };
}
