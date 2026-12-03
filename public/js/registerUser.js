import { fetchMethod } from './query/api.js';

// handle registration
document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const alertPlaceholder = document.getElementById('alertPlaceholder');
    const submitBtn = document.getElementById('registerSubmitBtn');

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;

            if (password !== confirmPassword) {
                showAlert('danger', 'Passwords do not match.');
                return;
            }

            const userData = {
                username: document.getElementById('username').value.trim(),
                email: document.getElementById('email').value.trim(),
                password: password
            };

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Enlisting...';
            }

            const callback = (error) => {
                if (error) {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Enlist Now';
                    }
                    showAlert('danger', error.message || 'Registration failed');
                } else {
                    showAlert('success', 'Enlistment complete! Redirecting to sign in...');
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 1200);
                }
            };
            registerUser(userData, callback);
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

    function registerUser(data, callback) {
        const innerCallback = (status, ok, responseData) => {
            if (!ok) {
                callback({ message: responseData.message }, null);
            } else {
                callback(null, responseData);
            }
        };
        fetchMethod('/api/users/register', innerCallback, 'POST', data);
    }
});
