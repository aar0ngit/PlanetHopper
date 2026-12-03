import {
    fetchChallenges,
    createChallenge as apiCreateChallenge,
    deleteChallenge as apiDeleteChallenge,
    submitCompletion as apiSubmitCompletion,
    fetchCompletions as apiFetchCompletions
} from './query/api.js';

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

    let currentUserId;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        currentUserId = payload.userId;
    } catch (e) {
        window.location.href = 'login.html';
        return;
    }

    const challengesContainer = document.getElementById('challengesContainer');
    const logsContainer = document.getElementById('logsContainer');
    const alertPlaceholder = document.getElementById('alertPlaceholder');

    const createModal = new bootstrap.Modal(document.getElementById('createChallengeModal'));
    const completeModal = new bootstrap.Modal(document.getElementById('completeChallengeModal'));
    const viewLogsModal = new bootstrap.Modal(document.getElementById('viewLogsModal'));

    const createForm = document.getElementById('createChallengeForm');
    const completeForm = document.getElementById('completeChallengeForm');

    let selectedChallengeId = null;

    refreshData();

    function refreshData() {
        fetchChallenges((err, challenges) => {
            if (err) {
                showAlert('danger', 'Uplink failed: ' + err.message);
                return;
            }
            renderChallenges(challenges || []);
        });
    }

    function renderChallenges(challenges) {
        challengesContainer.innerHTML = '';
        if (challenges.length === 0) {
            challengesContainer.innerHTML = '<div class="col-12 text-center py-5 text-muted">No community challenges found yet. Broadcast the first one!</div>';
            return;
        }

        challenges.forEach((challenge, idx) => {
            const isCreator = (challenge.created_by == currentUserId);
            const safeTitle = escapeHtml(challenge.title);
            const safeDesc = escapeHtml(challenge.description || 'No mission summary provided.');

            const col = document.createElement('div');
            col.className = 'col-md-6 col-xl-4 animate-fade';
            col.style.animationDelay = `${Math.min(idx * 55, 350)}ms`;
            col.innerHTML = `
                <div class="glass-card p-4 h-100 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <span class="ph-mono fw-bold px-2 py-1 rounded-2 small"
                              style="background: var(--success-soft); color: var(--success); border: 1px solid rgba(52,211,153,0.28);">
                            +${challenge.points_value} CR
                        </span>
                        ${isCreator ? '<span class="ph-mono small text-muted">YOUR POST</span>' : '<span class="ph-mono small text-muted">OPEN</span>'}
                    </div>
                    <h2 class="h5 fw-bold mb-2">${safeTitle}</h2>
                    <p class="text-muted small mb-4 flex-grow-1">${safeDesc}</p>

                    <div class="d-flex flex-column gap-2 mt-auto">
                        ${isCreator
                            ? `<button class="btn btn-outline-danger w-100 delete-btn" data-id="${challenge.challenge_id}">Retract Broadcast</button>`
                            : `<button class="btn btn-primary w-100 complete-btn" data-id="${challenge.challenge_id}" data-title="${safeTitle}">Complete & Earn</button>`
                        }
                        <button class="btn btn-outline-light btn-sm w-100 view-logs-btn" data-id="${challenge.challenge_id}">
                            <i class="bi bi-journal-text me-1"></i>View Logs
                        </button>
                    </div>
                </div>
            `;
            challengesContainer.appendChild(col);
        });

        document.querySelectorAll('.delete-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (confirm('Retract this challenge broadcast?')) {
                    deleteChallenge(btn.dataset.id);
                }
            });
        });

        document.querySelectorAll('.complete-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedChallengeId = btn.dataset.id;
                document.getElementById('completeChallengeTitle').textContent = btn.dataset.title;
                completeModal.show();
            });
        });

        document.querySelectorAll('.view-logs-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                showLogs(btn.dataset.id);
            });
        });
    }

    createForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(createForm);
        const data = Object.fromEntries(formData.entries());

        apiCreateChallenge(data, token, (err) => {
            if (err) {
                showAlert('danger', 'Transmission failed: ' + err.message);
            } else {
                showAlert('success', 'Challenge broadcasted to the community.');
                createModal.hide();
                createForm.reset();
                refreshData();
            }
        });
    });

    completeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const notes = document.getElementById('completeNotes').value;
        const today = new Date().toISOString().split('T')[0];

        apiSubmitCompletion(selectedChallengeId, { completion_date: today, notes }, token, (err, resData) => {
            if (err) {
                showAlert('danger', 'Could not submit completion: ' + err.message);
            } else if (resData && resData.points_earned) {
                showAlert('success', `Challenge complete! Earned +${resData.points_earned} Galactic Credits.`);
                completeModal.hide();
                completeForm.reset();
                refreshData();
            } else {
                showAlert('warning', (resData && resData.message) || 'Log rejected by Star Command.');
            }
        });
    });

    function showLogs(challengeId) {
        logsContainer.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-accent"></div></div>';
        viewLogsModal.show();

        apiFetchCompletions(challengeId, token, (err, logs) => {
            if (err) {
                logsContainer.innerHTML = `<div class="col-12 text-center text-danger">${escapeHtml(err.message)}</div>`;
                return;
            }

            if (!logs || logs.length === 0) {
                logsContainer.innerHTML = '<div class="col-12 text-center py-5 text-muted small">No pilots have logged this challenge yet.</div>';
                return;
            }

            logsContainer.innerHTML = '';
            logs.forEach((log) => {
                const date = new Date(log.completion_date).toLocaleDateString();
                const col = document.createElement('div');
                col.className = 'col-md-6';
                col.innerHTML = `
                    <div class="glass-card p-3 h-100">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="fw-bold text-accent small">@${escapeHtml(log.username)}</span>
                            <small class="ph-mono text-muted" style="font-size: 0.72rem;">${escapeHtml(date)}</small>
                        </div>
                        <p class="small mb-0 text-secondary-soft">"${escapeHtml(log.notes || 'No notes provided.')}"</p>
                    </div>
                `;
                logsContainer.appendChild(col);
            });
        });
    }

    function deleteChallenge(id) {
        apiDeleteChallenge(id, token, (err) => {
            if (err) showAlert('danger', 'Retraction failed.');
            else {
                showAlert('success', 'Challenge broadcast retracted.');
                refreshData();
            }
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
