// Planet Hopper: ambient starfield, scroll reveals, and UI micro-interactions
// Zero external dependencies; respects prefers-reduced-motion.

(function () {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Navbar elevation on scroll
    function initNavbarScroll() {
        const nav = document.querySelector('.navbar');
        if (!nav) return;
        const onScroll = () => {
            nav.classList.toggle('is-scrolled', window.scrollY > 14);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    // 2. Subtle specular spotlight on .glass-card elements
    function initCardSpotlight() {
        if (reducedMotion) return;
        document.addEventListener('pointermove', (e) => {
            const card = e.target.closest('.glass-card');
            if (!card) return;
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }, { passive: true });
    }

    // 3. IntersectionObserver scroll reveal
    function initScrollReveals() {
        const items = document.querySelectorAll('.ph-reveal');
        if (!items.length) return;
        if (reducedMotion || !('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const delay = Math.min(Number(entry.target.dataset.delay) || 0, 120);
                    if (delay) entry.target.style.transitionDelay = `${delay}ms`;
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.04, rootMargin: '0px 0px 80px 0px' });

        items.forEach((el) => observer.observe(el));
    }

    // 4. Deep-space parallax starfield (skipped on game.html)
    function initStarfield() {
        if (document.body.classList.contains('game-body')) return;
        if (document.getElementById('phStarfield')) return;

        const canvas = document.createElement('canvas');
        canvas.id = 'phStarfield';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(canvas);

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let stars = [];
        let targetX = 0;
        let targetY = 0;
        let smoothX = 0;
        let smoothY = 0;

        function buildStars() {
            const area = width * height;
            const count = Math.max(45, Math.min(130, Math.floor(area / 14000)));
            stars = [];
            for (let i = 0; i < count; i++) {
                const depth = 0.25 + Math.random() * 0.75;
                const tintRoll = Math.random();
                let color = '243, 246, 251';
                if (tintRoll > 0.88) color = '251, 191, 36'; // subtle warm star
                else if (tintRoll > 0.72) color = '125, 211, 252'; // subtle blue-white star
                stars.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    r: 0.55 + depth * 1.15,
                    depth,
                    alpha: 0.18 + Math.random() * 0.55,
                    speed: 0.0006 + Math.random() * 0.0016,
                    phase: Math.random() * Math.PI * 2,
                    color
                });
            }
        }

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            buildStars();
            if (reducedMotion) draw(0);
        }

        function draw(now) {
            ctx.clearRect(0, 0, width, height);
            smoothX += (targetX - smoothX) * 0.04;
            smoothY += (targetY - smoothY) * 0.04;

            const scrollOffset = window.scrollY * 0.08;
            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                const twinkle = reducedMotion ? 1 : (0.68 + 0.32 * Math.sin(now * s.speed + s.phase));
                const px = (s.x + smoothX * s.depth * 18 + width) % width;
                const py = ((s.y - scrollOffset * s.depth + smoothY * s.depth * 14) % height + height) % height;

                ctx.fillStyle = `rgba(${s.color}, ${(s.alpha * twinkle).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(px, py, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            if (!reducedMotion) {
                requestAnimationFrame(draw);
            }
        }

        window.addEventListener('resize', resize, { passive: true });
        if (!reducedMotion) {
            window.addEventListener('pointermove', (e) => {
                targetX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
                targetY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
            }, { passive: true });
        }

        resize();
        if (!reducedMotion) {
            requestAnimationFrame(draw);
        }
    }

    // 5. Password visibility toggles
    function initPasswordToggles() {
        document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-toggle-password');
                const input = document.getElementById(targetId);
                if (!input) return;
                const isHidden = input.type === 'password';
                input.type = isHidden ? 'text' : 'password';
                btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
                btn.innerHTML = isHidden
                    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
                    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
            });
        });
    }

    // 6. Helper exposed globally for animated numeric count-up (credits, stats)
    window.phAnimateNumber = function (el, targetValue, duration = 650) {
        if (!el) return;
        const end = Number(targetValue);
        if (Number.isNaN(end)) {
            el.textContent = targetValue;
            return;
        }
        const start = Number(el.textContent.replace(/[^\d.-]/g, '')) || 0;
        if (reducedMotion || start === end) {
            el.textContent = end.toLocaleString();
            return;
        }
        const startTime = performance.now();
        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(start + (end - start) * eased);
            el.textContent = current.toLocaleString();
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    };

    document.addEventListener('DOMContentLoaded', () => {
        initNavbarScroll();
        initCardSpotlight();
        initScrollReveals();
        initStarfield();
        initPasswordToggles();
    });
})();
