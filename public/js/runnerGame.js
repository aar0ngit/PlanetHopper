import { state } from './game/state.js';
import { assignObstacleVariants } from './game/obstacles.js';
import {
    updatePhysics,
    spawnParticles,
    spawnShockwave,
    triggerShake,
    triggerFlash
} from './game/physics.js';
import { render } from './game/renderer.js';
import { bindInputs } from './game/input.js';
import {
    useItem,
    completeGame,
    startGame as apiStartGame
} from './query/api.js';

const ITEM_META = {
    1: { name: 'Shield', icon: 'bi-shield-fill-check', color: '#38bdf8' },
    2: { name: 'Nitro', icon: 'bi-lightning-charge-fill', color: '#fbbf24' }
};

function updateHullUI() {
    const container = state.elements.hullPips;
    if (!container) return;
    const pips = container.querySelectorAll('.ph-hull-pip');
    pips.forEach((pip, idx) => {
        pip.classList.toggle('is-damaged', idx >= (2 - state.hitsTaken));
    });
}

function updateStatusBadges() {
    const container = state.elements.statusBadges;
    if (!container) return;
    const badges = [];
    if (state.shieldActive) {
        badges.push('<span class="ph-mono px-2 py-0 rounded-2" style="font-size:0.65rem; background:rgba(56,189,248,0.2); color:#7dd3fc; border:1px solid rgba(56,189,248,0.4);">SHIELD</span>');
    }
    if (state.nitroActive) {
        badges.push('<span class="ph-mono px-2 py-0 rounded-2" style="font-size:0.65rem; background:rgba(245,158,11,0.2); color:#fde68a; border:1px solid rgba(245,158,11,0.45);">NITRO 2X</span>');
    }
    container.innerHTML = badges.join('');
}

function initGame(data, selectedLoadout, userToken) {
    state.token = userToken;
    state.sessionId = null;
    state.planet = data.planetData;
    state.obstacles = assignObstacleVariants(
        data.obstacles,
        data.planetData?.order_index || data.planetData?.planet_id || 1
    );
    state.loadout = selectedLoadout;
    state.speed = data.planetData.speed || 300;
    state.gameToken = data.game_token;

    if (data.planetData.background_image) {
        document.body.style.backgroundImage = `url('${data.planetData.background_image}')`;
    }

    if (data.character) {
        if (data.character.player_color) {
            state.player.color = data.character.player_color;
            state.player.baseColor = data.character.player_color;
        }
        if (data.character.skin_image_url) {
            state.player.skin = new Image();
            state.player.skin.src = data.character.skin_image_url;
        }
    }

    // music setup
    if (state.planet) {
        let musicFile = state.planet.music_file;

        if (!musicFile && state.planet.theme) {
            musicFile = `${state.planet.theme.toLowerCase()}.mp3`;
        }
        if (!musicFile && state.planet.name) {
            musicFile = `${state.planet.name.split(' ')[0].toLowerCase()}.mp3`;
        }
        if (!musicFile && state.planet.planet_id) {
            const idMap = {
                1: 'terra.mp3',
                2: 'frost.mp3',
                3: 'magma.mp3',
                4: 'cyber.mp3',
                5: 'void.mp3'
            };
            musicFile = idMap[state.planet.planet_id];
        }

        if (musicFile) {
            const cleanFileName = musicFile.split('/').pop().split('\\').pop();
            state.backgroundMusic = new Audio(`/music/${cleanFileName}`);
            state.backgroundMusic.loop = true;
            state.backgroundMusic.volume = 0.45;
        }
    }

    // cache DOM elements
    state.elements.canvas = document.getElementById('gameCanvas');
    state.elements.ctx = state.elements.canvas.getContext('2d');
    state.elements.timeDisplay = document.getElementById('timeDisplay');
    state.elements.durationDisplay = document.getElementById('durationDisplay');
    state.elements.dangerWarning = document.getElementById('dangerWarning');
    state.elements.startMessage = document.getElementById('startMessage');
    state.elements.planetName = document.getElementById('planetName');
    state.elements.progressFill = document.getElementById('progressFill');
    state.elements.progressPct = document.getElementById('progressPct');
    state.elements.hullPips = document.getElementById('hullPips');
    state.elements.hudOverlay = document.getElementById('hudOverlay');
    state.elements.statusBadges = document.getElementById('statusBadges');
    state.elements.muteBtn = document.getElementById('muteBtn');

    // populate sector telemetry
    if (state.elements.planetName && state.planet) {
        const sec = state.planet.order_index ? `0${state.planet.order_index} / ` : '';
        state.elements.planetName.textContent = `${sec}${state.planet.name}`;
    }
    if (state.elements.durationDisplay && state.planet) {
        state.elements.durationDisplay.textContent = state.planet.duration_seconds || 30;
    }

    updateHullUI();
    updateStatusBadges();

    bindInputs({
        onStart: startGameLoop,
        onAbandon: abandonMission,
        onRetry: retryMission,
        onUseItem: triggerConsumable,
        onToggleMute: toggleMute
    });

    // setup item buttons with clean names, icons & hotkeys
    for (let index = 0; index < 4; index++) {
        const itemId = state.loadout[index];
        const btn = document.getElementById(`consumable${index + 1}`);
        if (!btn) continue;

        if (itemId) {
            const meta = ITEM_META[Number(itemId)] || { name: `Asset ${itemId}`, icon: 'bi-box-fill', color: '#38bdf8' };
            btn.innerHTML = `
                <span class="consumable-hotkey">${index + 1}</span>
                <i class="bi ${meta.icon} fs-5" style="color: ${meta.color};"></i>
                <span class="fw-semibold">${meta.name}</span>
            `;
            btn.disabled = false;
            btn.onclick = () => triggerConsumable(index);
        } else {
            btn.innerHTML = `
                <span class="consumable-hotkey">${index + 1}</span>
                <span class="text-muted small">Empty</span>
            `;
            btn.disabled = true;
        }
    }

    render();

    window.addEventListener('resize', () => {
        if (!state.isRunning) render();
    });
}

