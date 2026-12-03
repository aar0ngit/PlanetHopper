import { state } from './state.js';

const PLANET_THEMES = {
    1: { rail: '#34d399', glow: 'rgba(52, 211, 153, 0.85)', deckTop: 'rgba(6, 20, 18, 0.88)', deckBot: 'rgba(4, 10, 14, 0.96)', dash: 'rgba(52, 211, 153, 0.34)', weather: 'pollen', wColor: '#6ee7b7' },
    2: { rail: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)', deckTop: 'rgba(7, 18, 30, 0.88)', deckBot: 'rgba(4, 9, 18, 0.96)', dash: 'rgba(125, 211, 252, 0.35)', weather: 'snow', wColor: '#e0f2fe' },
    3: { rail: '#fb923c', glow: 'rgba(251, 146, 60, 0.9)',  deckTop: 'rgba(24, 10, 8, 0.9)',  deckBot: 'rgba(12, 5, 6, 0.97)',  dash: 'rgba(251, 146, 60, 0.38)', weather: 'ember', wColor: '#fde047' },
    4: { rail: '#e879f9', glow: 'rgba(232, 121, 249, 0.9)', deckTop: 'rgba(14, 8, 28, 0.9)',  deckBot: 'rgba(7, 5, 16, 0.97)',  dash: 'rgba(56, 189, 248, 0.38)', weather: 'matrix', wColor: '#38bdf8' },
    5: { rail: '#a78bfa', glow: 'rgba(167, 139, 250, 0.9)', deckTop: 'rgba(11, 7, 24, 0.92)', deckBot: 'rgba(5, 4, 12, 0.98)',  dash: 'rgba(167, 139, 250, 0.38)', weather: 'wisp', wColor: '#c4b5fd' }
};

function getTheme() {
    const order = state.planet?.order_index || state.planet?.planet_id || 1;
    return PLANET_THEMES[order] || PLANET_THEMES[1];
}

