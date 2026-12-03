import { fetchInventory as apiFetchInventory } from './query/api.js';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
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

    let userId;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        userId = payload.userId;
    } catch (e) {
        window.location.href = 'login.html';
        return;
    }

    const inventoryList = document.getElementById('inventoryList');
    const alertPlaceholder = document.getElementById('alertPlaceholder');

    apiFetchInventory(userId, token, (err, items) => {
        if (err) {
            showAlert('danger', 'Hangar scan failed: ' + err.message);
            inventoryList.innerHTML = '<div class="col-12 text-center text-muted py-4">Uplink lost.</div>';
            return;
        }
        renderInventory(items || []);
    });

    function renderInventory(items) {
        inventoryList.innerHTML = '';

        if (items.length === 0) {
            inventoryList.innerHTML = `
                <div class="col-12 text-center py-5">
                    <div class="feature-icon mx-auto mb-3" style="background: rgba(255,255,255,0.04); color: var(--text-muted);">
                        <i class="bi bi-box-seam fs-4"></i>
                    </div>
                    <p class="text-muted mb-3">Hangar bay is empty. No mission equipment stocked yet.</p>
                    <a href="shop.html" class="btn btn-sm btn-outline-accent px-4 py-2">Browse Galactic Shop</a>
                </div>
            `;
            return;
        }

        items.forEach((item, idx) => {
            const col = document.createElement('div');
            col.className = 'col-md-6 col-lg-4 animate-fade';
            col.style.animationDelay = `${idx * 70}ms`;
            col.innerHTML = `
                <div class="glass-card p-4 h-100 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <div class="feature-icon mb-0" style="width: 52px; height: 52px; background: var(--accent-soft); color: var(--accent);">
                            <i class="bi ${item.icon_class ? escapeHtml(item.icon_class) : 'bi-box-fill'} fs-4"></i>
                        </div>
                        <div class="text-primary fw-bold fs-4 ph-mono">x${item.quantity}</div>
                    </div>
                    <h2 class="h5 fw-bold mb-1">${escapeHtml(item.name)}</h2>
                    <p class="text-muted small mb-4 flex-grow-1">${escapeHtml(item.description || 'Sealed mission asset.')}</p>
                    <div class="d-flex justify-content-between align-items-center pt-3 border-top border-white border-opacity-10">
                        <span class="ph-mono small text-uppercase px-2 py-1 rounded-2"
                              style="background: var(--accent-soft); color: var(--accent); font-size: 0.7rem;">
                            ${escapeHtml(item.effect_type)}
                        </span>
                        <small class="text-success ph-mono" style="font-size: 0.72rem;">Ready for deploy</small>
                    </div>
                </div>
            `;
            inventoryList.appendChild(col);
        });
    }

    function showAlert(type, message) {
        alertPlaceholder.innerHTML = `
            <div class="alert alert-${type} border-0 animate-fade d-flex justify-content-between align-items-center mb-4" role="alert">
                <span>${escapeHtml(message)}</span>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    }
});
