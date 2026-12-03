// Planet Hopper: "Play as guest" buttons
// Creates a throwaway account on the server and jumps straight to the planet map.
document.querySelectorAll('[data-guest]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const originalHTML = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = 'Preparing ship...';
        try {
            const res = await fetch('/api/users/guest', { method: 'POST' });
            if (!res.ok) throw new Error();
            const data = await res.json();
            localStorage.setItem('token', data.token);
            if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
            window.location.href = 'planets.html';
        } catch (err) {
            btn.disabled = false;
            btn.innerHTML = originalHTML;
            const alertBox = document.getElementById('alertPlaceholder');
            if (alertBox) {
                const div = document.createElement('div');
                div.className = 'alert alert-danger border-0 animate-fade mb-3';
                div.textContent = 'Could not start a guest session. Please try again.';
                alertBox.replaceChildren(div);
            } else {
                alert('Could not start a guest session. Please try again.');
            }
        }
    });
});