function toggleMute() {
    state.isMuted = !state.isMuted;
    if (state.backgroundMusic) {
        state.backgroundMusic.muted = state.isMuted;
    }
    if (state.elements.muteBtn) {
        state.elements.muteBtn.innerHTML = state.isMuted
            ? '<i class="bi bi-volume-mute-fill text-danger"></i>'
            : '<i class="bi bi-volume-up-fill"></i>';
    }
}

function startGameLoop() {
    if (state.isRunning || state.isGameOver) return;

    if (state.backgroundMusic) {
        state.backgroundMusic.muted = state.isMuted;
        state.backgroundMusic.play().catch(() => {});
    }

    if (state.nitroPaused) {
        state.invincible = true;
        state.nitroPaused = false;
        setTimeout(() => {
            state.invincible = false;
        }, 1000);
    }

    state.isRunning = true;
    state.startTime = Date.now();
    state.lastFrameTime = Date.now();
    state.elements.startMessage.classList.add('d-none');
    requestAnimationFrame(gameLoop);
}

function gameLoop() {
    if (state.isGameOver || !state.isRunning) return;

    const now = Date.now();
    const rawDelta = (now - state.lastFrameTime) / 1000;
    const deltaTime = Math.min(Math.max(rawDelta, 0), 0.05);
    state.lastFrameTime = now;

    updatePhysics(deltaTime, handleObstacleHit, handleMissionComplete);
    render();

    requestAnimationFrame(gameLoop);
}

function triggerConsumable(slotIndex) {
    if (!state.isRunning || state.isGameOver) return;
    const btn = document.getElementById(`consumable${slotIndex + 1}`);
    if (!btn || btn.disabled) return;

    const itemId = state.loadout[slotIndex];
    if (!itemId) return;

    if (Number(itemId) === 1) {
        state.shieldActive = true;
        state.player.color = '#38bdf8';
        spawnShockwave(state.player.x + state.player.width / 2, state.player.y - state.player.height / 2, '#38bdf8', 95);
        triggerFlash('#38bdf8', 0.16);
    } else if (Number(itemId) === 2) {
        state.nitroActive = true;
        state.speed *= 2;
        triggerShake(7, 0.25);
        triggerFlash('#fbbf24', 0.18);
        setTimeout(() => {
            state.nitroActive = false;
            state.speed /= 2;
            updateStatusBadges();

            if (state.isGameOver) return;

            state.isRunning = false;
            state.nitroPaused = true;

            const startMsg = state.elements.startMessage;
            startMsg.innerHTML = `
                <div class="ph-start-card animate-fade">
                    <p class="h3 fw-bold text-white mb-2">Nitrous Depleted</p>
                    <p class="text-accent ph-mono small animate-pulse mb-0">Press [SPACE] or Tap to Resume (1s Shield Grace)</p>
                </div>
            `;
            startMsg.classList.remove('d-none');
        }, 5000);
    }

    updateStatusBadges();

    useItem(itemId, state.token, (err) => {
        if (err) console.error('Asset usage sync failed:', err);
    });

    btn.disabled = true;
    btn.innerHTML = `
        <span class="consumable-hotkey">${slotIndex + 1}</span>
        <span class="ph-mono text-muted" style="font-size: 0.65rem;">USED</span>
    `;
    state.loadout[slotIndex] = null;
}

