import { state } from './state.js';
import { getObstacleRect } from './obstacles.js';

export function spawnParticles(x, y, color, count = 10, options = {}) {
    const spreadX = options.spreadX ?? 160;
    const minVx = options.minVx ?? -160;
    const minVy = options.minVy ?? -260;
    const maxVy = options.maxVy ?? -40;
    const minSize = options.minSize ?? 3;
    const maxSize = options.maxSize ?? 7;
    const life = options.life ?? 0.45;

    for (let i = 0; i < count; i++) {
        state.particles.push({
            x,
            y,
            vx: minVx + Math.random() * spreadX,
            vy: minVy + Math.random() * (maxVy - minVy),
            size: minSize + Math.random() * (maxSize - minSize),
            life: life * (0.65 + Math.random() * 0.5),
            maxLife: life,
            color
        });
    }
}

export function spawnShockwave(x, y, color = '#38bdf8', maxRadius = 110) {
    state.shockwaves.push({
        x,
        y,
        radius: 12,
        maxRadius,
        life: 0.36,
        maxLife: 0.36,
        color
    });
}

export function triggerShake(intensity = 10, duration = 0.22) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeTime = Math.max(state.shakeTime, duration);
}

export function triggerFlash(color = '#f43f5e', alpha = 0.35) {
    state.flashColor = color;
    state.flashAlpha = Math.max(state.flashAlpha, alpha);
}

// jump logic
export function jump() {
    if (state.player.y >= state.groundY) {
        state.player.velocityY = -600;
        state.player.squashX = 0.8;
        state.player.squashY = 1.24;
        spawnParticles(state.player.x + state.player.width * 0.5, state.groundY - 2, 'rgba(255,255,255,0.85)', 8, {
            minVx: -220,
            spreadX: 200,
            minVy: -150,
            maxVy: -20,
            minSize: 3,
            maxSize: 6,
            life: 0.38
        });
    }
}

// duck logic
export function duck() {
    if (state.player.y < state.groundY) {
        state.player.velocityY = 1500;
        state.isSlamming = true;
        state.player.squashX = 0.78;
        state.player.squashY = 1.25;
    }
    if (state.player.state !== 'ducking') {
        state.player.state = 'ducking';
        state.player.height = 30;
    }
}

// restore height when duck ends
export function stopDucking() {
    if (state.player.state === 'ducking') {
        state.player.state = 'running';
        state.player.height = 60;
        state.player.squashX = 0.9;
        state.player.squashY = 1.12;
    }
}

