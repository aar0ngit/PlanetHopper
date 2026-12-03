import { fetchMethod } from './query/api.js';

// handle login
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const alertPlaceholder = document.getElementById('alertPlaceholder');
    const submitBtn = document.getElementById('loginSubmitBtn');

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const userData = {
                username: document.getElementById('username').value.trim(),
                password: document.getElementById('password').value
            };

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Authenticating...';
            }

            const callback = (error, data) => {
                if (error) {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Launch Session';
                    }
                    showAlert('danger', error.message || 'Login failed');
                } else {
                    localStorage.setItem('token', data.token);
                    if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);

                    showAlert('success', 'Authentication verified. Redirecting to Command Center...');
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 700);
                }
            };
            loginUser(userData, callback);
        });
    }

    function showAlert(type, message) {
        if (!alertPlaceholder) return;
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} border-0 animate-fade mb-3`;
        alert.setAttribute('role', 'alert');
        alert.textContent = message;
        alertPlaceholder.replaceChildren(alert);
    }

    function loginUser(data, callback) {
        const innerCallback = (status, ok, responseData) => {
            if (!ok) {
                callback({ message: responseData.message }, null);
            } else {
                callback(null, responseData);
            }
        };
        fetchMethod('/api/users/login', innerCallback, 'POST', data);
    }
});