function handleObstacleHit() {
    if (state.nitroActive || state.invincible) return;

    if (state.shieldActive) {
        state.shieldActive = false;
        state.player.color = state.player.baseColor || '#0d6efd';
        updateStatusBadges();
        triggerShake(8, 0.2);
        triggerFlash('#38bdf8', 0.28);
        spawnShockwave(state.player.x + state.player.width / 2, state.player.y - state.player.height / 2, '#38bdf8', 130);
        spawnParticles(state.player.x + state.player.width / 2, state.player.y - state.player.height / 2, '#38bdf8', 18, {
            minVx: -260,
            spreadX: 520,
            minVy: -280,
            maxVy: 80,
            minSize: 3,
            maxSize: 7,
            life: 0.5
        });
        return;
    }

    state.hitsTaken++;
    updateHullUI();
    triggerShake(14, 0.3);
    triggerFlash('#f43f5e', 0.36);
    spawnParticles(state.player.x + state.player.width / 2, state.player.y - state.player.height / 2, '#f43f5e', 20, {
        minVx: -260,
        spreadX: 520,
        minVy: -280,
        maxVy: 80,
        minSize: 3.5,
        maxSize: 8,
        life: 0.55
    });

    if (state.hitsTaken >= 2) {
        triggerGameOver();
        return;
    }

    if (state.enemy) {
        state.enemy.distance = Math.max(0, 100 - (state.hitsTaken * 60));
    }
}

function handleMissionComplete() {
    state.isGameOver = true;
    const results = {
        planet_id: state.planet.planet_id,
        time_elapsed: Math.floor(state.timeElapsed),
        hits_taken: state.hitsTaken,
        total_frames: state.totalFrames,
        game_token: state.gameToken
    };

    completeGame(results, state.token, (err, resData) => {
        if (err) return;

        if (state.backgroundMusic) {
            state.backgroundMusic.pause();
            state.backgroundMusic.currentTime = 0;
        }

        const victoryEl = document.getElementById('victoryScreen');
        victoryEl.classList.remove('d-none');
        victoryEl.classList.add('d-flex');

        const points = resData.points_earned || 0;
        let htmlContent = `
            <div class="my-4 p-3 rounded-3" style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.32);">
                <div class="ph-mono text-uppercase small text-muted mb-1">Mission Reward</div>
                <div class="ph-mono fw-bold fs-2 text-primary">+${points} CREDITS</div>
            </div>
            <div class="d-flex justify-content-center gap-4 ph-mono small text-secondary-soft mb-3">
                <span>TIME: <strong class="text-white">${Math.floor(state.timeElapsed)}s</strong></span>
                <span>HITS: <strong class="text-white">${state.hitsTaken}</strong></span>
            </div>
        `;

        if (resData.nextPlanetUnlocked) {
            htmlContent += '<p class="text-accent fw-semibold mb-0">New planetary sector unlocked on Starchart.</p>';
        } else if (resData.gameCompleted) {
            htmlContent += '<p class="text-success fw-semibold mb-0">All five planetary sectors conquered!</p>';
        }

        document.getElementById('unlockMessage').innerHTML = htmlContent;
    });
}

function triggerGameOver() {
    state.isGameOver = true;
    if (state.backgroundMusic) {
        state.backgroundMusic.pause();
        state.backgroundMusic.currentTime = 0;
    }
    const summary = document.getElementById('gameOverSummary');
    if (summary && state.planet) {
        summary.textContent = `Survived ${Math.floor(state.timeElapsed)}s of ${state.planet.duration_seconds}s on ${state.planet.name}.`;
    }
    const overEl = document.getElementById('gameOverScreen');
    overEl.classList.remove('d-none');
    overEl.classList.add('d-flex');
}

function retryMission() {
    const loadoutIds = state.loadout.map((id) => id || 0).join(',');
    window.location.href = `game.html?planet=${state.planet.planet_id}&loadout=${loadoutIds}`;
}

function abandonMission() {
    if (state.backgroundMusic) {
        state.backgroundMusic.pause();
    }
    window.location.href = 'planets.html';
}

document.addEventListener('DOMContentLoaded', () => {
    const userToken = localStorage.getItem('token');
    const urlParams = new URLSearchParams(window.location.search);
    const planetId = urlParams.get('planet');

    if (!userToken || !planetId) {
        window.location.href = 'planets.html';
        return;
    }

    const loadoutStr = urlParams.get('loadout');
    const selectedLoadout = loadoutStr ? loadoutStr.split(',').map((id) => (id === '0' || id === '') ? null : id) : [];

    apiStartGame(planetId, userToken, (err, data) => {
        if (err || !data || !data.planetData) {
            alert('Deep-space uplink failed.');
            return;
        }
        initGame(data, selectedLoadout, userToken);
    });
});
