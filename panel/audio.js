// Prism Ricochet - Procedural Web Audio API Optical Synthesizer (100% Original)
const PENTATONIC_HZ = [
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
    2093.0, 2349.32, 2637.02
];
export function createAudioEngine({ initialMuted = false } = {}) {
    let ctx = null;
    let master = null;
    let muted = Boolean(initialMuted);
    let unlocked = false;
    let lastHitMs = 0;
    function ensureContext() {
        if (muted || !unlocked)
            return null;
        if (!ctx) {
            const win = globalThis;
            const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
            if (!AudioCtx)
                return null;
            try {
                ctx = new AudioCtx();
                master = ctx.createGain();
                master.gain.value = 0.24;
                master.connect(ctx.destination);
            }
            catch {
                ctx = null;
                return null;
            }
        }
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => { });
        }
        return ctx;
    }
    function unlock() {
        unlocked = true;
        if (!muted)
            ensureContext();
    }
    function setMuted(nextMuted) {
        muted = Boolean(nextMuted);
        if (master && ctx) {
            master.gain.setTargetAtTime(muted ? 0 : 0.24, ctx.currentTime, 0.015);
        }
    }
    function isMuted() {
        return muted;
    }
    function playTone({ freq, endFreq = null, type = 'sine', duration = 0.11, gain = 0.25, delay = 0 }) {
        const c = ensureContext();
        if (!c || !master)
            return;
        const now = c.currentTime + delay;
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gain, now + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(env);
        env.connect(master);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }
    function playHit(combo = 1, crit = false) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - lastHitMs < 24)
            return;
        lastHitMs = nowMs;
        const idx = Math.min(PENTATONIC_HZ.length - 1, Math.floor((Math.max(1, combo) - 1) / 2));
        const base = PENTATONIC_HZ[idx];
        playTone({ freq: base, type: 'sine', duration: 0.09, gain: crit ? 0.28 : 0.18 });
        if (crit) {
            playTone({ freq: base * 1.5, type: 'triangle', duration: 0.14, gain: 0.18, delay: 0.015 });
        }
    }
    function playShatter(combo = 1, isRelicCore = false) {
        const idx = Math.min(PENTATONIC_HZ.length - 1, Math.floor(Math.max(0, combo) / 3) + 2);
        const root = PENTATONIC_HZ[idx];
        playTone({ freq: root, endFreq: root * 1.25, type: 'triangle', duration: 0.16, gain: 0.26 });
        playTone({
            freq: root * 2,
            endFreq: root * 1.5,
            type: 'sine',
            duration: 0.12,
            gain: 0.14,
            delay: 0.02
        });
        if (isRelicCore) {
            playTone({ freq: 880, type: 'sine', duration: 0.24, gain: 0.25, delay: 0.04 });
            playTone({ freq: 1174.66, type: 'triangle', duration: 0.28, gain: 0.24, delay: 0.11 });
            playTone({ freq: 1567.98, type: 'sine', duration: 0.34, gain: 0.22, delay: 0.18 });
        }
    }
    function playLaser() {
        playTone({ freq: 1480, endFreq: 340, type: 'sawtooth', duration: 0.18, gain: 0.16 });
        playTone({ freq: 2200, endFreq: 620, type: 'sine', duration: 0.15, gain: 0.14 });
    }
    function playNova() {
        playTone({ freq: 190, endFreq: 52, type: 'triangle', duration: 0.26, gain: 0.36 });
        playTone({ freq: 420, endFreq: 120, type: 'sawtooth', duration: 0.16, gain: 0.14 });
    }
    function playFreeze() {
        playTone({ freq: 1760, endFreq: 2349.32, type: 'sine', duration: 0.13, gain: 0.16 });
        playTone({ freq: 2637.02, type: 'sine', duration: 0.11, gain: 0.1, delay: 0.03 });
    }
    function playOrb() {
        playTone({ freq: 659.25, type: 'sine', duration: 0.1, gain: 0.22 });
        playTone({ freq: 987.77, type: 'sine', duration: 0.14, gain: 0.22, delay: 0.055 });
    }
    function playSplit() {
        playTone({ freq: 1046.5, endFreq: 1567.98, type: 'triangle', duration: 0.09, gain: 0.16 });
    }
    function playFire() {
        playTone({ freq: 392, endFreq: 659.25, type: 'sine', duration: 0.08, gain: 0.16 });
    }
    function playRecall() {
        playTone({ freq: 784, endFreq: 392, type: 'sine', duration: 0.14, gain: 0.18 });
    }
    function playUpgradeReady() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
            playTone({ freq: f, type: 'triangle', duration: 0.22, gain: 0.2, delay: i * 0.065 });
        });
    }
    function playUpgradePick() {
        playTone({ freq: 659.25, type: 'sine', duration: 0.16, gain: 0.24 });
        playTone({ freq: 1046.5, type: 'triangle', duration: 0.26, gain: 0.24, delay: 0.07 });
    }
    function playShieldSave() {
        playTone({ freq: 261.63, endFreq: 523.25, type: 'triangle', duration: 0.35, gain: 0.3 });
        playTone({
            freq: 783.99,
            endFreq: 1046.5,
            type: 'sine',
            duration: 0.3,
            gain: 0.2,
            delay: 0.06
        });
    }
    function playGameOver() {
        const notes = [440, 392, 349.23, 293.66];
        notes.forEach((f, i) => {
            playTone({ freq: f, type: 'triangle', duration: 0.24, gain: 0.22, delay: i * 0.11 });
        });
    }
    function handleEngineEvents(events) {
        if (muted || !unlocked || events.length === 0)
            return;
        let laserPlayed = false;
        let novaPlayed = false;
        let freezePlayed = false;
        let splitPlayed = false;
        for (const evt of events) {
            switch (evt.type) {
                case 'hit':
                    playHit(evt.combo, evt.crit);
                    break;
                case 'shatter':
                    playShatter(evt.combo, evt.brickType === 'relic_core');
                    break;
                case 'laser':
                    if (!laserPlayed) {
                        playLaser();
                        laserPlayed = true;
                    }
                    break;
                case 'nova':
                    if (!novaPlayed) {
                        playNova();
                        novaPlayed = true;
                    }
                    break;
                case 'freeze':
                    if (!freezePlayed) {
                        playFreeze();
                        freezePlayed = true;
                    }
                    break;
                case 'orb':
                    playOrb();
                    break;
                case 'prism_split':
                    if (!splitPlayed) {
                        playSplit();
                        splitPlayed = true;
                    }
                    break;
                case 'fire':
                    playFire();
                    break;
                case 'recall':
                    playRecall();
                    break;
                case 'upgrade_ready':
                    playUpgradeReady();
                    break;
                case 'upgrade_picked':
                    playUpgradePick();
                    break;
                case 'shield_save':
                    playShieldSave();
                    break;
                case 'gameover':
                    playGameOver();
                    break;
                case 'deflect':
                case 'turn_ready':
                    break;
            }
        }
    }
    return {
        unlock,
        setMuted,
        isMuted,
        handleEngineEvents
    };
}
