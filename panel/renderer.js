// Prism Ricochet - Procedural Optical HTML5 Canvas 2D Renderer (100% Original)
import { BALL_RADIUS, BOARD_H, BOARD_W, BRICK_TYPES, DANGER_LINE_Y, LAUNCH_Y, STATES, WARN_ROW, cellRect } from "./constants.js";
import { computeAimPreview, getBrickPolygon, hasDangerWarning } from "./engine.js";
import { t } from "./i18n.js";
import { CORE_BY_ID } from "./upgrades.js";
function brickPalette(brick) {
    if (brick.type === BRICK_TYPES.RELIC_CORE) {
        return { fill: '#451a03', stroke: '#facc15', glow: 'rgba(250, 204, 21, 0.55)', text: '#fef08a' };
    }
    if (brick.type === BRICK_TYPES.HEX) {
        return { fill: '#2e1065', stroke: '#a78bfa', glow: 'rgba(167, 139, 250, 0.45)', text: '#ede9fe' };
    }
    const ratio = Math.min(1, brick.hp / Math.max(12, brick.maxHp));
    if (brick.hp >= 40) {
        return { fill: '#4c0519', stroke: '#fb7185', glow: 'rgba(251, 113, 133, 0.45)', text: '#ffe4e6' };
    }
    if (brick.hp >= 18) {
        return { fill: '#431407', stroke: '#fb923c', glow: 'rgba(251, 146, 60, 0.45)', text: '#ffedd5' };
    }
    if (ratio > 0.55 && brick.hp >= 8) {
        return { fill: '#172554', stroke: '#60a5fa', glow: 'rgba(96, 165, 250, 0.4)', text: '#dbeafe' };
    }
    return { fill: '#083344', stroke: '#22d3ee', glow: 'rgba(34, 211, 238, 0.4)', text: '#cffafe' };
}
function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}
function tracePolygon(ctx, verts) {
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i].x, verts[i].y);
    }
    ctx.closePath();
}
export function createRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    let cssWidth = BOARD_W;
    let cssHeight = BOARD_H;
    let scale = 1;
    function resize(availW, availH) {
        const aspect = BOARD_W / BOARD_H;
        let w = availW;
        let h = w / aspect;
        if (h > availH) {
            h = availH;
            w = h * aspect;
        }
        w = Math.max(180, Math.floor(w));
        h = Math.max(258, Math.floor(h));
        const dpr = Math.min(2.5, globalThis.devicePixelRatio || 1);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        cssWidth = w;
        cssHeight = h;
        scale = (w * dpr) / BOARD_W;
    }
    function clientToBoard(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height)
            return { x: BOARD_W * 0.5, y: LAUNCH_Y };
        return {
            x: ((clientX - rect.left) / rect.width) * BOARD_W,
            y: ((clientY - rect.top) / rect.height) * BOARD_H
        };
    }
    function render(state, timeSec) {
        if (!ctx)
            return;
        ctx.save();
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        if (state.effects.shake > 0.1) {
            const mag = state.effects.shake;
            const sx = (Math.sin(timeSec * 67) * 0.6 + Math.cos(timeSec * 43) * 0.4) * mag;
            const sy = (Math.cos(timeSec * 59) * 0.6 - Math.sin(timeSec * 37) * 0.4) * mag;
            ctx.translate(sx, sy);
        }
        // 1. Optical Table Backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, BOARD_H);
        bgGrad.addColorStop(0, '#070b14');
        bgGrad.addColorStop(0.55, '#0b1120');
        bgGrad.addColorStop(1, '#090d1a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, BOARD_W, BOARD_H);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 24; x < BOARD_W; x += 36) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, BOARD_H);
        }
        for (let y = 24; y < BOARD_H; y += 36) {
            ctx.moveTo(0, y);
            ctx.lineTo(BOARD_W, y);
        }
        ctx.stroke();
        const coreColor = CORE_BY_ID[state.coreId]?.color ?? '#38bdf8';
        const emitterHalo = ctx.createRadialGradient(state.launchX, LAUNCH_Y, 4, state.launchX, LAUNCH_Y, 96);
        emitterHalo.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
        emitterHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = emitterHalo;
        ctx.fillRect(0, LAUNCH_Y - 100, BOARD_W, 120);
        // 2. Danger Line
        const dangerActive = hasDangerWarning(state);
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * (dangerActive ? 8 : 2.2));
        if (dangerActive) {
            const warnGrad = ctx.createLinearGradient(0, DANGER_LINE_Y - 34, 0, DANGER_LINE_Y + 4);
            warnGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
            warnGrad.addColorStop(1, `rgba(244, 63, 94, ${0.14 + pulse * 0.14})`);
            ctx.fillStyle = warnGrad;
            ctx.fillRect(0, DANGER_LINE_Y - 34, BOARD_W, 38);
        }
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = dangerActive
            ? `rgba(251, 113, 133, ${0.55 + pulse * 0.45})`
            : state.shields > 0
                ? 'rgba(167, 139, 250, 0.42)'
                : 'rgba(244, 63, 94, 0.25)';
        ctx.lineWidth = dangerActive ? 2 : 1.25;
        ctx.beginPath();
        ctx.moveTo(8, DANGER_LINE_Y);
        ctx.lineTo(BOARD_W - 8, DANGER_LINE_Y);
        ctx.stroke();
        ctx.restore();
        if (state.shields > 0) {
            ctx.save();
            ctx.strokeStyle = `rgba(196, 181, 253, ${0.28 + 0.18 * Math.sin(timeSec * 4)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(14, DANGER_LINE_Y + 4);
            ctx.lineTo(BOARD_W - 14, DANGER_LINE_Y + 4);
            ctx.stroke();
            ctx.restore();
        }
        // 3. Bricks & Optical Nodes
        for (const brick of state.bricks) {
            const rect = cellRect(brick.col, brick.row);
            if (brick.type === BRICK_TYPES.ORB) {
                const bob = Math.sin(timeSec * 4.5 + brick.id) * 2;
                const r = 9.5 + Math.sin(timeSec * 5 + brick.id) * 1.1;
                ctx.save();
                ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(rect.cx, rect.cy + bob, r + 4, 0, Math.PI * 2);
                ctx.stroke();
                const orbGrad = ctx.createRadialGradient(rect.cx - 2, rect.cy + bob - 2, 1, rect.cx, rect.cy + bob, r);
                orbGrad.addColorStop(0, '#ecfdf5');
                orbGrad.addColorStop(0.55, '#34d399');
                orbGrad.addColorStop(1, '#059669');
                ctx.fillStyle = orbGrad;
                ctx.beginPath();
                ctx.arc(rect.cx, rect.cy + bob, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#022c22';
                ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('+1', rect.cx, rect.cy + bob + 0.5);
                ctx.restore();
                continue;
            }
            if (brick.type === BRICK_TYPES.DIAMOND) {
                const s = 14 + Math.sin(timeSec * 4 + brick.id) * 1.2;
                ctx.save();
                ctx.translate(rect.cx, rect.cy);
                ctx.rotate(Math.sin(timeSec * 1.6 + brick.id) * 0.08);
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s, 0);
                ctx.lineTo(0, s);
                ctx.lineTo(-s, 0);
                ctx.closePath();
                ctx.fillStyle =
                    brick.hitFlash > 0 ? 'rgba(224, 242, 254, 0.9)' : 'rgba(14, 116, 144, 0.45)';
                ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -s * 0.48);
                ctx.lineTo(s * 0.48, 0);
                ctx.lineTo(0, s * 0.48);
                ctx.lineTo(-s * 0.48, 0);
                ctx.closePath();
                ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
                ctx.fill();
                ctx.restore();
                continue;
            }
            const pal = brickPalette(brick);
            const isDangerBrick = brick.row >= WARN_ROW;
            const verts = getBrickPolygon(brick);
            ctx.save();
            if (brick.type === BRICK_TYPES.SQUARE || brick.type === BRICK_TYPES.RELIC_CORE) {
                drawRoundedRect(ctx, rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 7);
            }
            else {
                tracePolygon(ctx, verts);
            }
            ctx.fillStyle = brick.hitFlash > 0.15 ? '#f8fafc' : pal.fill;
            ctx.fill();
            if (brick.hitFlash <= 0.15) {
                ctx.save();
                ctx.clip();
                const gloss = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
                gloss.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
                gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.02)');
                gloss.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
                ctx.fillStyle = gloss;
                ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
                ctx.restore();
            }
            let strokeColor = pal.stroke;
            if (brick.frozen)
                strokeColor = '#67e8f9';
            else if (isDangerBrick && pulse > 0.5)
                strokeColor = '#fb7185';
            ctx.lineWidth = brick.type === BRICK_TYPES.RELIC_CORE ? 2.4 : 1.8;
            ctx.strokeStyle = strokeColor;
            ctx.stroke();
            if (brick.frozen) {
                ctx.fillStyle = 'rgba(103, 232, 249, 0.18)';
                ctx.fill();
            }
            if (brick.burning) {
                ctx.save();
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = '#fb923c';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
            }
            if (brick.vulnerable) {
                ctx.fillStyle = '#f472b6';
                ctx.beginPath();
                ctx.arc(rect.x + rect.w - 7, rect.y + 7, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
            if (brick.type === BRICK_TYPES.RELIC_CORE) {
                ctx.strokeStyle = `rgba(254, 240, 138, ${0.5 + 0.4 * Math.sin(timeSec * 6)})`;
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.arc(rect.cx, rect.cy, 15, 0, Math.PI * 2);
                ctx.stroke();
            }
            let labelX = rect.cx;
            let labelY = rect.cy + 1;
            if (brick.type === BRICK_TYPES.TRIANGLE) {
                const shift = 7;
                if (brick.orientation === 'tl') {
                    labelX -= shift;
                    labelY -= shift * 0.8;
                }
                else if (brick.orientation === 'tr') {
                    labelX += shift;
                    labelY -= shift * 0.8;
                }
                else if (brick.orientation === 'bl') {
                    labelX -= shift;
                    labelY += shift * 0.8;
                }
                else {
                    labelX += shift;
                    labelY += shift * 0.8;
                }
            }
            ctx.fillStyle = brick.hitFlash > 0.15 ? '#0f172a' : pal.text;
            ctx.font =
                brick.hp >= 100
                    ? '700 11px ui-monospace, SFMono-Regular, monospace'
                    : '700 13px ui-monospace, SFMono-Regular, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(brick.hp), labelX, labelY);
            if (brick.frozen) {
                ctx.fillStyle = '#cffafe';
                ctx.font = '700 8px system-ui, sans-serif';
                ctx.fillText('❄', rect.x + 8, rect.y + 9);
            }
            else if (brick.burning) {
                ctx.fillStyle = '#fdba74';
                ctx.font = '700 8px system-ui, sans-serif';
                ctx.fillText('✦', rect.x + 8, rect.y + 9);
            }
            ctx.restore();
        }
        // 4. Additive Laser Beams, Shockwaves & Particles
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const laser of state.effects.lasers) {
            const alpha = Math.max(0, laser.life / laser.maxLife);
            ctx.strokeStyle = laser.color;
            ctx.globalAlpha = alpha * 0.45;
            ctx.lineWidth = 14 * alpha;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(laser.x1, laser.y1);
            ctx.lineTo(laser.x2, laser.y2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = alpha * 0.95;
            ctx.lineWidth = 3.5 * alpha;
            ctx.beginPath();
            ctx.moveTo(laser.x1, laser.y1);
            ctx.lineTo(laser.x2, laser.y2);
            ctx.stroke();
        }
        for (const sw of state.effects.shockwaves) {
            const alpha = Math.max(0, sw.life / sw.maxLife);
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = alpha * 0.75;
            ctx.lineWidth = 3 * alpha;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        for (const p of state.effects.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        // 5. Aiming Raycast Preview
        if (state.phase === STATES.AIMING && state.aiming && !state.aimCancelled) {
            const preview = computeAimPreview(state, state.aimAngle);
            const pts = preview.points;
            if (pts.length >= 2) {
                ctx.save();
                ctx.setLineDash([6, 6]);
                ctx.lineDashOffset = -timeSec * 42;
                ctx.strokeStyle = coreColor;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                ctx.lineTo(pts[1].x, pts[1].y);
                ctx.stroke();
                if (preview.reflected && pts.length >= 3) {
                    ctx.setLineDash([4, 5]);
                    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(pts[1].x, pts[1].y);
                    ctx.lineTo(pts[2].x, pts[2].y);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.fillStyle = '#f8fafc';
                    ctx.beginPath();
                    ctx.arc(pts[1].x, pts[1].y, 3.8, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        }
        else if (state.phase === STATES.AIMING && state.aiming && state.aimCancelled) {
            ctx.save();
            ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
            ctx.font = '600 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            const cancelX = Math.max(72, Math.min(BOARD_W - 72, state.launchX));
            ctx.fillText(t('canvas.cancelAim'), cancelX, LAUNCH_Y - 26, BOARD_W - 24);
            ctx.restore();
        }
        // 6. Active Photon Balls & Trails
        for (const ball of state.balls) {
            if (ball.trail.length > 1) {
                for (let i = 0; i < ball.trail.length; i++) {
                    const t = (i + 1) / ball.trail.length;
                    const pt = ball.trail[i];
                    ctx.fillStyle = ball.isMain ? coreColor : '#67e8f9';
                    ctx.globalAlpha = t * 0.32;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, ball.radius * (0.4 + 0.55 * t), 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }
            ctx.save();
            ctx.fillStyle = ball.isMain ? coreColor : '#67e8f9';
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius * 1.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius * 0.92, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        // 7. Emitter Base & Next Landing Marker
        if (state.nextLaunchX !== null && state.phase === STATES.FIRING) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(state.nextLaunchX, LAUNCH_Y, BALL_RADIUS + 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        ctx.save();
        const ex = state.launchX;
        const ey = LAUNCH_Y;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(ex, ey, BALL_RADIUS + 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, ey, BALL_RADIUS * 0.72, 0, Math.PI * 2);
        ctx.fill();
        const remaining = state.phase === STATES.FIRING ? state.ballsToLaunch : state.ballCount;
        if (remaining > 0) {
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`×${remaining}`, ex, ey + 15);
        }
        ctx.restore();
        // 8. Floating Combat Text
        for (const ft of state.effects.floatingTexts) {
            const alpha = Math.max(0, ft.life / ft.maxLife);
            const label = ft.textKey ? t(ft.textKey, ft.textParams) : ft.text;
            const safeX = Math.max(46, Math.min(BOARD_W - 46, ft.x));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = ft.color;
            ctx.font = `700 ${Math.round(12 * ft.scale)}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, safeX, ft.y, BOARD_W - 20);
            ctx.restore();
        }
        // 9. Shield Flash
        if (state.effects.shieldFlash > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(167, 139, 250, ${state.effects.shieldFlash * 0.28})`;
            ctx.fillRect(0, 0, BOARD_W, BOARD_H);
            ctx.restore();
        }
        // 10. Wave 1 subtle aiming cue
        if (state.phase === STATES.AIMING &&
            state.wave === 1 &&
            !state.aiming &&
            state.totalHitCount === 0) {
            ctx.save();
            ctx.fillStyle = `rgba(226, 232, 240, ${0.55 + 0.35 * Math.sin(timeSec * 3.2)})`;
            ctx.font = '600 12px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(t('canvas.aimHint'), BOARD_W * 0.5, LAUNCH_Y - 46, BOARD_W - 24);
            ctx.restore();
        }
        ctx.restore();
    }
    return {
        resize,
        clientToBoard,
        render,
        getSize: () => ({ cssWidth, cssHeight })
    };
}