// main physics update
export function updatePhysics(deltaTime, onHit, onComplete) {
    if (state.isGameOver) return;

    state.timeElapsed += deltaTime;
    state.totalFrames++;
    state.elements.timeDisplay.textContent = Math.floor(state.timeElapsed);

    // update mission progress bar
    const duration = state.planet?.duration_seconds || 30;
    const pct = Math.min(100, Math.max(0, (state.timeElapsed / duration) * 100));
    if (state.elements.progressFill) {
        state.elements.progressFill.style.width = `${pct.toFixed(1)}%`;
    }
    if (state.elements.progressPct) {
        state.elements.progressPct.textContent = `${Math.floor(pct)}%`;
    }

    const moveAmt = state.speed * deltaTime;
    state.distanceTraveled += moveAmt;

    // apply gravity
    const wasInAir = state.player.y < state.groundY;
    state.player.velocityY += state.gravity * deltaTime;
    state.player.y += state.player.velocityY * deltaTime;

    // floor collision
    if (state.player.y >= state.groundY) {
        state.player.y = state.groundY;
        state.player.velocityY = 0;

        if (state.isSlamming) {
            state.isSlamming = false;
            state.player.squashX = 1.32;
            state.player.squashY = 0.72;
            triggerShake(9, 0.16);
            spawnShockwave(state.player.x + state.player.width / 2, state.groundY - 4, '#fbbf24', 120);
            spawnParticles(state.player.x + state.player.width / 2, state.groundY - 2, '#fbbf24', 16, {
                minVx: -280,
                spreadX: 560,
                minVy: -260,
                maxVy: -50,
                minSize: 3,
                maxSize: 7,
                life: 0.45
            });
        } else if (wasInAir) {
            state.player.squashX = 1.2;
            state.player.squashY = 0.82;
            spawnParticles(state.player.x + state.player.width / 2, state.groundY - 2, 'rgba(255,255,255,0.75)', 7, {
                minVx: -190,
                spreadX: 260,
                minVy: -110,
                maxVy: -20,
                minSize: 2.5,
                maxSize: 5.5,
                life: 0.32
            });
        }
    }

    // recover player squash & stretch smoothly
    const spring = Math.min(1, deltaTime * 14);
    state.player.squashX += (1 - state.player.squashX) * spring;
    state.player.squashY += (1 - state.player.squashY) * spring;

    // running stride dust / nitro sparks
    if (state.player.y >= state.groundY && Math.random() < (state.nitroActive ? 0.85 : 0.3)) {
        spawnParticles(
            state.player.x + 6,
            state.groundY - 3,
            state.nitroActive ? '#38bdf8' : 'rgba(255,255,255,0.45)',
            1,
            {
                minVx: -(state.speed * 0.65),
                spreadX: 60,
                minVy: -65,
                maxVy: -10,
                minSize: state.nitroActive ? 4 : 2.5,
                maxSize: state.nitroActive ? 7 : 4.5,
                life: 0.28
            }
        );
    }

    // update active particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * deltaTime;
        pt.y += pt.vy * deltaTime;
        pt.vy += 420 * deltaTime;
        pt.life -= deltaTime;
        if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // update shockwaves
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
        const sw = state.shockwaves[i];
        sw.life -= deltaTime;
        const progress = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.radius = 12 + (sw.maxRadius - 12) * (1 - Math.pow(1 - progress, 2));
        if (sw.life <= 0) state.shockwaves.splice(i, 1);
    }

    // decay shake & flash
    if (state.shakeTime > 0) {
        state.shakeTime = Math.max(0, state.shakeTime - deltaTime);
        if (state.shakeTime === 0) state.shakeIntensity = 0;
    }
    if (state.flashAlpha > 0) {
        state.flashAlpha = Math.max(0, state.flashAlpha - deltaTime * 1.6);
    }

    // enemy move closer over time
    if (state.enemy.distance > 150) {
        state.enemy.distance -= 10 * deltaTime;
    }

    // danger warning ui
    const isDanger = state.enemy.distance < 200 && state.hitsTaken > 0;
    if (state.elements.dangerWarning) {
        state.elements.dangerWarning.style.display = isDanger ? 'inline-block' : 'none';
    }
    if (state.elements.hudOverlay) {
        state.elements.hudOverlay.classList.toggle('is-danger', isDanger);
        state.elements.hudOverlay.classList.toggle('is-nitro', state.nitroActive);
    }

    // check for collisions
    checkCollisions((hitDetected, obstacle) => {
        if (hitDetected) onHit(obstacle);
    });

    // check if mission finished
    if (state.timeElapsed >= state.planet.duration_seconds) {
        onComplete();
    }
}

// collision detection logic using shared obstacle hitboxes
function checkCollisions(callback) {
    const padding = 6;
    const { player, obstacles, distanceTraveled, groundY } = state;

    const pRect = {
        x: player.x + padding,
        y: player.y - player.height + padding,
        w: player.width - (padding * 2),
        h: player.height - (padding * 2)
    };

    for (let obs of obstacles) {
        const obsScreenX = obs.position_x - distanceTraveled + 100;
        if (obsScreenX > -120 && obsScreenX < 900) {
            const obsRect = getObstacleRect(obs, obsScreenX, groundY);

            if (pRect.x < obsRect.x + obsRect.w &&
                pRect.x + pRect.w > obsRect.x &&
                pRect.y < obsRect.y + obsRect.h &&
                pRect.y + pRect.h > obsRect.y) {
                if (!obs.hit) {
                    obs.hit = true;
                    callback(true, obs);
                    return;
                }
            }
        }
    }
    callback(false, null);
}
