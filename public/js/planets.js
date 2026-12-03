import { fetchPlanets as apiFetchPlanets, fetchPlanetLeaderboard } from './query/api.js';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('logoutBtn').addEventListener('click', function (e) {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        window.location.href = 'index.html';
    });

    const planetsContainer = document.getElementById('planetsContainer');
    const alertPlaceholder = document.getElementById('alertPlaceholder');
    const statsBox = document.getElementById('statsBox');
    const statsBackdrop = document.getElementById('statsBackdrop');
    const statsContent = document.getElementById('statsContent');
    const closeStatsBtn = document.getElementById('closeStats');
    const missionLaunchBtn = document.getElementById('missionLaunchBtn');
    const leaderboardBtn = document.getElementById('leaderboardBtn');
    const leaderboardList = document.getElementById('leaderboardList');
    const leaderboardModal = new bootstrap.Modal(document.getElementById('leaderboardModal'));

    const PLANET_BG_FALLBACK = {
        1: '/images/planets/terra_bg.png',
        2: '/images/planets/frost_bg.png',
        3: '/images/planets/magma_bg.png',
        4: '/images/planets/cyber_bg.png',
        5: '/images/planets/void_bg.png'
    };

    apiFetchPlanets(token, (err, planets) => {
        if (err) {
            showAlert('danger', 'Failed to load planets: ' + err.message);
            planetsContainer.innerHTML = '<p class="text-center text-danger py-4">Error loading Starchart.</p>';
            return;
        }
        renderPlanets(planets);
    });

    function renderPlanets(planets) {
        planetsContainer.innerHTML = '';
        planets.forEach((planet, idx) => {
            const isUnlocked = Boolean(planet.is_unlocked);
            const statusClass = isUnlocked ? '' : 'locked';
            const sectorCode = `SEC-0${planet.order_index}`;

            const col = document.createElement('div');
            col.className = 'col-6 col-md-4 col-lg-2 animate-fade';
            col.style.animationDelay = `${idx * 45}ms`;
            col.innerHTML = `
                <div class="planet-card ${statusClass}" data-planet-id="${planet.planet_id}" role="button" tabindex="0">
                    <div class="planet-img-container p-img-${planet.order_index}"></div>
                    <div class="ph-mono text-muted mt-3" style="font-size: 0.68rem;">${sectorCode}</div>
                    <h2 class="h6 mt-1 mb-1 fw-bold text-uppercase letter-spacing-1">${escapeHtml(planet.name)}</h2>
                    <div class="ph-mono small text-secondary-soft">${planet.speed} px/s</div>
                    <div class="planet-lock-pill ${isUnlocked ? 'is-open' : 'is-locked'}">
                        <i class="bi ${isUnlocked ? 'bi-unlock-fill' : 'bi-lock-fill'}"></i>
                        ${isUnlocked ? 'Open' : 'Locked'}
                    </div>
                </div>
            `;

            const card = col.querySelector('.planet-card');
            const handleActivate = () => {
                if (isUnlocked) {
                    showPlanetStats(planet);
                } else {
                    showAlert('warning', 'Sector locked. Complete the previous planet to decrypt orbital coordinates.');
                }
            };
            card.addEventListener('click', handleActivate);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleActivate();
                }
            });

            planetsContainer.appendChild(col);
        });

        // Coming Soon placeholder
        const comingSoonCol = document.createElement('div');
        comingSoonCol.className = 'col-6 col-md-4 col-lg-2 animate-fade';
        comingSoonCol.style.animationDelay = `${planets.length * 45}ms`;
        comingSoonCol.innerHTML = `
            <div class="planet-card locked" style="cursor: default;">
                <div class="planet-img-container d-flex align-items-center justify-content-center bg-transparent shadow-none"
                     style="border: 1.5px dashed rgba(255,255,255,0.2); background-image: none;">
                    <i class="bi bi-plus-lg fs-2 text-muted opacity-50"></i>
                </div>
                <div class="ph-mono text-muted mt-3" style="font-size: 0.68rem;">SEC-06</div>
                <h2 class="h6 mt-1 mb-1 fw-bold text-uppercase letter-spacing-1 text-muted">Uncharted</h2>
                <div class="ph-mono small text-muted">--- px/s</div>
                <div class="planet-lock-pill is-locked">Coming Soon</div>
            </div>
        `;
        planetsContainer.appendChild(comingSoonCol);
    }

    function showPlanetStats(planet) {
        const bgUrl = planet.background_image || PLANET_BG_FALLBACK[planet.order_index] || '/images/planets/terra_bg.png';
        const diffLevel = getDifficulty(planet.order_index);
        const speedPct = Math.min(100, Math.round((planet.speed / 1000) * 100));

        statsContent.innerHTML = `
            <div class="ph-briefing-banner" style="background-image: url('${escapeHtml(bgUrl)}');">
                <div class="position-relative h-100 d-flex flex-column justify-content-end p-3 text-start" style="z-index: 2;">
                    <span class="ph-mono small text-primary">SECTOR 0${planet.order_index}</span>
                    <h2 class="h2 fw-bold mb-0">${escapeHtml(planet.name)}</h2>
                </div>
            </div>
            <p class="text-secondary-soft text-start small mb-4">${escapeHtml(planet.description || 'Orbital analysis complete. Prepare for descent.')}</p>
            <div class="row g-3 text-start">
                <div class="col-6">
                    <div class="glass-card p-3">
                        <small class="ph-mono text-muted d-block text-uppercase" style="font-size: 0.68rem;">Threat Class</small>
                        <span class="fw-bold text-white">${diffLevel}</span>
                    </div>
                </div>
                <div class="col-6">
                    <div class="glass-card p-3">
                        <small class="ph-mono text-muted d-block text-uppercase" style="font-size: 0.68rem;">Run Duration</small>
                        <span class="fw-bold text-accent ph-mono">${planet.duration_seconds}s</span>
                    </div>
                </div>
                <div class="col-12">
                    <div class="glass-card p-3">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <small class="ph-mono text-muted text-uppercase" style="font-size: 0.68rem;">Ground Velocity</small>
                            <span class="fw-bold text-primary ph-mono">${planet.speed} px/s</span>
                        </div>
                        <div class="ph-progress-track m-0" style="max-width: 100%;">
                            <div class="ph-progress-fill" style="width: ${speedPct}%;"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        missionLaunchBtn.href = `loadout.html?planet=${planet.planet_id}`;
        leaderboardBtn.onclick = () => showLeaderboard(planet.planet_id, planet.name);

        statsBox.style.display = 'block';
        statsBackdrop.style.display = 'flex';
    }

    function showLeaderboard(planetId, planetName) {
        document.querySelector('#leaderboardModal .modal-title').textContent = `Top Runners - ${planetName}`;
        leaderboardList.innerHTML = '<div class="text-center p-4"><div class="spinner-border text-accent"></div></div>';

        leaderboardModal.show();

        fetchPlanetLeaderboard(planetId, token, (err, data) => {
            if (err) {
                leaderboardList.innerHTML = `<div class="p-4 text-center text-danger">Failed to load leaderboard: ${escapeHtml(err.message)}</div>`;
                return;
            }

            if (!data || data.length === 0) {
                leaderboardList.innerHTML = '<div class="p-4 text-center text-muted small">No successful runs logged yet. Be the first to clear this sector.</div>';
                return;
            }

            let html = '';
            data.forEach((entry, index) => {
                const rankClass = index === 0 ? 'text-warning' : (index === 1 ? 'text-accent' : (index === 2 ? 'text-primary' : 'text-muted'));
                const medal = index === 0 ? '<i class="bi bi-trophy-fill me-1"></i>' : '';

                html += `
                    <div class="list-group-item bg-transparent border-bottom border-white border-opacity-10 d-flex justify-content-between align-items-center px-4 py-3">
                        <div class="d-flex align-items-center gap-3">
                            <span class="ph-mono fw-bold fs-6 ${rankClass}" style="min-width: 2.2rem;">${medal}#${index + 1}</span>
                            <div>
                                <div class="fw-semibold text-white">${escapeHtml(entry.username)}</div>
                                <small class="text-muted">${entry.times_completed} ${entry.times_completed === 1 ? 'clear' : 'clears'}</small>
                            </div>
                        </div>
                        <div class="text-end">
                            <div class="fw-bold text-accent ph-mono">${entry.best_time_seconds}s</div>
                            <small class="text-muted" style="font-size: 0.7rem;">best time</small>
                        </div>
                    </div>
                `;
            });
            leaderboardList.innerHTML = html;
        });
    }

    function hideStats() {
        statsBox.style.display = 'none';
        statsBackdrop.style.display = 'none';
    }

    closeStatsBtn.addEventListener('click', hideStats);
    statsBackdrop.addEventListener('click', (e) => {
        if (e.target === statsBackdrop) hideStats();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && statsBackdrop.style.display === 'flex') hideStats();
    });

    function getDifficulty(order) {
        const levels = ['Novice', 'Ranger', 'Veteran', 'Elite', 'Legendary'];
        return levels[order - 1] || 'Unknown';
    }

    function showAlert(type, message) {
        alertPlaceholder.innerHTML = `
            <div class="alert alert-${type} alert-dismissible fade show border-0 animate-fade" role="alert">
                ${escapeHtml(message)}
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    }
});
