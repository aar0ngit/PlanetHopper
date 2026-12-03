import { jump, duck, stopDucking } from './physics.js';
import { state } from './state.js';

// bind all inputs
export function bindInputs(handlers) {
    const { onStart, onAbandon, onRetry, onUseItem, onToggleMute } = handlers;

    // keyboard controls
    document.addEventListener('keydown', (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
            e.preventDefault();
        }
        if (!state.isRunning && !state.isGameOver && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
            onStart();
            return;
        }
        if (state.isGameOver) return;

        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') jump();
        if (e.code === 'ArrowDown' || e.code === 'KeyS') duck();

        if (['1', '2', '3', '4'].includes(e.key)) {
            onUseItem(parseInt(e.key, 10) - 1);
        }
    });

    document.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowDown' || e.code === 'KeyS') stopDucking();
    });

    // tap/click to launch
    document.addEventListener('click', (e) => {
        if (!state.isRunning && !state.isGameOver) {
            if (e.target.closest('button') || e.target.closest('a')) return;
            onStart();
        }
    });

    // touch / mouse HUD button listeners
    const jumpBtn = document.getElementById('jumpBtn');
    const duckBtn = document.getElementById('duckBtn');

    if (jumpBtn) {
        jumpBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!state.isRunning && !state.isGameOver) onStart();
            else jump();
        });
    }
    if (duckBtn) {
        duckBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            duck();
        });
        duckBtn.addEventListener('pointerup', () => stopDucking());
        duckBtn.addEventListener('pointerleave', () => stopDucking());
        duckBtn.addEventListener('pointercancel', () => stopDucking());
    }

    const toggleControlsBtn = document.getElementById('toggleControlsBtn');
    if (toggleControlsBtn) {
        toggleControlsBtn.onclick = () => {
            const controls = document.getElementById('mobileControls');
            controls.classList.toggle('d-none');
            controls.classList.toggle('d-flex');
        };
    }

    const muteBtn = document.getElementById('muteBtn');
    if (muteBtn && onToggleMute) {
        muteBtn.onclick = () => onToggleMute();
    }

    const abandonBtn = document.getElementById('abandonBtn');
    if (abandonBtn) abandonBtn.onclick = () => onAbandon();

    // screen navigation
    const goBack = () => window.location.href = 'planets.html';
    if (document.getElementById('backToPlanetsBtn')) document.getElementById('backToPlanetsBtn').onclick = goBack;
    if (document.getElementById('gameOverBackBtn')) document.getElementById('gameOverBackBtn').onclick = goBack;
    if (document.getElementById('gameOverRetryBtn')) document.getElementById('gameOverRetryBtn').onclick = onRetry;
}
