// central game state
export const state = {
    token: null,
    sessionId: null,
    planet: null,
    obstacles: [],
    loadout: [],

    isRunning: false,
    isGameOver: false,
    startTime: 0,
    timeElapsed: 0,
    distanceTraveled: 0,
    lastFrameTime: 0,

    // physics settings
    totalFrames: 0,
    speed: 300,
    gravity: 1500,
    groundY: 850,

    // player and enemy properties
    player: {
        x: 400,
        y: 850,
        velocityY: 0,
        width: 40,
        height: 60,
        state: 'running',
        color: '#0d6efd',
        baseColor: '#0d6efd',
        squashX: 1,
        squashY: 1
    },

    enemy: {
        distance: 100,
        color: '#f43f5e'
    },

    // game effects and stats
    shieldActive: false,
    nitroActive: false,
    nitroPaused: false,
    invincible: false,
    hitsTaken: 0,
    isSlamming: false,
    isMuted: false,

    // visual juice
    particles: [],
    shockwaves: [],
    weather: [],
    shakeTime: 0,
    shakeIntensity: 0,
    flashAlpha: 0,
    flashColor: '#f43f5e',

    background: null,
    backgroundMusic: null,

    // dom elements
    elements: {
        canvas: null,
        ctx: null,
        timeDisplay: null,
        durationDisplay: null,
        dangerWarning: null,
        startMessage: null,
        planetName: null,
        progressFill: null,
        progressPct: null,
        hullPips: null,
        hudOverlay: null,
        statusBadges: null,
        muteBtn: null
    }
};
