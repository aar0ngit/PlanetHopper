// Deterministic obstacle variant assignment & hitbox definitions
// Keeps full compatibility with backend ENUM('low', 'high') while adding rich visual & gameplay variety.

const LOW_VARIANTS = ['spike', 'saw', 'barrier', 'double_spike'];
const HIGH_VARIANTS = ['drone', 'missile', 'beam'];

export function assignObstacleVariants(obstacles, planetOrder = 1) {
    if (!Array.isArray(obstacles)) return [];

    // Sort by position_x so spacing checks are accurate
    const sorted = [...obstacles].sort((a, b) => a.position_x - b.position_x);

    return sorted.map((obs, idx) => {
        const nextObs = sorted[idx + 1];
        const gapToNext = nextObs ? (nextObs.position_x - obs.position_x) : 400;

        // Deterministic hash from obstacle_id / position_x / index
        const seed = Math.abs(
            ((obs.obstacle_id || idx + 1) * 2654435761 + Math.floor(obs.position_x) * 37 + planetOrder * 97) | 0
        );

        let variant;
        if (obs.obstacle_type === 'high') {
            // Allow wider laser beams when there's comfortable clearance to the next obstacle
            const pool = gapToNext >= 210 ? HIGH_VARIANTS : ['drone', 'missile'];
            variant = pool[seed % pool.length];
        } else {
            // Terra (planet 1) introduces spike, saw, and double_spike; higher planets also mix tall energy pylons
            let pool = gapToNext >= 210 ? LOW_VARIANTS : ['spike', 'saw', 'barrier'];
            if (planetOrder === 1) {
                pool = gapToNext >= 210 ? ['spike', 'saw', 'double_spike'] : ['spike', 'saw'];
            }
            variant = pool[seed % pool.length];
        }

        return {
            ...obs,
            variant,
            hit: false
        };
    });
}

// Single source of truth for obstacle hitboxes (matched by both physics.js and renderer.js)
// Standing player hitbox: y = groundY - 54 .. groundY - 6
// Ducking player hitbox:  y = groundY - 24 .. groundY - 6
export function getObstacleRect(obs, obsScreenX, groundY) {
    const variant = obs.variant || (obs.obstacle_type === 'high' ? 'drone' : 'spike');

    switch (variant) {
        // --- LOW (MUST JUMP; ducking always collides) ---
        case 'double_spike':
            return { x: obsScreenX, y: groundY - 40, w: 48, h: 40 };
        case 'barrier':
            return { x: obsScreenX + 2, y: groundY - 62, w: 24, h: 62 };
        case 'saw':
            return { x: obsScreenX, y: groundY - 36, w: 36, h: 36 };
        case 'spike':
            return { x: obsScreenX, y: groundY - 40, w: 26, h: 40 };

        // --- HIGH (MUST DUCK; standing hits, ducking clears cleanly) ---
        case 'beam':
            return { x: obsScreenX, y: groundY - 68, w: 66, h: 24 };
        case 'missile':
            return { x: obsScreenX, y: groundY - 66, w: 46, h: 22 };
        case 'drone':
        default:
            return { x: obsScreenX, y: groundY - 70, w: 34, h: 28 };
    }
}
