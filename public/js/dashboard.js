import { fetchUserPoints, fetchUserProfile } from './query/api.js';

// logout handler
document.getElementById('logoutBtn').addEventListener('click', function (e) {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    window.location.href = 'index.html';
});

// check authentication
const token = localStorage.getItem('token');
if (!token) {
    window.location.href = 'login.html';
} else {
    fetchUserProfile(token, function (err, user) {
        if (!err && user && user.username) {
            document.getElementById('commanderName').textContent = user.username;
        }
    });

    fetchUserPoints(token, function (err, points) {
        if (!err) {
            const el = document.getElementById('pointsDisplay');
            if (typeof window.phAnimateNumber === 'function') {
                window.phAnimateNumber(el, points, 700);
            } else {
                el.textContent = points;
            }
        }
    });
}
