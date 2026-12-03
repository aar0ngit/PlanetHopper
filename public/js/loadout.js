import { fetchInventory as apiFetchInventory, introspectToken } from './query/api.js';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const planetId = urlParams.get('planet');
    if (!planetId) {
        window.location.href = 'planets.html';
        return;
    }

    const inventoryContainer = document.getElementById('inventoryContainer');
    const alertPlaceholder = document.getElementById('alertPlaceholder');
    const startGameBtn = document.getElementById('startGameBtn');

    let loadout = [null, null, null, null];
    let itemMap = {};
    let inventoryItems = [];

    introspectToken(token, function (err, data) {
        if (err) {
            window.location.href = 'login.html';
            return;
        }
        apiFetchInventory(data.userId, token, function (invErr, items) {
            if (invErr) {
                showAlert('danger', 'System scan failed: ' + invErr.message);
                return;
            }
            inventoryItems = items || [];
            renderInventory(inventoryItems);
        });
    });

    function renderInventory(items) {
        inventoryContainer.innerHTML = '';
        const usable = items.filter((item) => item.quantity > 0);
        if (usable.length === 0) {
            inventoryContainer.innerHTML = `
                <div class="col-12 p-4 text-center">
                    <p class="text-muted small mb-3">No consumables in hangar. You can still launch without gear.</p>
                    <a href="shop.html" class="btn btn-sm btn-outline-accent">Visit Galactic Shop</a>
                </div>
            `;
            return;
        }

        usable.forEach((item) => {
            itemMap[item.item_id] = item;
            const equippedCount = loadout.filter((id) => id === item.item_id).length;
            const remaining = Math.max(0, item.quantity - equippedCount);

            const col = document.createElement('div');
            col.className = 'col-12 col-xl-6';
            col.innerHTML = `
                <div class="glass-card p-3 h-100 cursor-pointer d-flex align-items-center justify-content-between gap-2 ${remaining === 0 ? 'opacity-50' : ''}" role="button" tabindex="0">
                    <div class="d-flex align-items-center gap-3" style="min-width: 0;">
                        <div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 42px; height: 42px; background: var(--accent-soft); color: var(--accent);">
                            <i class="bi ${item.icon_class ? escapeHtml(item.icon_class) : 'bi-box-fill'} fs-5"></i>
                        </div>
                        <div style="min-width: 0;">
                            <div class="fw-bold small text-white text-truncate">${escapeHtml(item.name)}</div>
                            <div class="ph-mono text-muted" style="font-size: 0.72rem;">${remaining} left</div>
                        </div>
                    </div>
                    <span class="ph-mono fw-bold text-accent text-nowrap flex-shrink-0">x${item.quantity}</span>
                </div>
            `;
            const card = col.querySelector('.glass-card');
            card.addEventListener('click', () => equipItem(item.item_id));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    equipItem(item.item_id);
                }
            });
            inventoryContainer.appendChild(col);
        });
    }

    function equipItem(itemId) {
        const emptySlotIndex = loadout.indexOf(null);
        if (emptySlotIndex === -1) {
            showAlert('warning', 'Loadout full (4/4). Click an equipped slot to free space.');
            return;
        }

        const ownedItem = itemMap[itemId];
        const countInLoadout = loadout.filter((id) => id === itemId).length;
        if (countInLoadout >= ownedItem.quantity) {
            showAlert('warning', `All owned ${ownedItem.name} units are already slotted.`);
            return;
        }

        loadout[emptySlotIndex] = itemId;
        updateSlotUI(emptySlotIndex);
        renderInventory(inventoryItems);
    }

    function unequipItem(slotIndex) {
        loadout[slotIndex] = null;
        updateSlotUI(slotIndex);
        renderInventory(inventoryItems);
    }

    function updateSlotUI(index) {
        const slotBtn = document.getElementById(`slot${index + 1}`);
        const itemId = loadout[index];

        if (itemId) {
            const item = itemMap[itemId];
            slotBtn.innerHTML = `
                <span class="d-flex align-items-center gap-2" style="min-width: 0;">
                    <span class="ph-kbd flex-shrink-0">${index + 1}</span>
                    <i class="bi ${item.icon_class ? escapeHtml(item.icon_class) : 'bi-box'} text-accent flex-shrink-0"></i>
                    <span class="fw-semibold text-white text-truncate">${escapeHtml(item.name)}</span>
                </span>
                <span class="ph-mono small text-muted text-nowrap flex-shrink-0 ms-2">Remove ×</span>
            `;
            slotBtn.classList.add('is-equipped');
            slotBtn.onclick = () => unequipItem(index);
        } else {
            slotBtn.innerHTML = `
                <span><span class="ph-kbd me-2">${index + 1}</span><span class="text-muted">Empty Slot</span></span>
            `;
            slotBtn.classList.remove('is-equipped');
            slotBtn.onclick = null;
        }
    }

    startGameBtn.addEventListener('click', () => {
        const loadoutIds = loadout.map((id) => id || 0).join(',');
        window.location.href = `game.html?planet=${planetId}&loadout=${loadoutIds}`;
    });

    function showAlert(type, message) {
        alertPlaceholder.innerHTML = `
            <div class="alert alert-${type} border-0 animate-fade d-flex justify-content-between align-items-center" role="alert">
                <span>${escapeHtml(message)}</span>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    }
});