function ensureWeather() {
    if (state.weather.length > 0) return;
    for (let i = 0; i < 42; i++) {
        state.weather.push({
            x: Math.random() * 1920,
            y: Math.random() * 830,
            vx: -70 - Math.random() * 160,
            vy: -40 + Math.random() * 120,
            size: 2 + Math.random() * 3.5,
            alpha: 0.2 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2
        });
    }
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function drawWeather(ctx, theme, t) {
    ensureWeather();
    const speedFactor = state.isRunning ? (state.nitroActive ? 2.2 : 1) : 0.25;
    for (let i = 0; i < state.weather.length; i++) {
        const w = state.weather[i];
        if (theme.weather === 'ember') {
            w.x += w.vx * 0.012 * speedFactor;
            w.y -= (1.1 + Math.abs(w.vy) * 0.014) * speedFactor;
        } else if (theme.weather === 'snow') {
            w.x += w.vx * 0.02 * speedFactor;
            w.y += (1.8 + Math.abs(w.vy) * 0.012) * speedFactor;
        } else if (theme.weather === 'matrix') {
            w.x += w.vx * 0.026 * speedFactor;
            w.y += 1.4 * speedFactor;
        } else {
            w.x += w.vx * 0.016 * speedFactor;
            w.y += Math.sin(t * 0.002 + w.phase) * 0.8;
        }

        if (w.x < -20) w.x = 1940;
        if (w.y < -20) w.y = state.groundY - 20;
        if (w.y > state.groundY - 8) w.y = 10;

        ctx.save();
        ctx.globalAlpha = w.alpha;
        ctx.fillStyle = theme.wColor;
        if (theme.weather === 'matrix') {
            ctx.fillRect(w.x, w.y, w.size * 3.5, 2.2);
        } else {
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

function drawGround(ctx, groundY, distanceTraveled, theme) {
    const g = ctx.createLinearGradient(0, groundY, 0, groundY + 260);
    g.addColorStop(0, theme.deckTop);
    g.addColorStop(1, theme.deckBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, 1920, 5000);

    // subtle horizontal deck depth lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(0, groundY + 42, 1920, 1.5);
    ctx.fillRect(0, groundY + 100, 1920, 1.5);

    // glowing track rail
    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 20;
    ctx.fillStyle = theme.rail;
    ctx.fillRect(0, groundY - 3, 1920, 4);
    ctx.restore();

    // moving track telemetry chevrons / markers
    ctx.fillStyle = theme.dash;
    const gap = 120;
    const offset = distanceTraveled % gap;
    for (let x = -offset; x < 1920 + gap; x += gap) {
        ctx.fillRect(x, groundY + 16, 48, 3.5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(x + 22, groundY + 56, 26, 2);
        ctx.fillStyle = theme.dash;
    }
}

// --- LOW OBSTACLES (MUST JUMP; warm amber/orange hazard palette) ---

// 1. Single faceted amber crystal spike
function drawSpike(ctx, x, groundY) {
    const top = groundY - 40;
    const midX = x + 13;
    const g = ctx.createLinearGradient(0, top, 0, groundY);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#b45309');

    ctx.save();
    ctx.shadowColor = 'rgba(245, 158, 11, 0.78)';
    ctx.shadowBlur = 16;

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 2, groundY);
    ctx.lineTo(midX, top);
    ctx.lineTo(x + 28, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(midX, top + 2);
    ctx.lineTo(midX + 6, groundY);
    ctx.lineTo(midX - 2, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// 2. Twin crystal cluster (wider jump clearance)
function drawDoubleSpike(ctx, x, groundY) {
    const drawSingle = (sx, w, h) => {
        const top = groundY - h;
        const midX = sx + w / 2;
        const g = ctx.createLinearGradient(0, top, 0, groundY);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.55, '#fb923c');
        g.addColorStop(1, '#9a3412');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sx, groundY);
        ctx.lineTo(midX, top);
        ctx.lineTo(sx + w, groundY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.moveTo(midX, top + 2);
        ctx.lineTo(midX + w * 0.2, groundY);
        ctx.lineTo(midX - 2, groundY);
        ctx.closePath();
        ctx.fill();
    };

    ctx.save();
    ctx.shadowColor = 'rgba(251, 146, 60, 0.8)';
    ctx.shadowBlur = 16;
    drawSingle(x, 26, 40);
    drawSingle(x + 22, 26, 35);
    ctx.restore();
}

// 3. Tall energy pylon / laser barrier (taller ground obstacle)
function drawBarrier(ctx, x, groundY, t) {
    const w = 24;
    const h = 62;
    const top = groundY - h;
    const pulse = 0.72 + Math.sin(t / 110 + x) * 0.25;

    ctx.save();
    // base emitter pad
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, x - 2, groundY - 12, w + 8, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // glowing vertical plasma pillar
    ctx.shadowColor = 'rgba(245, 158, 11, 0.85)';
    ctx.shadowBlur = 18;
    const pg = ctx.createLinearGradient(x + 4, top, x + w, top);
    pg.addColorStop(0, '#f59e0b');
    pg.addColorStop(0.5, '#fef9c3');
    pg.addColorStop(1, '#ea580c');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = pg;
    roundRect(ctx, x + 5, top + 6, w - 6, h - 16, 6);
    ctx.fill();

    // emitter cap at top
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, x + 1, top, w + 2, 9, 4);
    ctx.fill();
    ctx.restore();
}

// 4. Spinning ground sawblade
function drawSaw(ctx, x, groundY, t) {
    const r = 18;
    const cx = x + r;
    const cy = groundY - r;
    const rot = -(t / 110);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    ctx.shadowColor = 'rgba(251, 146, 60, 0.85)';
    ctx.shadowBlur = 14;

    // 8 serrated teeth
    const teeth = 8;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? r + 3 : r - 5;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // inner dark disc + glowing core
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#141926';
    ctx.beginPath();
    ctx.arc(0, 0, r - 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// --- HIGH OBSTACLES (MUST DUCK; crimson/rose aerial hazard palette) ---

// 5. Hovering security drone with optical scanner
function drawDrone(ctx, x, groundY, t) {
    const cx = x + 17;
    const cy = groundY - 56 + Math.sin(t / 150 + x) * 2;

    ctx.save();
    // faint downward scanner beam so duck clearance is visually obvious
    const beam = ctx.createLinearGradient(cx, cy + 10, cx, groundY - 6);
    beam.addColorStop(0, 'rgba(244, 63, 94, 0.24)');
    beam.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 10);
    ctx.lineTo(cx + 7, cy + 10);
    ctx.lineTo(cx + 16, groundY - 8);
    ctx.lineTo(cx - 16, groundY - 8);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'rgba(244, 63, 94, 0.85)';
    ctx.shadowBlur = 18;

    // rotor fins
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
    ctx.lineWidth = 2.5;
    const finSpread = 24 + Math.sin(t / 60) * 2;
    ctx.beginPath();
    ctx.moveTo(cx - finSpread, cy - 2);
    ctx.lineTo(cx + finSpread, cy - 2);
    ctx.stroke();

    // chassis
    ctx.fillStyle = '#131926';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.stroke();

    // glowing eye core
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// 6. Overhead horizontal laser gate (hold duck underneath!)
function drawBeam(ctx, x, groundY, t) {
    const w = 66;
    const cy = groundY - 56;
    const flicker = 0.8 + Math.sin(t / 55 + x) * 0.2;

    ctx.save();
    // soft hazard zone glow under the beam
    const wash = ctx.createLinearGradient(0, cy + 8, 0, groundY - 6);
    wash.addColorStop(0, 'rgba(244, 63, 94, 0.2)');
    wash.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(x + 4, cy + 8, w - 8, groundY - cy - 14);

    // horizontal plasma beam
    ctx.shadowColor = 'rgba(244, 63, 94, 0.9)';
    ctx.shadowBlur = 18;
    ctx.globalAlpha = flicker;
    ctx.fillStyle = '#f43f5e';
    roundRect(ctx, x + 6, cy - 6, w - 12, 12, 6);
    ctx.fill();

    // white-hot center laser core
    ctx.fillStyle = '#ffe4e6';
    roundRect(ctx, x + 8, cy - 2.5, w - 16, 5, 2.5);
    ctx.fill();

    // left & right emitter pods
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#131926';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.4;

    roundRect(ctx, x, cy - 10, 12, 20, 4);
    ctx.fill();
    ctx.stroke();

    roundRect(ctx, x + w - 12, cy - 10, 12, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

// 7. Incoming plasma seeker dart at head height
function drawMissile(ctx, x, groundY, t) {
    const cy = groundY - 55 + Math.sin(t / 120 + x) * 1.5;
    const w = 46;
    const flame = 14 + Math.sin(t / 35) * 6;

    ctx.save();
    // thruster plume to the right (since it flies left toward the player)
    const fg = ctx.createLinearGradient(x + w, cy, x + w + flame, cy);
    fg.addColorStop(0, 'rgba(251, 113, 133, 0.92)');
    fg.addColorStop(0.5, 'rgba(251, 146, 60, 0.7)');
    fg.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(x + w - 2, cy - 6);
    ctx.lineTo(x + w + flame, cy);
    ctx.lineTo(x + w - 2, cy + 6);
    ctx.closePath();
    ctx.fill();

    // sleek dart body pointing left
    ctx.shadowColor = 'rgba(244, 63, 94, 0.85)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x + 14, cy - 9);
    ctx.lineTo(x + w, cy - 7);
    ctx.lineTo(x + w - 4, cy);
    ctx.lineTo(x + w, cy + 7);
    ctx.lineTo(x + 14, cy + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // nose warhead glint
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(x + 12, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawObstacle(ctx, obs, xPos, groundY, t) {
    const variant = obs.variant || (obs.obstacle_type === 'high' ? 'drone' : 'spike');
    switch (variant) {
        case 'double_spike': drawDoubleSpike(ctx, xPos, groundY); break;
        case 'barrier':      drawBarrier(ctx, xPos, groundY, t); break;
        case 'saw':          drawSaw(ctx, xPos, groundY, t); break;
        case 'beam':         drawBeam(ctx, xPos, groundY, t); break;
        case 'missile':      drawMissile(ctx, xPos, groundY, t); break;
        case 'drone':        drawDrone(ctx, xPos, groundY, t); break;
        case 'spike':
        default:             drawSpike(ctx, xPos, groundY); break;
    }
}

// the player: squash-and-stretch body with visor or custom uploaded skin
function drawPlayer(ctx, player, t) {
    const drawW = player.width * (player.squashX || 1);
    const drawH = player.height * (player.squashY || 1);
    const x = player.x + (player.width - drawW) / 2;
    const strideBob = (state.isRunning && player.y >= state.groundY - 1 && player.state !== 'ducking')
        ? Math.abs(Math.sin(t * 0.02)) * 3.5
        : 0;
    const y = player.y - drawH - strideBob;

    // invincibility blink
    if (state.invincible && Math.floor(t / 80) % 2 === 0) {
        ctx.globalAlpha = 0.55;
    }

    // ground contact shadow
    const airRatio = Math.max(0.25, 1 - (state.groundY - player.y) / 260);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(player.x + player.width / 2, state.groundY + 2, 22 * airRatio, 5 * airRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    // nitro trail & plasma streaks
    if (state.nitroActive) {
        for (let i = 1; i <= 5; i++) {
            ctx.save();
            ctx.globalAlpha = 0.24 / i;
            ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#38bdf8';
            roundRect(ctx, x - i * 20, y, drawW, drawH, 10);
            ctx.fill();
            ctx.restore();
        }
    }

    // slamming speed trail
    if (state.isSlamming) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#fbbf24';
        roundRect(ctx, x + 4, y - 28, drawW - 8, 28, 6);
        ctx.fill();
        ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = state.nitroActive ? '#38bdf8' : player.color;
    ctx.shadowBlur = state.nitroActive ? 28 : 20;
    roundRect(ctx, x, y, drawW, drawH, 10);
    if (player.skin && player.skin.complete && player.skin.naturalHeight !== 0) {
        ctx.clip();
        ctx.drawImage(player.skin, x, y, drawW, drawH);
    } else {
        ctx.fillStyle = player.color;
        ctx.fill();

        // top rim gloss
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        roundRect(ctx, x + 3, y + 3, drawW - 6, drawH * 0.35, 7);
        ctx.fill();

        // visor
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        roundRect(ctx, x + drawW * 0.44, y + Math.min(10, drawH * 0.2), drawW * 0.46, Math.min(12, drawH * 0.3), 5);
        ctx.fill();
    }
    ctx.restore();

    // outer crisp chassis stroke
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, drawW, drawH, 10);
    ctx.stroke();

    ctx.globalAlpha = 1;

    // shield energy bubble
    if (state.shieldActive) {
        const cx = x + drawW / 2;
        const cy = y + drawH / 2;
        const r = Math.max(drawW, drawH) * 0.82;
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // orbiting shield arc
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 6, (t / 320) % (Math.PI * 2), ((t / 320) % (Math.PI * 2)) + 1.4);
        ctx.stroke();
        ctx.restore();
    }
}

// the chaser behind the player
function drawEnemy(ctx, player, enemy, groundY, t) {
    const hover = Math.sin(t / 130) * 4;
    const x = player.x - enemy.distance;
    const y = groundY - 72 + hover;

    ctx.save();

    // thruster exhaust flame
    const flameLen = 18 + Math.sin(t / 45) * 8;
    const fg = ctx.createLinearGradient(x - flameLen, y + 36, x, y + 36);
    fg.addColorStop(0, 'rgba(244, 63, 94, 0)');
    fg.addColorStop(1, 'rgba(251, 146, 60, 0.85)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(x, y + 24);
    ctx.lineTo(x - flameLen, y + 36);
    ctx.lineTo(x, y + 48);
    ctx.closePath();
    ctx.fill();

    // body
    ctx.shadowColor = enemy.color;
    ctx.shadowBlur = 22 + Math.sin(t / 110) * 8;
    const eg = ctx.createLinearGradient(x, y, x, y + 70);
    eg.addColorStop(0, '#fb7185');
    eg.addColorStop(1, '#be123c');
    ctx.fillStyle = eg;
    roundRect(ctx, x, y, 52, 70, 14);
    ctx.fill();

    // aggressive visor
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    roundRect(ctx, x + 28, y + 18, 16, 7, 3);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, 52, 70, 14);
    ctx.stroke();

    ctx.restore();
}

function drawParticlesAndEffects(ctx) {
    // particles
    for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // shockwaves
    for (let i = 0; i < state.shockwaves.length; i++) {
        const sw = state.shockwaves[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // nitro speed lines
    if (state.nitroActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2;
        const seed = Math.floor(performance.now() / 35);
        for (let i = 0; i < 12; i++) {
            const ly = ((seed * 97 + i * 173) % 820) + 20;
            const lx = ((seed * 313 + i * 419) % 1920);
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx - 140, ly);
            ctx.stroke();
        }
        ctx.restore();
    }
}

// main draw call
export function render() {
    const { elements, player, enemy, obstacles, distanceTraveled, groundY } = state;
    const { ctx, canvas } = elements;
    if (!ctx || !canvas) return;
    const t = performance.now();
    const theme = getTheme();

    // HiDPI sharp canvas sizing
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(canvas.clientWidth * dpr);
    const targetH = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
    }

    // scale a 1920x1080 logical world to the canvas
    const scale = targetW / 1920;
    const logicalHeight = 1080 * scale;
    const offsetY = (targetH - logicalHeight) / 2;

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTime > 0 && state.shakeIntensity > 0) {
        shakeX = (Math.random() - 0.5) * 2 * state.shakeIntensity * dpr;
        shakeY = (Math.random() - 0.5) * 2 * state.shakeIntensity * dpr;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.translate(shakeX, offsetY + shakeY);
    ctx.scale(scale, scale);

    drawWeather(ctx, theme, t);
    drawGround(ctx, groundY, distanceTraveled, theme);
    drawEnemy(ctx, player, enemy, groundY, t);

    for (let obs of obstacles) {
        const xPos = obs.position_x - distanceTraveled + 100;
        if (xPos > -120 && xPos < 2000) {
            drawObstacle(ctx, obs, xPos, groundY, t);
        }
    }

    drawParticlesAndEffects(ctx);
    drawPlayer(ctx, player, t);

    // screen impact / shield flash
    if (state.flashAlpha > 0.01) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = state.flashAlpha;
        ctx.fillStyle = state.flashColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
    }
}
