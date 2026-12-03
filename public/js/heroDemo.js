// Planet Hopper: interactive landing page runner stage
// Auto-runs across all 5 planets and lets visitors click/tap the stage to jump manually.

(function () {
    const canvas = document.getElementById('heroDemoCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const PLANETS = [
        { key: 'terra', name: 'Terra', speed: 300, rail: '#34d399', glow: 'rgba(52, 211, 153, 0.7)', bg: '/images/planets/terra_bg.png', weather: 'pollen' },
        { key: 'frost', name: 'Frost', speed: 400, rail: '#38bdf8', glow: 'rgba(56, 189, 248, 0.75)', bg: '/images/planets/frost_bg.png', weather: 'snow' },
        { key: 'magma', name: 'Magma', speed: 500, rail: '#fb923c', glow: 'rgba(251, 146, 60, 0.78)', bg: '/images/planets/magma_bg.png', weather: 'ember' },
        { key: 'cyber', name: 'Cyber', speed: 600, rail: '#e879f9', glow: 'rgba(232, 121, 249, 0.78)', bg: '/images/planets/cyber_bg.png', weather: 'matrix' },
        { key: 'void',  name: 'Void',  speed: 1000, rail: '#a78bfa', glow: 'rgba(167, 139, 250, 0.82)', bg: '/images/planets/void_bg.png', weather: 'wisp' }
    ];

    const images = {};
    PLANETS.forEach((p) => {
        const img = new Image();
        img.src = p.bg;
        images[p.key] = img;
    });

    const labelEl = document.getElementById('simPlanetLabel');
    const speedEl = document.getElementById('simSpeedLabel');
    const tabs = document.querySelectorAll('[data-sim-planet]');
    const sectorCards = document.querySelectorAll('[data-sector-pick]');

    let activeIndex = 0;
    let dist = 0;
    let lastTime = performance.now();
    let particles = [];
    let weather = [];
    let manualOverrideUntil = 0;

    const W = 1120;
    const H = 440;
    const groundY = 352;

    const player = {
        x: 240,
        y: groundY,
        vy: 0,
        w: 32,
        h: 48,
        ducking: false,
        squashX: 1,
        squashY: 1
    };

    const LOW_KINDS = ['spike', 'saw', 'barrier'];
    const HIGH_KINDS = ['drone', 'missile', 'beam'];

    const obstacles = [
        { type: 'low', kind: 'spike', x: 640 },
        { type: 'high', kind: 'drone', x: 920 },
        { type: 'low', kind: 'saw', x: 1210 },
        { type: 'high', kind: 'missile', x: 1500 },
        { type: 'low', kind: 'barrier', x: 1810 },
        { type: 'high', kind: 'beam', x: 2120 }
    ];

    function initWeather() {
        weather = [];
        for (let i = 0; i < 32; i++) {
            weather.push({
                x: Math.random() * W,
                y: Math.random() * groundY,
                vx: -30 - Math.random() * 75,
                vy: -20 + Math.random() * 60,
                size: 1.4 + Math.random() * 2.4,
                alpha: 0.22 + Math.random() * 0.55
            });
        }
    }
    initWeather();

    function selectPlanet(index) {
        activeIndex = ((index % PLANETS.length) + PLANETS.length) % PLANETS.length;
        const p = PLANETS[activeIndex];
        if (labelEl) labelEl.textContent = p.name;
        if (speedEl) speedEl.textContent = `${p.speed} px/s`;
        tabs.forEach((btn, idx) => btn.classList.toggle('is-active', idx === activeIndex));
        sectorCards.forEach((card, idx) => card.classList.toggle('is-highlighted', idx === activeIndex));
    }

    tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
            selectPlanet(Number(btn.getAttribute('data-sim-planet')));
        });
    });

    sectorCards.forEach((card) => {
        card.addEventListener('click', () => {
            selectPlanet(Number(card.getAttribute('data-sector-pick')));
            const stage = document.querySelector('.ph-stage-shell');
            if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });

    // Click stage to jump manually
    canvas.style.cursor = 'pointer';
    canvas.addEventListener('pointerdown', () => {
        const planet = PLANETS[activeIndex];
        manualOverrideUntil = performance.now() + 900;
        if (player.y >= groundY - 2) {
            player.vy = -510;
            player.squashX = 0.8;
            player.squashY = 1.22;
            spawnBurst(player.x + player.w * 0.5, groundY, planet.rail, 9);
        }
    });

    selectPlanet(0);

    function spawnBurst(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            particles.push({
                x,
                y,
                vx: -50 - Math.random() * 110,
                vy: -25 - Math.random() * 100,
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                size: 2 + Math.random() * 2.8,
                color
            });
        }
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function update(dt, now) {
        const planet = PLANETS[activeIndex];
        const visualSpeed = 240 + (planet.speed - 300) * 0.28;
        dist += visualSpeed * dt;

        let shouldDuck = false;
        const autoActive = now > manualOverrideUntil;

        for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            obs.x -= visualSpeed * dt;
            if (obs.x < -100) {
                const maxX = Math.max(...obstacles.map((o) => o.x));
                obs.x = maxX + 265 + Math.random() * 90;
                obs.type = Math.random() > 0.45 ? 'low' : 'high';
                const pool = obs.type === 'low' ? LOW_KINDS : HIGH_KINDS;
                obs.kind = pool[Math.floor(Math.random() * pool.length)];
            }

            if (autoActive) {
                const gap = obs.x - (player.x + player.w);
                if (obs.type === 'low' && gap > 16 && gap < 115 && player.y >= groundY - 1) {
                    player.vy = -510;
                    player.squashX = 0.82;
                    player.squashY = 1.2;
                    spawnBurst(player.x + player.w * 0.4, groundY, planet.rail, 8);
                }
                if (obs.type === 'high' && gap > -75 && gap < 100) {
                    shouldDuck = true;
                }
            }
        }

        player.ducking = shouldDuck && player.y >= groundY - 2;
        const targetH = player.ducking ? 25 : 48;
        player.h += (targetH - player.h) * Math.min(1, dt * 18);

        const wasAir = player.y < groundY - 1;
        player.vy += 1350 * dt;
        player.y += player.vy * dt;
        if (player.y >= groundY) {
            player.y = groundY;
            player.vy = 0;
            if (wasAir) {
                player.squashX = 1.2;
                player.squashY = 0.82;
                spawnBurst(player.x + player.w * 0.5, groundY, planet.rail, 6);
            }
        }

        player.squashX += (1 - player.squashX) * Math.min(1, dt * 12);
        player.squashY += (1 - player.squashY) * Math.min(1, dt * 12);

        if (player.y >= groundY - 1 && Math.random() < 0.32) {
            particles.push({
                x: player.x + 2,
                y: groundY - 2,
                vx: -60 - Math.random() * 55,
                vy: -14 - Math.random() * 26,
                life: 0.3,
                maxLife: 0.3,
                size: 1.8 + Math.random() * 2,
                color: planet.rail
            });
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) particles.splice(i, 1);
        }

        for (let i = 0; i < weather.length; i++) {
            const w = weather[i];
            if (planet.weather === 'ember') {
                w.x += w.vx * 0.45 * dt;
                w.y -= Math.abs(w.vy) * 1.2 * dt;
            } else if (planet.weather === 'snow') {
                w.x += w.vx * 0.9 * dt;
                w.y += (38 + Math.abs(w.vy) * 0.8) * dt;
            } else {
                w.x += w.vx * 0.65 * dt;
                w.y += Math.sin(dist * 0.01 + i) * 14 * dt;
            }
            if (w.x < -10) w.x = W + 10;
            if (w.y < -10) w.y = groundY - 5;
            if (w.y > groundY) w.y = 0;
        }
    }

    function drawObstacle(obs, now) {
        if (obs.kind === 'spike') {
            const top = groundY - 34;
            ctx.save();
            ctx.shadowColor = 'rgba(245, 158, 11, 0.7)';
            ctx.shadowBlur = 12;
            const sg = ctx.createLinearGradient(0, top, 0, groundY);
            sg.addColorStop(0, '#fef08a');
            sg.addColorStop(1, '#f59e0b');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(obs.x, groundY);
            ctx.lineTo(obs.x + 12, top);
            ctx.lineTo(obs.x + 24, groundY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        } else if (obs.kind === 'saw') {
            const r = 15;
            const cx = obs.x + r;
            const cy = groundY - r;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-(now / 110));
            ctx.shadowColor = 'rgba(251, 146, 60, 0.8)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8;
                const rad = i % 2 === 0 ? r + 2.5 : r - 4;
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#141926';
            ctx.beginPath();
            ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (obs.kind === 'barrier') {
            ctx.save();
            ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#f59e0b';
            roundRect(obs.x + 4, groundY - 46, 12, 40, 4);
            ctx.fill();
            ctx.fillStyle = '#fef9c3';
            roundRect(obs.x + 7, groundY - 44, 6, 36, 3);
            ctx.fill();
            ctx.fillStyle = '#1e293b';
            roundRect(obs.x, groundY - 9, 20, 9, 3);
            ctx.fill();
            ctx.restore();
        } else if (obs.kind === 'beam') {
            const cy = groundY - 44;
            ctx.save();
            ctx.shadowColor = 'rgba(244, 63, 94, 0.85)';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#f43f5e';
            roundRect(obs.x + 4, cy - 4.5, 48, 9, 4.5);
            ctx.fill();
            ctx.fillStyle = '#ffe4e6';
            roundRect(obs.x + 6, cy - 2, 44, 4, 2);
            ctx.fill();
            ctx.fillStyle = '#141926';
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2;
            roundRect(obs.x, cy - 8, 9, 16, 3);
            ctx.fill();
            ctx.stroke();
            roundRect(obs.x + 47, cy - 8, 9, 16, 3);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else if (obs.kind === 'missile') {
            const cy = groundY - 44 + Math.sin(now * 0.008 + obs.x) * 1.5;
            ctx.save();
            ctx.shadowColor = 'rgba(244, 63, 94, 0.85)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#1e1b2e';
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(obs.x, cy);
            ctx.lineTo(obs.x + 12, cy - 7);
            ctx.lineTo(obs.x + 38, cy - 5);
            ctx.lineTo(obs.x + 34, cy);
            ctx.lineTo(obs.x + 38, cy + 5);
            ctx.lineTo(obs.x + 12, cy + 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else {
            const cx = obs.x + 12;
            const cy = groundY - 44 + Math.sin(now * 0.008 + obs.x) * 2.2;
            ctx.save();
            ctx.shadowColor = 'rgba(244, 63, 94, 0.8)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#141926';
            ctx.beginPath();
            ctx.ellipse(cx, cy, 15, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function draw(now) {
        const planet = PLANETS[activeIndex];
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.floor(W * dpr);
        const targetH = Math.floor(H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const img = images[planet.key];
        if (img && img.complete && img.naturalWidth > 0) {
            const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
            const dw = img.naturalWidth * scale;
            const dh = img.naturalHeight * scale;
            ctx.drawImage(img, (W - dw) / 2, (H - dh) * 0.35, dw, dh);
        } else {
            ctx.fillStyle = '#090e18';
            ctx.fillRect(0, 0, W, H);
        }

        const vig = ctx.createLinearGradient(0, 0, 0, H);
        vig.addColorStop(0, 'rgba(7, 10, 15, 0.22)');
        vig.addColorStop(0.68, 'rgba(7, 10, 15, 0.1)');
        vig.addColorStop(1, 'rgba(7, 10, 15, 0.72)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        for (let i = 0; i < weather.length; i++) {
            const w = weather[i];
            ctx.fillStyle = planet.weather === 'snow' ? `rgba(224, 242, 254, ${w.alpha})` : planet.rail;
            ctx.globalAlpha = w.alpha * 0.75;
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Ground deck
        const gGrad = ctx.createLinearGradient(0, groundY, 0, H);
        gGrad.addColorStop(0, 'rgba(9, 13, 22, 0.9)');
        gGrad.addColorStop(1, 'rgba(5, 8, 14, 0.98)');
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, groundY, W, H - groundY);

        ctx.save();
        ctx.shadowColor = planet.glow;
        ctx.shadowBlur = 14;
        ctx.fillStyle = planet.rail;
        ctx.fillRect(0, groundY - 2, W, 3);
        ctx.restore();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        const gap = 74;
        const offset = dist % gap;
        for (let x = -offset; x < W + gap; x += gap) {
            ctx.fillRect(x, groundY + 16, 30, 2.5);
        }

        // Chaser
        const chaserX = 112 + Math.sin(now * 0.004) * 7;
        const chaserY = groundY - 58 + Math.sin(now * 0.009) * 3;
        ctx.save();
        ctx.shadowColor = 'rgba(244, 63, 94, 0.75)';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#e11d48';
        roundRect(chaserX, chaserY, 40, 56, 11);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        roundRect(chaserX + 22, chaserY + 14, 12, 5.5, 2.5);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < obstacles.length; i++) {
            drawObstacle(obstacles[i], now);
        }

        for (let i = 0; i < particles.length; i++) {
            const pt = particles[i];
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Player
        const drawW = player.w * player.squashX;
        const drawH = player.h * player.squashY;
        const drawX = player.x + (player.w - drawW) / 2;
        const drawY = player.y - drawH;
        const strideBob = player.y >= groundY - 1 && !player.ducking ? Math.abs(Math.sin(now * 0.018)) * 2.5 : 0;

        ctx.save();
        ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
        ctx.shadowBlur = 16;
        const pg = ctx.createLinearGradient(drawX, drawY, drawX, drawY + drawH);
        pg.addColorStop(0, '#fbbf24');
        pg.addColorStop(1, '#d97706');
        ctx.fillStyle = pg;
        roundRect(drawX, drawY - strideBob, drawW, drawH, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        roundRect(drawX + drawW * 0.44, drawY - strideBob + Math.min(9, drawH * 0.22), drawW * 0.45, Math.min(10, drawH * 0.3), 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.8;
        roundRect(drawX, drawY - strideBob, drawW, drawH, 8);
        ctx.stroke();
        ctx.restore();
    }

    function loop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        update(dt, now);
        draw(now);
        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
})();
