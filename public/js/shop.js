import {
    fetchUserPoints,
    fetchShopItems,
    purchaseItem
} from './query/api.js';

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

    const pointsDisplay = document.getElementById('userPoints');
    const itemsContainer = document.getElementById('shopItemsContainer');
    const alertPlaceholder = document.getElementById('alertPlaceholder');

    const purchaseModal = new bootstrap.Modal(document.getElementById('purchaseModal'));
    const modalItemName = document.getElementById('buyingItemName');
    const modalItemDesc = document.getElementById('buyingItemDesc');
    const modalItemCost = document.getElementById('buyingItemCost');
    const modalItemIcon = document.getElementById('buyingItemIcon');
    const confirmPurchaseBtn = document.getElementById('confirmPurchaseBtn');

    let currentItemToBuy = null;

    refreshPoints();
    fetchShopItems((err, items) => {
        if (err) {
            showAlert('danger', 'Scanner malfunction: ' + err.message);
            itemsContainer.innerHTML = '<div class="col-12 text-center text-danger py-4">Supply depot connection lost.</div>';
            return;
        }
        renderItems(items);
    });

    function refreshPoints() {
        fetchUserPoints(token, (err, points) => {
            if (!err) {
                if (typeof window.phAnimateNumber === 'function') {
                    window.phAnimateNumber(pointsDisplay, points, 550);
                } else {
                    pointsDisplay.textContent = points;
                }
            }
        });
    }

    confirmPurchaseBtn.addEventListener('click', () => {
        if (!currentItemToBuy) return;
        confirmPurchaseBtn.disabled = true;
        confirmPurchaseBtn.textContent = 'Processing...';

        purchaseItem(currentItemToBuy.id, token, (err) => {
            confirmPurchaseBtn.disabled = false;
            confirmPurchaseBtn.textContent = 'Authorize Transaction';
            purchaseModal.hide();
            if (err) {
                showAlert('danger', 'Transaction rejected: ' + err.message);
            } else {
                showAlert('success', `Acquisition complete: ${currentItemToBuy.name} added to your hangar.`);
                refreshPoints();
            }
        });
    });

    function renderItems(items) {
        itemsContainer.innerHTML = '';
        items.forEach((item, idx) => {
            const iconClass = item.icon_class || 'bi-box';
            const specLabel = item.effect_duration
                ? `${item.effect_duration}s Active`
                : 'Single-Hit Guard';

            const col = document.createElement('div');
            col.className = 'col-md-6 col-lg-4 animate-fade';
            col.style.animationDelay = `${idx * 80}ms`;
            col.innerHTML = `
                <div class="glass-card p-4 h-100 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-start mb-4">
                        <div class="feature-icon mb-0" style="width: 58px; height: 58px; background: var(--accent-soft); color: var(--accent);">
                            <i class="bi ${escapeHtml(iconClass)} fs-3"></i>
                        </div>
                        <span class="ph-mono small px-2 py-1 rounded-2" style="background: rgba(255,255,255,0.05); border: 1px solid var(--border-subtle); color: var(--text-secondary);">
                            ${escapeHtml(specLabel)}
                        </span>
                    </div>

                    <h2 class="h4 fw-bold mb-2">${escapeHtml(item.name)}</h2>
                    <p class="text-muted small mb-4 flex-grow-1">${escapeHtml(item.description || 'Mission consumable equipment.')}</p>

                    <div class="d-flex justify-content-between align-items-center pt-3 mb-3 border-top border-white border-opacity-10">
                        <span class="ph-mono small text-muted">PRICE</span>
                        <span class="ph-mono fs-4 fw-bold text-primary">${item.cost} <small class="fs-6 text-muted">CR</small></span>
                    </div>

                    <button class="btn btn-primary w-100 buy-btn"
                        data-id="${item.item_id}"
                        data-name="${escapeHtml(item.name)}"
                        data-desc="${escapeHtml(item.description || '')}"
                        data-cost="${item.cost}"
                        data-icon="${escapeHtml(iconClass)}">
                        Acquire Item
                    </button>
                </div>
            `;
            itemsContainer.appendChild(col);
        });

        document.querySelectorAll('.buy-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                currentItemToBuy = {
                    id: btn.dataset.id,
                    name: btn.dataset.name,
                    cost: btn.dataset.cost,
                    desc: btn.dataset.desc,
                    icon: btn.dataset.icon
                };
                modalItemName.textContent = currentItemToBuy.name;
                modalItemDesc.textContent = currentItemToBuy.desc;
                modalItemCost.textContent = currentItemToBuy.cost;
                if (modalItemIcon) {
                    modalItemIcon.className = `bi ${currentItemToBuy.icon} fs-2`;
                }
                purchaseModal.show();
            });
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
