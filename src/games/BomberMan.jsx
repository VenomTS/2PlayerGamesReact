import React, { useState, useEffect, useRef, useCallback } from 'react';
import { navigate } from '../components/navigate';

// Placeholder navigate function for standalone testing
//const navigate = (route) => console.log('Navigate to:', route);

// ============== CONSTANTS ==============
const GRID_SIZE = 11;
const CELL_SIZE = 64;
const GRID_PIXELS = GRID_SIZE * CELL_SIZE;
const PLAYER_SIZE = Math.floor(CELL_SIZE * 0.85);

const STORAGE_KEY = 'bomberman_data';

const COLORS = {
    floor: '#D2B48C',
    indestructibleWall: '#2A2A2A',
    destructibleBlock: '#A9A9A9',
    cellBorder: 'rgba(0,0,0,0.05)',
};

const TRIANGLE_SHAPES = ['Equilateral', 'Isosceles', 'Right Isosceles', 'Obtuse'];

const COLOR_PRESETS = {
    warm: ['#FF6B6B', '#FF8E53', '#FFD93D', '#FF4757'],
    cool: ['#4ECDC4', '#45B7D1', '#96CEB4', '#6C5CE7'],
};

const SPAWN_POINTS = [
    { col: 1, row: 5, label: 'A6' },
    { col: 5, row: 1, label: 'F1' },
    { col: 5, row: 9, label: 'F11' },
    { col: 9, row: 5, label: 'K6' },
];

const P1_CONTROLS = { up: 'w', down: 's', left: 'a', right: 'd', bomb: '2', throw: '1' };
const P2_CONTROLS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', bomb: '.', throw: ',' };

// Audio hooks (commented out as per spec)
// const SFX_BOMB_PLACED = null;
// const SFX_BOMB_EXPLODES = null;
// const SFX_BLOCK_DESTROYED = null;
// const SFX_POWERUP_SPAWNED = null;
// const SFX_POWERUP_COLLECTED = null;
// const SFX_PLAYER_DAMAGED = null;
// const SFX_PLAYER_DEATH = null;
// const SFX_PLAYER_RESPAWN = null;
// const SFX_ROUND_START = null;
// const SFX_ROUND_END = null;
// const SFX_GAME_OVER = null;
// const SFX_MENU_SELECT = null;
// const SFX_PAUSE = null;
// const SFX_UNPAUSE = null;
// const BGM_MAIN = null;

// ============== UTILITY FUNCTIONS ==============
const getDefaultSettings = () => ({
    gameplay: {
        rounds: 1,
        timeMinutes: 3,
        timeSeconds: 0,
        infiniteTime: false,
        bombTimer: 2,
        powerUpDropRate: 40,
        powerUpDuration: 15,
        powerUpLifetime: 15,
    },
    players: {
        p1: { name: 'P1', shape: 'Equilateral', color: COLOR_PRESETS.warm[0] },
        p2: { name: 'P2', shape: 'Equilateral', color: COLOR_PRESETS.cool[0] },
    },
    audio: { masterVolume: 100 },
});

const loadSettings = () => {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            const parsed = JSON.parse(data);
            const defaults = getDefaultSettings();
            if (parsed.settings) {
                return {
                    gameplay: { ...defaults.gameplay, ...parsed.settings.gameplay },
                    players: {
                        p1: { ...defaults.players.p1, ...parsed.settings.players?.p1 },
                        p2: { ...defaults.players.p2, ...parsed.settings.players?.p2 },
                    },
                    audio: { ...defaults.audio, ...parsed.settings.audio },
                };
            }
        }
    } catch (e) {}
    return getDefaultSettings();
};

const saveSettings = (settings) => {
    try {
        const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, settings }));
    } catch (e) {}
};

const loadScores = () => {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            const parsed = JSON.parse(data);
            return parsed.scores || { p1: { kills: 0, deaths: 0, longestSurvival: 0 }, p2: { kills: 0, deaths: 0, longestSurvival: 0 } };
        }
    } catch (e) {}
    return { p1: { kills: 0, deaths: 0, longestSurvival: 0 }, p2: { kills: 0, deaths: 0, longestSurvival: 0 } };
};

const saveScores = (scores) => {
    try {
        const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, scores }));
    } catch (e) {}
};

const generateGrid = () => {
    const grid = [];
    for (let row = 0; row < GRID_SIZE; row++) {
        const rowArr = [];
        for (let col = 0; col < GRID_SIZE; col++) {
            if (row === 0 || row === GRID_SIZE - 1 || col === 0 || col === GRID_SIZE - 1) {
                rowArr.push('wall');
            } else if (row % 2 === 0 && col % 2 === 0) {
                rowArr.push('wall');
            } else {
                rowArr.push('floor');
            }
        }
        grid.push(rowArr);
    }
    return grid;
};

const addDestructibleBlocks = (grid, spawnPoints) => {
    const newGrid = grid.map(row => [...row]);
    const freeCells = [];

    for (let row = 1; row < GRID_SIZE - 1; row++) {
        for (let col = 1; col < GRID_SIZE - 1; col++) {
            if (newGrid[row][col] === 'floor') {
                const isSpawn = spawnPoints.some(sp => sp.col === col && sp.row === row);
                if (!isSpawn) {
                    freeCells.push({ row, col });
                }
            }
        }
    }

    const blockCount = Math.floor(freeCells.length * (0.25 + Math.random() * 0.05));
    const shuffled = freeCells.sort(() => Math.random() - 0.5);

    for (let i = 0; i < blockCount; i++) {
        const cell = shuffled[i];
        newGrid[cell.row][cell.col] = 'destructible';
    }

    return newGrid;
};

const getNextCell = (col, row, direction) => {
    switch (direction) {
        case 'up': return { col, row: row - 1 };
        case 'down': return { col, row: row + 1 };
        case 'left': return { col: col - 1, row };
        case 'right': return { col: col + 1, row };
        default: return { col, row };
    }
};

const getDirectionAngle = (direction) => {
    switch (direction) {
        case 'up': return -90;
        case 'down': return 90;
        case 'left': return 180;
        case 'right': return 0;
        default: return 0;
    }
};

const distance = (p1, p2) => Math.abs(p1.col - p2.col) + Math.abs(p1.row - p2.row);

// ============== TRIANGLE COMPONENT ==============
const PlayerTriangle = ({ shape, color, size, opacity = 1 }) => {
    const getPath = () => {
        const s = size;
        switch (shape) {
            case 'Isosceles':
                return `M ${s} ${s/2} L 0 0 L 0 ${s} Z`;
            case 'Right Isosceles':
                return `M ${s} ${s/2} L 0 0 L ${s*0.3} ${s/2} L 0 ${s} Z`;
            case 'Obtuse':
                return `M ${s} ${s/2} L ${s*0.2} 0 L 0 ${s/2} L ${s*0.2} ${s} Z`;
            default: // Equilateral
                return `M ${s} ${s/2} L 0 ${s*0.13} L 0 ${s*0.87} Z`;
        }
    };

    return (
        <svg width={size} height={size} style={{ opacity }}>
            <path d={getPath()} fill={color} stroke="rgba(0,0,0,0.3)" strokeWidth="2" />
        </svg>
    );
};

// ============== POWER-UP ICON COMPONENT ==============
const PowerUpIcon = ({ type, size = 40 }) => {
    const hexPoints = (cx, cy, r) => {
        const points = [];
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 2;
            points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
        }
        return points.join(' ');
    };

    return (
        <svg width={size} height={size} viewBox="0 0 40 40">
            <polygon points={hexPoints(20, 20, 18)} fill="white" stroke="#ccc" strokeWidth="1" />
            {type === 'extraBombs' ? (
                <g transform="translate(12, 10) rotate(30, 8, 10)">
                    <rect x="6" y="4" width="6" height="14" rx="2" fill="#CC0000" />
                    <rect x="7" y="2" width="4" height="4" rx="1" fill="#8B0000" />
                    <line x1="9" y1="0" x2="9" y2="3" stroke="#FFD700" strokeWidth="1.5" />
                    <circle cx="9" cy="0" r="2" fill="#FFA500" />
                </g>
            ) : (
                <g>
                    <circle cx="20" cy="20" r="3" fill="#CC0000" />
                    <circle cx="20" cy="20" r="7" fill="none" stroke="#CC0000" strokeWidth="1.5" />
                    <circle cx="20" cy="20" r="11" fill="none" stroke="#CC0000" strokeWidth="1.5" />
                    <circle cx="20" cy="20" r="15" fill="none" stroke="#CC0000" strokeWidth="1" opacity="0.5" />
                </g>
            )}
        </svg>
    );
};

// ============== BOMB COMPONENT ==============
const BombSprite = ({ playerColor, size = 50, fusing = true }) => {
    const [sparkVisible, setSparkVisible] = useState(true);

    useEffect(() => {
        if (!fusing) return;
        const interval = setInterval(() => setSparkVisible(v => !v), 100);
        return () => clearInterval(interval);
    }, [fusing]);

    return (
        <svg width={size} height={size} viewBox="0 0 50 50">
            <g transform="rotate(-30, 25, 25)">
                <rect x="18" y="10" width="14" height="32" rx="3" fill="#CC0000" />
                <rect x="18" y="10" width="14" height="32" rx="3" fill={playerColor} opacity="0.3" />
                <rect x="20" y="6" width="10" height="8" rx="2" fill="#8B0000" />
                <line x1="25" y1="0" x2="25" y2="8" stroke="#654321" strokeWidth="2" />
                {fusing && sparkVisible && (
                    <>
                        <circle cx="25" cy="2" r="4" fill="#FFA500" />
                        <circle cx="25" cy="2" r="2" fill="#FFFF00" />
                    </>
                )}
            </g>
        </svg>
    );
};

// ============== EXPLOSION COMPONENT ==============
const ExplosionCell = ({ progress }) => {
    const opacity = Math.min(1, (1 - progress) * 2);

    const starPath = () => {
        const cx = 32, cy = 32;
        const outerR = 30, innerR = 12;
        const points = [];
        for (let i = 0; i < 8; i++) {
            const outerAngle = (Math.PI / 4) * i - Math.PI / 2;
            const innerAngle = outerAngle + Math.PI / 8;
            points.push(`${cx + outerR * Math.cos(outerAngle)},${cy + outerR * Math.sin(outerAngle)}`);
            points.push(`${cx + innerR * Math.cos(innerAngle)},${cy + innerR * Math.sin(innerAngle)}`);
        }
        return points.join(' ');
    };

    return (
        <svg width={CELL_SIZE} height={CELL_SIZE} style={{ opacity, position: 'absolute', top: 0, left: 0 }}>
            <defs>
                <radialGradient id="fireGrad">
                    <stop offset="0%" stopColor="#FFFF00" />
                    <stop offset="40%" stopColor="#FFA500" />
                    <stop offset="100%" stopColor="#FF4500" />
                </radialGradient>
            </defs>
            <polygon points={starPath()} fill="url(#fireGrad)" />
        </svg>
    );
};

// ============== HEART COMPONENT ==============
const Heart = ({ filled = true, animating = false }) => (
    <svg width="28" height="28" viewBox="0 0 24 24" style={{
        transition: 'transform 0.2s, opacity 0.2s',
        transform: animating ? 'scale(0.5)' : 'scale(1)',
        opacity: animating ? 0 : 1,
    }}>
        <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill={filled ? '#FF0000' : '#DDD'}
        />
    </svg>
);

// ============== MAIN GAME COMPONENT ==============
export default function BombermanGame() {
    // ============== STATE ==============
    const [gameState, setGameState] = useState('start');
    const [settings, setSettings] = useState(loadSettings);
    const [sessionScores, setSessionScores] = useState(loadScores);
    const [settingsTab, setSettingsTab] = useState('gameplay');

    // Game state
    const [grid, setGrid] = useState(() => generateGrid());
    const [players, setPlayers] = useState([
        { id: 1, col: 1, row: 5, direction: 'right', hp: 3, invincible: 0, spawning: false, dying: false, moving: false, moveProgress: 0 },
        { id: 2, col: 9, row: 5, direction: 'left', hp: 3, invincible: 0, spawning: false, dying: false, moving: false, moveProgress: 0 },
    ]);
    const [bombs, setBombs] = useState([]);
    const [explosions, setExplosions] = useState([]);
    const [powerUps, setPowerUps] = useState([]);
    const [activePowerUps, setActivePowerUps] = useState({ 1: [], 2: [] });

    // Round/Match state
    const [roundWins, setRoundWins] = useState({ 1: 0, 2: 0 });
    const [currentRound, setCurrentRound] = useState(1);
    // Round stats: survivalStart tracks when current life began, longestSurvival tracks best single life duration
    const [roundStats, setRoundStats] = useState({
        1: { kills: 0, deaths: 0, survivalStart: Date.now(), longestSurvival: 0 },
        2: { kills: 0, deaths: 0, survivalStart: Date.now(), longestSurvival: 0 }
    });
    const [matchStats, setMatchStats] = useState({
        1: { kills: 0, deaths: 0, longestSurvival: 0 },
        2: { kills: 0, deaths: 0, longestSurvival: 0 }
    });
    const [finalMatchStats, setFinalMatchStats] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [suddenDeath, setSuddenDeath] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [showFinalRound, setShowFinalRound] = useState(false);
    const [winner, setWinner] = useState(null);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const [roundEndPending, setRoundEndPending] = useState(null);

    // Refs for accessing current state in callbacks
    const gameLoopRef = useRef(null);
    const lastUpdateRef = useRef(Date.now());
    const keysRef = useRef({});
    const moveCooldownRef = useRef({ 1: 0, 2: 0 });
    const gridRef = useRef(grid);
    const bombsRef = useRef(bombs);
    const playersRef = useRef(players);
    const activePowerUpsRef = useRef(activePowerUps);
    const suddenDeathRef = useRef(suddenDeath);
    const roundStatsRef = useRef(roundStats);
    const powerUpsRef = useRef(powerUps);
    const settingsRef = useRef(settings);

    // Keep refs in sync with state
    useEffect(() => { gridRef.current = grid; }, [grid]);
    useEffect(() => { bombsRef.current = bombs; }, [bombs]);
    useEffect(() => { playersRef.current = players; }, [players]);
    useEffect(() => { activePowerUpsRef.current = activePowerUps; }, [activePowerUps]);
    useEffect(() => { suddenDeathRef.current = suddenDeath; }, [suddenDeath]);
    useEffect(() => { roundStatsRef.current = roundStats; }, [roundStats]);
    useEffect(() => { powerUpsRef.current = powerUps; }, [powerUps]);
    useEffect(() => { settingsRef.current = settings; }, [settings]);

    // ============== COMPUTED VALUES ==============
    const p1Settings = settings.players.p1;
    const p2Settings = settings.players.p2;
    const roundsToWin = Math.ceil(settings.gameplay.rounds / 2);
    // Total rounds configured in settings
    const totalRounds = settings.gameplay.rounds;

    // ============== POWER-UP COLLECTION ==============
    const collectPowerUp = useCallback((playerId, powerUp) => {
        setPowerUps(prev => prev.filter(p => p.col !== powerUp.col || p.row !== powerUp.row));

        setActivePowerUps(prev => {
            const playerPowerUps = prev[playerId].filter(p => p.type !== powerUp.type);
            return {
                ...prev,
                [playerId]: [...playerPowerUps, { type: powerUp.type, remaining: settingsRef.current.gameplay.powerUpDuration * 1000 }],
            };
        });
    }, []);

    const checkPowerUpCollection = useCallback((playerId, col, row) => {
        const powerUp = powerUpsRef.current.find(pu => pu.col === col && pu.row === row);
        if (powerUp) {
            collectPowerUp(playerId, powerUp);
        }
    }, [collectPowerUp]);

    // ============== INITIALIZATION ==============
    const initializeRound = useCallback(() => {
        const baseGrid = generateGrid();
        const gridWithBlocks = addDestructibleBlocks(baseGrid, SPAWN_POINTS);

        setGrid(gridWithBlocks);
        setPlayers([
            { id: 1, col: 1, row: 5, direction: 'right', hp: 3, invincible: 3000, spawning: true, dying: false, moving: false, moveProgress: 0, prevCol: 1, prevRow: 5 },
            { id: 2, col: 9, row: 5, direction: 'left', hp: 3, invincible: 3000, spawning: true, dying: false, moving: false, moveProgress: 0, prevCol: 9, prevRow: 5 },
        ]);
        setBombs([]);
        setExplosions([]);
        setPowerUps([]);
        setActivePowerUps({ 1: [], 2: [] });
        setSuddenDeath(false);
        setRoundEndPending(null);

        const now = Date.now();
        // Reset round stats with fresh survival tracking - longestSurvival starts at 0
        setRoundStats({
            1: { kills: 0, deaths: 0, survivalStart: now, longestSurvival: 0 },
            2: { kills: 0, deaths: 0, survivalStart: now, longestSurvival: 0 }
        });

        if (!settings.gameplay.infiniteTime) {
            setTimeRemaining(settings.gameplay.timeMinutes * 60 + settings.gameplay.timeSeconds);
        } else {
            setTimeRemaining(-1);
        }
    }, [settings.gameplay]);

    // ============== ROUND END HANDLING ==============
    const handleRoundEnd = useCallback((winnerId, currentRoundStats) => {
        const now = Date.now();

        // Calculate final survival time for current life and compare with best recorded
        const finalRoundStats = {
            1: {
                ...currentRoundStats[1],
                longestSurvival: Math.max(
                    currentRoundStats[1].longestSurvival,
                    (now - currentRoundStats[1].survivalStart) / 1000
                ),
            },
            2: {
                ...currentRoundStats[2],
                longestSurvival: Math.max(
                    currentRoundStats[2].longestSurvival,
                    (now - currentRoundStats[2].survivalStart) / 1000
                ),
            },
        };

        setRoundStats(finalRoundStats);

        // Update match stats - keep the max longestSurvival across all rounds
        const newMatchStats = {
            1: {
                kills: matchStats[1].kills + finalRoundStats[1].kills,
                deaths: matchStats[1].deaths + finalRoundStats[1].deaths,
                longestSurvival: Math.max(matchStats[1].longestSurvival, finalRoundStats[1].longestSurvival),
            },
            2: {
                kills: matchStats[2].kills + finalRoundStats[2].kills,
                deaths: matchStats[2].deaths + finalRoundStats[2].deaths,
                longestSurvival: Math.max(matchStats[2].longestSurvival, finalRoundStats[2].longestSurvival),
            },
        };
        setMatchStats(newMatchStats);

        // Update session scores
        const newSessionScores = {
            p1: {
                kills: sessionScores.p1.kills + finalRoundStats[1].kills,
                deaths: sessionScores.p1.deaths + finalRoundStats[1].deaths,
                longestSurvival: Math.max(sessionScores.p1.longestSurvival, finalRoundStats[1].longestSurvival),
            },
            p2: {
                kills: sessionScores.p2.kills + finalRoundStats[2].kills,
                deaths: sessionScores.p2.deaths + finalRoundStats[2].deaths,
                longestSurvival: Math.max(sessionScores.p2.longestSurvival, finalRoundStats[2].longestSurvival),
            },
        };
        setSessionScores(newSessionScores);
        saveScores(newSessionScores);

        // Update round wins
        const newRoundWins = { ...roundWins, [winnerId]: roundWins[winnerId] + 1 };
        setRoundWins(newRoundWins);

        // Check for match end
        if (newRoundWins[winnerId] >= roundsToWin) {
            setFinalMatchStats(newMatchStats);
            setWinner(winnerId);
            setGameState('matchEnd');
        } else {
            setGameState('roundEnd');
        }
    }, [matchStats, sessionScores, roundWins, roundsToWin]);

    // Process pending round end
    useEffect(() => {
        if (roundEndPending !== null) {
            const { winnerId, stats } = roundEndPending;
            handleRoundEnd(winnerId, stats);
            setRoundEndPending(null);
        }
    }, [roundEndPending, handleRoundEnd]);

    // ============== PLAYER DEATH HANDLING ==============
    const handlePlayerDeath = useCallback((playerId, killerId) => {
        const isSelfKill = playerId === killerId || killerId === 0;
        const now = Date.now();

        // Update round stats - record this life's survival duration and reset survival timer
        setRoundStats(prev => {
            const updated = { ...prev };

            // Calculate how long this life lasted
            const lifeDuration = (now - prev[playerId].survivalStart) / 1000;

            // Update longestSurvival if this life was longer than previous best
            const newLongestSurvival = Math.max(prev[playerId].longestSurvival, lifeDuration);

            // Record death and update survival stats, reset survivalStart for next life
            updated[playerId] = {
                ...updated[playerId],
                deaths: updated[playerId].deaths + 1,
                longestSurvival: newLongestSurvival,
                survivalStart: now, // Reset for next life
            };

            // Record kill for the attacker (if not self-kill and not neutral bomb)
            if (!isSelfKill && killerId !== 0) {
                updated[killerId] = {
                    ...updated[killerId],
                    kills: updated[killerId].kills + 1,
                };
            }

            return updated;
        });

        // Handle respawn or round end after death animation
        setTimeout(() => {
            setPlayers(prev => {
                const currentPlayers = [...prev];
                const dyingPlayer = currentPlayers.find(p => p.id === playerId);
                const opponent = currentPlayers.find(p => p.id !== playerId);

                if (!dyingPlayer) return prev;

                // Check if both players are dead (simultaneous death)
                const bothDying = currentPlayers.every(p => p.dying || p.hp <= 0);

                if (bothDying && !suddenDeathRef.current) {
                    // Draw - both respawn with 1 HP, reset survival timers
                    const respawnTime = Date.now();
                    setRoundStats(stats => ({
                        1: { ...stats[1], survivalStart: respawnTime },
                        2: { ...stats[2], survivalStart: respawnTime },
                    }));
                    return currentPlayers.map(p => ({
                        ...p,
                        hp: 1,
                        dying: false,
                        invincible: 3000,
                        spawning: true,
                        col: p.id === 1 ? 1 : 9,
                        row: 5,
                        direction: p.id === 1 ? 'right' : 'left',
                    }));
                }

                if (suddenDeathRef.current) {
                    // First death loses in sudden death - trigger round end
                    const winnerId = playerId === 1 ? 2 : 1;
                    setRoundEndPending({ winnerId, stats: roundStatsRef.current });
                    return prev;
                }

                // Check if opponent is also dead/dying
                if (opponent && (opponent.dying || opponent.hp <= 0)) {
                    // Both dead - treat as draw
                    const respawnTime = Date.now();
                    setRoundStats(stats => ({
                        1: { ...stats[1], survivalStart: respawnTime },
                        2: { ...stats[2], survivalStart: respawnTime },
                    }));
                    return currentPlayers.map(p => ({
                        ...p,
                        hp: 1,
                        dying: false,
                        invincible: 3000,
                        spawning: true,
                        col: p.id === 1 ? 1 : 9,
                        row: 5,
                        direction: p.id === 1 ? 'right' : 'left',
                    }));
                }

                // Normal death - opponent wins the round
                const winnerId = playerId === 1 ? 2 : 1;
                setRoundEndPending({ winnerId, stats: roundStatsRef.current });
                return prev;
            });
        }, 500);
    }, []);

    // ============== EXPLOSION LOGIC ==============
    const triggerExplosion = useCallback((bomb) => {
        const { col, row, owner } = bomb;
        const hasExtendedRadius = owner !== 0 && activePowerUpsRef.current[owner]?.some(p => p.type === 'extendedRadius');
        const radius = hasExtendedRadius ? GRID_SIZE : 6;
        const directions = [
            { dc: 0, dr: -1 },
            { dc: 0, dr: 1 },
            { dc: -1, dr: 0 },
            { dc: 1, dr: 0 },
        ];

        const newExplosions = [{ col, row, progress: 0, owner, delay: 0 }];
        const cellsToDestroy = [];
        const bombsToTrigger = [];

        const currentGrid = gridRef.current;
        const currentBombs = bombsRef.current;

        directions.forEach(({ dc, dr }) => {
            for (let i = 1; i <= radius; i++) {
                const nc = col + dc * i;
                const nr = row + dr * i;

                if (nc < 0 || nc >= GRID_SIZE || nr < 0 || nr >= GRID_SIZE) break;

                const cell = currentGrid[nr]?.[nc];
                if (cell === 'wall') break;

                newExplosions.push({ col: nc, row: nr, progress: 0, delay: i * 150, owner });

                if (cell === 'destructible') {
                    cellsToDestroy.push({ col: nc, row: nr });
                    break;
                }

                const hitBomb = currentBombs.find(b => b.col === nc && b.row === nr && !(b.col === col && b.row === row));
                if (hitBomb) {
                    bombsToTrigger.push({ ...hitBomb, chainOwner: owner });
                }
            }
        });

        // Add explosions with delays
        newExplosions.forEach((exp) => {
            setTimeout(() => {
                setExplosions(prev => [...prev, { ...exp, progress: 0 }]);

                // Check for player damage
                setPlayers(prev => prev.map(p => {
                    if (p.col === exp.col && p.row === exp.row && p.invincible <= 0 && !p.dying) {
                        const newHp = p.hp - 1;

                        if (newHp <= 0) {
                            handlePlayerDeath(p.id, exp.owner);
                            return { ...p, hp: 0, dying: true };
                        } else {
                            return { ...p, hp: newHp, invincible: 500 };
                        }
                    }
                    return p;
                }));

                // Destroy power-ups in blast
                setPowerUps(prev => prev.filter(pu => pu.col !== exp.col || pu.row !== exp.row));
            }, exp.delay || 0);
        });

        // Destroy blocks and spawn power-ups
        cellsToDestroy.forEach(({ col: c, row: r }) => {
            const delay = Math.abs(c - col) + Math.abs(r - row);
            setTimeout(() => {
                setGrid(g => {
                    const newGrid = g.map(row => [...row]);
                    if (newGrid[r][c] === 'destructible') {
                        newGrid[r][c] = 'floor';
                    }
                    return newGrid;
                });

                // Power-up spawn chance
                if (Math.random() * 100 < settingsRef.current.gameplay.powerUpDropRate) {
                    const type = Math.random() < 0.5 ? 'extraBombs' : 'extendedRadius';

                    if (suddenDeathRef.current && Math.random() < 0.5) {
                        // Sudden death: 50% chance to spawn neutral bomb instead
                        setBombs(prev => [...prev, {
                            col: c,
                            row: r,
                            owner: 0,
                            timer: 1000,
                            neutral: true,
                        }]);
                    } else {
                        // Normal power-up spawn
                        setPowerUps(prev => {
                            if (prev.some(p => p.col === c && p.row === r)) return prev;
                            const playerOnCell = playersRef.current.some(p => p.col === c && p.row === r);
                            if (playerOnCell) return prev;
                            return [...prev, { col: c, row: r, type, spawnTime: Date.now() }];
                        });
                    }
                }
            }, delay * 150);
        });

        // Chain reactions
        if (bombsToTrigger.length > 0) {
            setBombs(prev => prev.filter(b => !bombsToTrigger.some(tb => tb.col === b.col && tb.row === b.row)));
            bombsToTrigger.forEach(b => {
                setTimeout(() => triggerExplosion({ ...b, owner: b.chainOwner || b.owner }), 50);
            });
        }
    }, [handlePlayerDeath]);

    // ============== GAME LOOP ==============
    useEffect(() => {
        if (gameState !== 'playing' || countdown > 0) return;

        const gameLoop = () => {
            const now = Date.now();
            const delta = now - lastUpdateRef.current;
            lastUpdateRef.current = now;

            // Update invincibility timers
            setPlayers(prev => prev.map(p => ({
                ...p,
                invincible: Math.max(0, p.invincible - delta),
                spawning: p.spawning && p.invincible > 2500,
            })));

            // Update move cooldowns
            moveCooldownRef.current[1] = Math.max(0, moveCooldownRef.current[1] - delta);
            moveCooldownRef.current[2] = Math.max(0, moveCooldownRef.current[2] - delta);

            // Update bomb timers
            setBombs(prev => {
                const updated = prev.map(b => ({ ...b, timer: b.timer - delta }));
                const exploding = updated.filter(b => b.timer <= 0);
                const remaining = updated.filter(b => b.timer > 0);

                if (exploding.length > 0) {
                    exploding.forEach(bomb => triggerExplosion(bomb));
                }

                return remaining;
            });

            // Update explosions
            setExplosions(prev => {
                const updated = prev.map(e => ({ ...e, progress: e.progress + delta / 225 }));
                return updated.filter(e => e.progress < 1);
            });

            // Update active power-up timers
            setActivePowerUps(prev => {
                const updated = { ...prev };
                [1, 2].forEach(pid => {
                    updated[pid] = prev[pid]
                        .map(p => ({ ...p, remaining: p.remaining - delta }))
                        .filter(p => p.remaining > 0);
                });
                return updated;
            });

            // Update power-up lifetime on ground
            const powerUpLifetimeMs = (settingsRef.current.gameplay.powerUpLifetime || 15) * 1000;
            setPowerUps(prev => prev.filter(pu => {
                if (!pu.spawnTime) return true;
                return (now - pu.spawnTime) < powerUpLifetimeMs;
            }));

            // Update time remaining
            if (timeRemaining > 0) {
                setTimeRemaining(prev => {
                    const newTime = prev - delta / 1000;
                    if (newTime <= 0 && !suddenDeathRef.current) {
                        setSuddenDeath(true);
                        return 0;
                    }
                    return Math.max(0, newTime);
                });
            }

            gameLoopRef.current = requestAnimationFrame(gameLoop);
        };

        lastUpdateRef.current = Date.now();
        gameLoopRef.current = requestAnimationFrame(gameLoop);

        return () => {
            if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
        };
    }, [gameState, countdown, triggerExplosion, timeRemaining]);

    // ============== INPUT HANDLING ==============
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (gameState === 'playing') {
                    setGameState('paused');
                } else if (gameState === 'paused') {
                    setGameState('playing');
                    lastUpdateRef.current = Date.now();
                }
                return;
            }

            if (gameState !== 'playing' || countdown > 0) return;

            keysRef.current[e.key] = true;

            // Handle bomb placement and throwing
            const currentPlayers = playersRef.current;
            [1, 2].forEach(playerId => {
                const controls = playerId === 1 ? P1_CONTROLS : P2_CONTROLS;
                const player = currentPlayers.find(p => p.id === playerId);
                if (!player || player.dying) return;

                if (e.key === controls.bomb) {
                    placeBomb(playerId);
                } else if (e.key === controls.throw) {
                    throwBomb(playerId);
                }
            });
        };

        const handleKeyUp = (e) => {
            keysRef.current[e.key] = false;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [gameState, countdown]);

    // ============== MOVEMENT HANDLING ==============
    useEffect(() => {
        if (gameState !== 'playing' || countdown > 0) return;

        const moveInterval = setInterval(() => {
            const currentPlayers = playersRef.current;

            [1, 2].forEach(playerId => {
                const controls = playerId === 1 ? P1_CONTROLS : P2_CONTROLS;
                const player = currentPlayers.find(p => p.id === playerId);
                if (!player || player.dying || player.moving) return;
                if (moveCooldownRef.current[playerId] > 0) return;

                let direction = null;
                if (keysRef.current[controls.up] || keysRef.current[controls.up.toUpperCase?.()]) direction = 'up';
                else if (keysRef.current[controls.down] || keysRef.current[controls.down.toUpperCase?.()]) direction = 'down';
                else if (keysRef.current[controls.left] || keysRef.current[controls.left.toUpperCase?.()]) direction = 'left';
                else if (keysRef.current[controls.right] || keysRef.current[controls.right.toUpperCase?.()]) direction = 'right';

                if (direction) {
                    handleMovement(playerId, direction);
                }
            });
        }, 16);

        return () => clearInterval(moveInterval);
    }, [gameState, countdown]);

    const handleMovement = useCallback((playerId, direction) => {
        setPlayers(prev => {
            const player = prev.find(p => p.id === playerId);
            if (!player || player.dying || player.moving) return prev;

            // If not facing direction, just turn
            if (player.direction !== direction) {
                return prev.map(p => p.id === playerId ? { ...p, direction } : p);
            }

            // Try to move
            const next = getNextCell(player.col, player.row, direction);

            // Check boundaries
            if (next.col < 0 || next.col >= GRID_SIZE || next.row < 0 || next.row >= GRID_SIZE) return prev;

            // Check walls
            const cell = gridRef.current[next.row]?.[next.col];
            if (cell === 'wall' || cell === 'destructible') return prev;

            // Check bombs
            const bombOnNext = bombsRef.current.find(b => b.col === next.col && b.row === next.row);
            if (bombOnNext) return prev;

            // Check other player
            const otherPlayer = prev.find(p => p.id !== playerId);
            if (otherPlayer && otherPlayer.col === next.col && otherPlayer.row === next.row) return prev;

            // Perform move
            moveCooldownRef.current[playerId] = 200;

            return prev.map(p => {
                if (p.id === playerId) {
                    return {
                        ...p,
                        prevCol: p.col,
                        prevRow: p.row,
                        col: next.col,
                        row: next.row,
                        moving: true,
                        moveProgress: 0,
                    };
                }
                return p;
            });
        });

        // Animate movement
        const startTime = Date.now();
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(1, elapsed / 150);

            setPlayers(prev => prev.map(p => {
                if (p.id === playerId && p.moving) {
                    if (progress >= 1) {
                        checkPowerUpCollection(playerId, p.col, p.row);
                        return { ...p, moving: false, moveProgress: 0 };
                    }
                    return { ...p, moveProgress: progress };
                }
                return p;
            }));

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        requestAnimationFrame(animate);
    }, [checkPowerUpCollection]);

    // ============== BOMB HANDLING ==============
    const placeBomb = useCallback((playerId) => {
        const player = playersRef.current.find(p => p.id === playerId);
        if (!player) return;

        const hasExtraBombs = activePowerUpsRef.current[playerId]?.some(p => p.type === 'extraBombs');
        const maxBombs = hasExtraBombs ? 4 : 1;
        const playerBombs = bombsRef.current.filter(b => b.owner === playerId);

        if (playerBombs.length >= maxBombs) return;

        if (bombsRef.current.some(b => b.col === player.col && b.row === player.row)) return;

        setBombs(prev => [...prev, {
            col: player.col,
            row: player.row,
            owner: playerId,
            timer: settingsRef.current.gameplay.bombTimer * 1000,
            neutral: false,
        }]);
    }, []);

    const throwBomb = useCallback((playerId) => {
        const player = playersRef.current.find(p => p.id === playerId);
        if (!player) return;

        const hasExtraBombs = activePowerUpsRef.current[playerId]?.some(p => p.type === 'extraBombs');
        const maxBombs = hasExtraBombs ? 4 : 1;
        const playerBombs = bombsRef.current.filter(b => b.owner === playerId);

        if (playerBombs.length >= maxBombs) return;

        const first = getNextCell(player.col, player.row, player.direction);
        const target = getNextCell(first.col, first.row, player.direction);

        if (target.col < 0 || target.col >= GRID_SIZE || target.row < 0 || target.row >= GRID_SIZE) return;

        const cell = gridRef.current[target.row]?.[target.col];
        if (cell === 'wall' || cell === 'destructible') return;
        if (bombsRef.current.some(b => b.col === target.col && b.row === target.row)) return;

        const otherPlayer = playersRef.current.find(p => p.id !== playerId);
        if (otherPlayer && otherPlayer.col === target.col && otherPlayer.row === target.row) return;

        setBombs(prev => [...prev, {
            col: target.col,
            row: target.row,
            owner: playerId,
            timer: settingsRef.current.gameplay.bombTimer * 1000,
            neutral: false,
            throwing: true,
            throwStart: { col: player.col, row: player.row },
            throwProgress: 0,
        }]);

        const startTime = Date.now();
        const animateThrow = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(1, elapsed / 250);

            setBombs(prev => prev.map(b => {
                if (b.throwing && b.col === target.col && b.row === target.row && b.owner === playerId) {
                    if (progress >= 1) {
                        return { ...b, throwing: false, throwProgress: 0 };
                    }
                    return { ...b, throwProgress: progress };
                }
                return b;
            }));

            if (progress < 1) {
                requestAnimationFrame(animateThrow);
            }
        };
        requestAnimationFrame(animateThrow);
    }, []);

    // Random power-up spawn every 5 seconds
    useEffect(() => {
        if (gameState !== 'playing' || countdown > 0) return;

        const spawnInterval = setInterval(() => {
            if (Math.random() < 0.125) {
                const currentGrid = gridRef.current;
                const currentBombs = bombsRef.current;
                const currentPlayers = playersRef.current;
                const currentPowerUps = powerUpsRef.current;

                const freeCells = [];
                for (let r = 1; r < GRID_SIZE - 1; r++) {
                    for (let c = 1; c < GRID_SIZE - 1; c++) {
                        if (currentGrid[r][c] === 'floor' &&
                            !currentBombs.some(b => b.col === c && b.row === r) &&
                            !currentPlayers.some(p => p.col === c && p.row === r) &&
                            !currentPowerUps.some(pu => pu.col === c && pu.row === r)) {
                            freeCells.push({ col: c, row: r });
                        }
                    }
                }

                if (freeCells.length > 0) {
                    const cell = freeCells[Math.floor(Math.random() * freeCells.length)];
                    const type = Math.random() < 0.5 ? 'extraBombs' : 'extendedRadius';

                    if (suddenDeathRef.current && Math.random() < 0.5) {
                        setBombs(prev => [...prev, {
                            col: cell.col,
                            row: cell.row,
                            owner: 0,
                            timer: 1000,
                            neutral: true,
                        }]);
                    } else {
                        setPowerUps(prev => {
                            if (prev.some(p => p.col === cell.col && p.row === cell.row)) return prev;
                            return [...prev, { col: cell.col, row: cell.row, type, spawnTime: Date.now() }];
                        });
                    }
                }
            }
        }, 5000);

        return () => clearInterval(spawnInterval);
    }, [gameState, countdown]);

    // ============== WINDOW FOCUS HANDLING ==============
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && gameState === 'playing') {
                setGameState('paused');
            }
        };

        const handleBlur = () => {
            if (gameState === 'playing') {
                setGameState('paused');
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
        };
    }, [gameState]);

    // ============== COUNTDOWN HANDLING ==============
    useEffect(() => {
        if (countdown <= 0) return;

        const timer = setTimeout(() => {
            setCountdown(prev => prev - 1);
            if (countdown === 1) {
                lastUpdateRef.current = Date.now();
            }
        }, 1000);

        return () => clearTimeout(timer);
    }, [countdown]);

    // ============== GAME START ==============
    const startGame = useCallback(() => {
        initializeRound();
        setRoundWins({ 1: 0, 2: 0 });
        setCurrentRound(1);
        setMatchStats({ 1: { kills: 0, deaths: 0, longestSurvival: 0 }, 2: { kills: 0, deaths: 0, longestSurvival: 0 } });
        setFinalMatchStats(null);
        setWinner(null);
        setCountdown(3);
        setGameState('playing');
    }, [initializeRound]);

    const startNextRound = useCallback(() => {
        initializeRound();
        setCurrentRound(prev => prev + 1);

        const p1NeedsOne = roundWins[1] === roundsToWin - 1;
        const p2NeedsOne = roundWins[2] === roundsToWin - 1;
        const nextRoundIsFinal = (p1NeedsOne || p2NeedsOne) && !(p1NeedsOne && p2NeedsOne);

        if (nextRoundIsFinal) {
            setShowFinalRound(true);
            setTimeout(() => {
                setShowFinalRound(false);
                setCountdown(3);
                setGameState('playing');
            }, 1500);
        } else {
            setCountdown(3);
            setGameState('playing');
        }
    }, [initializeRound, roundWins, roundsToWin]);

    // ============== SETTINGS SAVE ==============
    useEffect(() => {
        saveSettings(settings);
    }, [settings]);

    // ============== RENDER HELPERS ==============
    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const getKD = (kills, deaths) => {
        if (deaths === 0) return kills > 0 ? kills.toString() : '0';
        return (kills / deaths).toFixed(1);
    };

    // ============== RENDER ==============

    // Back Button
    const BackButton = () => (
        <button
            onClick={() => {
                if (gameState === 'playing' || gameState === 'paused') {
                    setShowLeaveConfirm(true);
                    if (gameState === 'playing') setGameState('paused');
                } else {
                    navigate('local');
                }
            }}
            style={{
                position: 'absolute',
                top: 20,
                left: 20,
                padding: '10px 20px',
                fontSize: 16,
                cursor: 'pointer',
                background: '#444',
                color: 'white',
                border: 'none',
                borderRadius: 5,
                zIndex: 100,
            }}
        >
            ← Back
        </button>
    );

    // Leave Confirmation Dialog
    const LeaveConfirmDialog = () => (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
        }}>
            <div style={{
                background: 'white',
                padding: 30,
                borderRadius: 10,
                textAlign: 'center',
            }}>
                <h3 style={{ margin: '0 0 20px' }}>Leave game?</h3>
                <p style={{ margin: '0 0 20px' }}>Progress will be lost.</p>
                <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
                    <button
                        onClick={() => {
                            setShowLeaveConfirm(false);
                            setGameState('playing');
                            lastUpdateRef.current = Date.now();
                        }}
                        style={{ padding: '10px 30px', fontSize: 16, cursor: 'pointer' }}
                    >
                        Stay
                    </button>
                    <button
                        onClick={() => navigate('local')}
                        style={{ padding: '10px 30px', fontSize: 16, cursor: 'pointer', background: '#ff4757', color: 'white', border: 'none' }}
                    >
                        Leave
                    </button>
                </div>
            </div>
        </div>
    );

    // Start Screen
    if (gameState === 'start') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#1a1a2e' }}>
                <BackButton />
                <h1 style={{ fontSize: 64, color: '#FF6B6B', marginBottom: 40 }}>BOMBERMAN</h1>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <button
                        onClick={startGame}
                        style={{ padding: '15px 60px', fontSize: 24, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 10 }}
                    >
                        Start Game
                    </button>
                    <button
                        onClick={() => setGameState('settings')}
                        style={{ padding: '15px 60px', fontSize: 24, cursor: 'pointer', background: '#45B7D1', border: 'none', borderRadius: 10 }}
                    >
                        Settings
                    </button>
                    <button
                        onClick={() => setGameState('howToPlay')}
                        style={{ padding: '15px 60px', fontSize: 24, cursor: 'pointer', background: '#96CEB4', border: 'none', borderRadius: 10 }}
                    >
                        How to Play
                    </button>
                </div>
            </div>
        );
    }

    // Settings Screen
    if (gameState === 'settings') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 40, minHeight: '100vh', background: '#1a1a2e' }}>
                <BackButton />
                <h2 style={{ color: 'white', marginBottom: 30 }}>Settings</h2>

                <div style={{ display: 'flex', gap: 20, marginBottom: 30 }}>
                    {['gameplay', 'players', 'audio'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setSettingsTab(tab)}
                            style={{
                                padding: '10px 30px',
                                fontSize: 16,
                                cursor: 'pointer',
                                background: settingsTab === tab ? '#4ECDC4' : '#333',
                                color: settingsTab === tab ? 'black' : 'white',
                                border: 'none',
                                borderRadius: 5,
                            }}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                <div style={{ background: '#2a2a4e', padding: 30, borderRadius: 10, minWidth: 400 }}>
                    {settingsTab === 'gameplay' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Rounds to Win:</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, rounds: Math.max(1, s.gameplay.rounds - 1) } }))}>-</button>
                                    <input
                                        type="number"
                                        value={settings.gameplay.rounds}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, rounds: Math.max(1, Math.min(99, parseInt(e.target.value) || 1)) } }))}
                                        style={{ width: 60, textAlign: 'center' }}
                                    />
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, rounds: Math.min(99, s.gameplay.rounds + 1) } }))}>+</button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Time Limit:</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <input
                                        type="number"
                                        value={settings.gameplay.timeMinutes}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, timeMinutes: Math.max(0, Math.min(59, parseInt(e.target.value) || 0)) } }))}
                                        disabled={settings.gameplay.infiniteTime}
                                        style={{ width: 50, textAlign: 'center', opacity: settings.gameplay.infiniteTime ? 0.5 : 1 }}
                                    />
                                    <span style={{ color: 'white' }}>:</span>
                                    <input
                                        type="number"
                                        value={settings.gameplay.timeSeconds}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, timeSeconds: Math.max(0, Math.min(59, parseInt(e.target.value) || 0)) } }))}
                                        disabled={settings.gameplay.infiniteTime}
                                        style={{ width: 50, textAlign: 'center', opacity: settings.gameplay.infiniteTime ? 0.5 : 1 }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Infinite Time:</label>
                                <input
                                    type="checkbox"
                                    checked={settings.gameplay.infiniteTime}
                                    onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, infiniteTime: e.target.checked } }))}
                                />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Bomb Timer (s):</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, bombTimer: Math.max(1, s.gameplay.bombTimer - 0.5) } }))}>-</button>
                                    <input
                                        type="number"
                                        value={settings.gameplay.bombTimer}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, bombTimer: Math.max(0.5, parseFloat(e.target.value) || 2) } }))}
                                        style={{ width: 60, textAlign: 'center' }}
                                        step="0.5"
                                    />
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, bombTimer: s.gameplay.bombTimer + 0.5 } }))}>+</button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Power-Up Drop Rate (%):</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDropRate: Math.max(0, s.gameplay.powerUpDropRate - 5) } }))}>-</button>
                                    <input
                                        type="number"
                                        value={settings.gameplay.powerUpDropRate}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDropRate: Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) } }))}
                                        style={{ width: 60, textAlign: 'center' }}
                                    />
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDropRate: Math.min(100, s.gameplay.powerUpDropRate + 5) } }))}>+</button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Power-Up Effect Duration (s):</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDuration: Math.max(1, s.gameplay.powerUpDuration - 1) } }))}>-</button>
                                    <input
                                        type="number"
                                        value={settings.gameplay.powerUpDuration}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDuration: Math.max(1, parseInt(e.target.value) || 15) } }))}
                                        style={{ width: 60, textAlign: 'center' }}
                                    />
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpDuration: s.gameplay.powerUpDuration + 1 } }))}>+</button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Power-Up Lifetime (s):</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpLifetime: Math.max(5, (s.gameplay.powerUpLifetime || 15) - 5) } }))}>-</button>
                                    <input
                                        type="number"
                                        value={settings.gameplay.powerUpLifetime || 15}
                                        onChange={e => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpLifetime: Math.max(5, parseInt(e.target.value) || 15) } }))}
                                        style={{ width: 60, textAlign: 'center' }}
                                    />
                                    <button onClick={() => setSettings(s => ({ ...s, gameplay: { ...s.gameplay, powerUpLifetime: (s.gameplay.powerUpLifetime || 15) + 5 } }))}>+</button>
                                </div>
                            </div>

                            <button
                                onClick={() => setSettings(s => ({ ...s, gameplay: getDefaultSettings().gameplay }))}
                                style={{ padding: '10px 20px', cursor: 'pointer', background: '#ff6b6b', border: 'none', borderRadius: 5, color: 'white' }}
                            >
                                Reset to Defaults
                            </button>
                        </div>
                    )}

                    {settingsTab === 'players' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
                            {[{ id: 1, key: 'p1', label: 'Player 1' }, { id: 2, key: 'p2', label: 'Player 2' }].map(({ id, key, label }) => (
                                <div key={id} style={{ borderBottom: id === 1 ? '1px solid #444' : 'none', paddingBottom: id === 1 ? 20 : 0 }}>
                                    <h4 style={{ color: 'white', marginBottom: 15 }}>{label}</h4>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                        <label style={{ color: 'white' }}>Name:</label>
                                        <input
                                            type="text"
                                            value={settings.players[key].name}
                                            onChange={e => setSettings(s => ({ ...s, players: { ...s.players, [key]: { ...s.players[key], name: e.target.value || (id === 1 ? 'P1' : 'P2') } } }))}
                                            style={{ width: 120, padding: 5 }}
                                            maxLength={10}
                                        />
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                        <label style={{ color: 'white' }}>Shape:</label>
                                        <select
                                            value={settings.players[key].shape}
                                            onChange={e => setSettings(s => ({ ...s, players: { ...s.players, [key]: { ...s.players[key], shape: e.target.value } } }))}
                                            style={{ width: 130, padding: 5 }}
                                        >
                                            {TRIANGLE_SHAPES.map(shape => (
                                                <option key={shape} value={shape}>{shape}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <label style={{ color: 'white' }}>Color:</label>
                                        <select
                                            value={settings.players[key].color}
                                            onChange={e => setSettings(s => ({ ...s, players: { ...s.players, [key]: { ...s.players[key], color: e.target.value } } }))}
                                            style={{ width: 130, padding: 5, background: settings.players[key].color }}
                                        >
                                            {(id === 1 ? COLOR_PRESETS.warm : COLOR_PRESETS.cool).map(color => (
                                                <option key={color} value={color} style={{ background: color }}>{color}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            ))}

                            <button
                                onClick={() => setSettings(s => ({ ...s, players: getDefaultSettings().players }))}
                                style={{ padding: '10px 20px', cursor: 'pointer', background: '#ff6b6b', border: 'none', borderRadius: 5, color: 'white' }}
                            >
                                Reset to Defaults
                            </button>
                        </div>
                    )}

                    {settingsTab === 'audio' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <label style={{ color: 'white' }}>Master Volume:</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={settings.audio.masterVolume}
                                        onChange={e => setSettings(s => ({ ...s, audio: { ...s.audio, masterVolume: parseInt(e.target.value) } }))}
                                        style={{ width: 150 }}
                                    />
                                    <input
                                        type="number"
                                        value={settings.audio.masterVolume}
                                        onChange={e => setSettings(s => ({ ...s, audio: { ...s.audio, masterVolume: Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) } }))}
                                        style={{ width: 50, textAlign: 'center' }}
                                    />
                                    <span style={{ color: 'white' }}>%</span>
                                </div>
                            </div>

                            <button
                                onClick={() => setSettings(s => ({ ...s, audio: getDefaultSettings().audio }))}
                                style={{ padding: '10px 20px', cursor: 'pointer', background: '#ff6b6b', border: 'none', borderRadius: 5, color: 'white' }}
                            >
                                Reset to Defaults
                            </button>
                        </div>
                    )}
                </div>

                <button
                    onClick={() => setGameState('start')}
                    style={{ marginTop: 30, padding: '15px 40px', fontSize: 18, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 5 }}
                >
                    Back to Menu
                </button>
            </div>
        );
    }

    // How to Play Screen
    if (gameState === 'howToPlay') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 40, minHeight: '100vh', background: '#1a1a2e' }}>
                <BackButton />
                <div style={{ background: 'white', padding: 40, borderRadius: 10, maxWidth: 700, maxHeight: '80vh', overflow: 'auto' }}>
                    <h2 style={{ marginTop: 0 }}>How to Play</h2>

                    <h3>Objective</h3>
                    <p>Eliminate your opponent by placing bombs and catching them in explosions. Win rounds to win the match!</p>

                    <h3>Controls</h3>
                    <div style={{ display: 'flex', gap: 40 }}>
                        <div>
                            <h4>Player 1</h4>
                            <p>W/A/S/D - Move</p>
                            <p>2 - Place Bomb</p>
                            <p>1 - Throw Bomb</p>
                        </div>
                        <div>
                            <h4>Player 2</h4>
                            <p>Arrow Keys - Move</p>
                            <p>. (Period) - Place Bomb</p>
                            <p>, (Comma) - Throw Bomb</p>
                        </div>
                    </div>
                    <p>ESC - Pause Game</p>

                    <h3>Mechanics</h3>
                    <ul>
                        <li>Place bombs to create explosions that destroy blocks and damage players</li>
                        <li>Explosions spread in 4 directions (up to 6 cells) and can trigger chain reactions</li>
                        <li>Thrown bombs land 2 cells ahead and start their timer on landing</li>
                        <li>Each hit deals 1 damage - players die at 0 HP</li>
                    </ul>

                    <h3>Power-Ups</h3>
                    <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 10 }}>
                        <PowerUpIcon type="extraBombs" size={40} />
                        <span><strong>Extra Bombs:</strong> Increases bomb capacity to 4</span>
                    </div>
                    <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                        <PowerUpIcon type="extendedRadius" size={40} />
                        <span><strong>Extended Radius:</strong> Explosions reach map boundaries</span>
                    </div>
                    <p><em>Power-ups on the ground will flicker and disappear after a set time (default: 15 seconds, configurable in settings).</em></p>

                    <h3>Sudden Death</h3>
                    <p>When time runs out, Sudden Death begins. The first player to die loses the round. Neutral bombs may spawn from destroyed blocks!</p>
                </div>

                <button
                    onClick={() => setGameState('start')}
                    style={{ marginTop: 30, padding: '15px 40px', fontSize: 18, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 5 }}
                >
                    Back to Menu
                </button>
            </div>
        );
    }

    // Round End Screen
    if (gameState === 'roundEnd') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#1a1a2e' }}>
                <h2 style={{ color: 'white', marginBottom: 20 }}>Round {currentRound} Complete</h2>

                <div style={{ background: '#2a2a4e', padding: 30, borderRadius: 10, marginBottom: 30, minWidth: 400 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 20 }}>
                        <div style={{ textAlign: 'center' }}>
                            <h3 style={{ color: p1Settings.color }}>{p1Settings.name}</h3>
                            <p style={{ color: 'white', fontSize: 48 }}>{roundWins[1]}</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <h3 style={{ color: p2Settings.color }}>{p2Settings.name}</h3>
                            <p style={{ color: 'white', fontSize: 48 }}>{roundWins[2]}</p>
                        </div>
                    </div>

                    <table style={{ width: '100%', color: 'white', borderCollapse: 'collapse' }}>
                        <thead>
                        <tr>
                            <th style={{ padding: 10, borderBottom: '1px solid #444' }}>Stat</th>
                            <th style={{ padding: 10, borderBottom: '1px solid #444' }}>{p1Settings.name}</th>
                            <th style={{ padding: 10, borderBottom: '1px solid #444' }}>{p2Settings.name}</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr>
                            <td style={{ padding: 10 }}>Kills</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[1].kills}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[2].kills}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>Deaths</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[1].deaths}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[2].deaths}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>K/D Ratio</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{getKD(roundStats[1].kills, roundStats[1].deaths)}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{getKD(roundStats[2].kills, roundStats[2].deaths)}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>Longest Survival</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[1].longestSurvival.toFixed(1)}s</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{roundStats[2].longestSurvival.toFixed(1)}s</td>
                        </tr>
                        </tbody>
                    </table>
                </div>

                <button
                    onClick={startNextRound}
                    style={{ padding: '15px 60px', fontSize: 24, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 10 }}
                >
                    Next Round
                </button>
            </div>
        );
    }

    // Match End Screen
    if (gameState === 'matchEnd') {
        const winnerSettings = winner === 1 ? p1Settings : p2Settings;
        const displayStats = finalMatchStats || matchStats;

        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#1a1a2e' }}>
                <h1 style={{ color: winnerSettings.color, marginBottom: 10 }}>{winnerSettings.name} WINS!</h1>
                <h2 style={{ color: 'white', marginBottom: 30 }}>Final Score: {roundWins[1]} - {roundWins[2]}</h2>

                <div style={{ background: '#2a2a4e', padding: 30, borderRadius: 10, marginBottom: 30, minWidth: 500 }}>
                    <h3 style={{ color: 'white', textAlign: 'center', marginTop: 0 }}>Match Statistics</h3>
                    <table style={{ width: '100%', color: 'white', borderCollapse: 'collapse' }}>
                        <thead>
                        <tr>
                            <th style={{ padding: 10, borderBottom: '1px solid #444' }}>Stat</th>
                            <th style={{ padding: 10, borderBottom: '1px solid #444', color: p1Settings.color }}>{p1Settings.name}</th>
                            <th style={{ padding: 10, borderBottom: '1px solid #444', color: p2Settings.color }}>{p2Settings.name}</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr>
                            <td style={{ padding: 10 }}>Kills</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[1].kills}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[2].kills}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>Deaths</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[1].deaths}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[2].deaths}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>K/D Ratio</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{getKD(displayStats[1].kills, displayStats[1].deaths)}</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{getKD(displayStats[2].kills, displayStats[2].deaths)}</td>
                        </tr>
                        <tr>
                            <td style={{ padding: 10 }}>Longest Survival</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[1].longestSurvival.toFixed(1)}s</td>
                            <td style={{ padding: 10, textAlign: 'center' }}>{displayStats[2].longestSurvival.toFixed(1)}s</td>
                        </tr>
                        </tbody>
                    </table>
                </div>

                <div style={{ display: 'flex', gap: 20 }}>
                    <button
                        onClick={startGame}
                        style={{ padding: '15px 40px', fontSize: 20, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 10 }}
                    >
                        Rematch
                    </button>
                    <button
                        onClick={() => setGameState('start')}
                        style={{ padding: '15px 40px', fontSize: 20, cursor: 'pointer', background: '#45B7D1', border: 'none', borderRadius: 10 }}
                    >
                        Main Menu
                    </button>
                </div>
            </div>
        );
    }

    // Pause Menu
    const PauseMenu = () => (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
        }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                <h2 style={{ color: 'white', textAlign: 'center', marginBottom: 20 }}>PAUSED</h2>
                <button
                    onClick={() => {
                        setGameState('playing');
                        lastUpdateRef.current = Date.now();
                    }}
                    style={{ padding: '15px 60px', fontSize: 20, cursor: 'pointer', background: '#4ECDC4', border: 'none', borderRadius: 10 }}
                >
                    Resume
                </button>
                <button
                    onClick={() => {
                        initializeRound();
                        setCountdown(3);
                        setGameState('playing');
                    }}
                    style={{ padding: '15px 60px', fontSize: 20, cursor: 'pointer', background: '#45B7D1', border: 'none', borderRadius: 10 }}
                >
                    Restart Round
                </button>
                <button
                    onClick={() => setGameState('start')}
                    style={{ padding: '15px 60px', fontSize: 20, cursor: 'pointer', background: '#96CEB4', border: 'none', borderRadius: 10 }}
                >
                    Main Menu
                </button>
                <button
                    onClick={() => navigate('local')}
                    style={{ padding: '15px 60px', fontSize: 20, cursor: 'pointer', background: '#ff6b6b', border: 'none', borderRadius: 10 }}
                >
                    Quit Game
                </button>
            </div>
        </div>
    );

    // Controls Panel
    const ControlsPanel = ({ player }) => {
        const isP1 = player === 1;
        const controls = isP1 ? P1_CONTROLS : P2_CONTROLS;
        const position = isP1 ? { left: 20 } : { right: 20 };
        const pSettings = isP1 ? p1Settings : p2Settings;

        const formatKey = (key) => {
            if (key === 'ArrowUp') return '↑';
            if (key === 'ArrowDown') return '↓';
            if (key === 'ArrowLeft') return '←';
            if (key === 'ArrowRight') return '→';
            return key.toUpperCase();
        };

        return (
            <div style={{
                position: 'absolute',
                top: '50%',
                transform: 'translateY(-50%)',
                ...position,
                background: 'rgba(0,0,0,0.3)',
                padding: 20,
                borderRadius: 10,
                color: 'white',
                fontSize: 14,
            }}>
                <h4 style={{ margin: '0 0 15px', textAlign: 'center', color: pSettings.color }}>{pSettings.name}</h4>
                <div style={{ marginBottom: 15 }}>
                    <strong>MOVEMENT</strong>
                    <div>{formatKey(controls.up)} - Up</div>
                    <div>{formatKey(controls.left)} - Left</div>
                    <div>{formatKey(controls.down)} - Down</div>
                    <div>{formatKey(controls.right)} - Right</div>
                </div>
                <div>
                    <strong>ACTIONS</strong>
                    <div>{formatKey(controls.bomb)} - Place Bomb</div>
                    <div>{formatKey(controls.throw)} - Throw Bomb</div>
                </div>
            </div>
        );
    };

    // Health Display
    const HealthDisplay = ({ player, position }) => {
        const playerData = players.find(p => p.id === player);
        const playerSettings = player === 1 ? p1Settings : p2Settings;
        const playerPowerUps = activePowerUps[player] || [];

        return (
            <div style={{
                position: 'absolute',
                top: 20,
                [position]: 150,
                display: 'flex',
                flexDirection: 'column',
                alignItems: position === 'left' ? 'flex-start' : 'flex-end',
            }}>
                <div style={{ color: playerSettings.color, fontWeight: 'bold', marginBottom: 5 }}>{playerSettings.name}</div>
                <div style={{ display: 'flex', gap: 5 }}>
                    {[0, 1, 2].map(i => (
                        <Heart key={i} filled={playerData && playerData.hp > i} />
                    ))}
                </div>

                {playerPowerUps.map((pu, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 10 }}>
                        <div style={{ opacity: pu.remaining < 3000 && Math.floor(Date.now() / 200) % 2 === 0 ? 0.5 : 1 }}>
                            <PowerUpIcon type={pu.type} size={30} />
                        </div>
                        <div style={{ width: 84, height: 10, background: '#333', borderRadius: 5, overflow: 'hidden' }}>
                            <div style={{
                                width: `${(pu.remaining / (settings.gameplay.powerUpDuration * 1000)) * 100}%`,
                                height: '100%',
                                background: pu.type === 'extraBombs' ? '#ff6b6b' : '#4ECDC4',
                                transition: 'width 0.1s linear',
                            }} />
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    // Game Grid
    const GameGrid = () => {
        const now = Date.now();
        const powerUpLifetimeMs = (settings.gameplay.powerUpLifetime || 15) * 1000;

        return (
            <div style={{
                width: GRID_PIXELS,
                height: GRID_PIXELS,
                position: 'relative',
                background: COLORS.floor,
                border: '4px solid #333',
            }}>
                {/* Grid cells */}
                {grid.map((row, rowIdx) => row.map((cell, colIdx) => (
                    <div
                        key={`${rowIdx}-${colIdx}`}
                        style={{
                            position: 'absolute',
                            left: colIdx * CELL_SIZE,
                            top: rowIdx * CELL_SIZE,
                            width: CELL_SIZE,
                            height: CELL_SIZE,
                            background: cell === 'wall' ? COLORS.indestructibleWall : cell === 'destructible' ? COLORS.destructibleBlock : COLORS.floor,
                            boxSizing: 'border-box',
                            border: `1px solid ${COLORS.cellBorder}`,
                        }}
                    />
                )))}

                {/* Power-ups with flickering when about to expire */}
                {powerUps.map((pu, idx) => {
                    const floatOffset = Math.sin((now + idx * 1000) / 500) * 3;
                    const age = pu.spawnTime ? (now - pu.spawnTime) : 0;
                    const timeRemaining = powerUpLifetimeMs - age;

                    let opacity = 1;
                    if (timeRemaining < 3000 && timeRemaining > 0) {
                        const flickerSpeed = Math.max(50, 100 - (3000 - timeRemaining) / 60);
                        opacity = Math.floor(now / flickerSpeed) % 2 === 0 ? 0.3 : 1;
                    }

                    return (
                        <div
                            key={`pu-${idx}`}
                            style={{
                                position: 'absolute',
                                left: pu.col * CELL_SIZE + (CELL_SIZE - 40) / 2,
                                top: pu.row * CELL_SIZE + (CELL_SIZE - 40) / 2 + floatOffset,
                                opacity,
                                transition: 'opacity 0.05s',
                            }}
                        >
                            <PowerUpIcon type={pu.type} size={40} />
                        </div>
                    );
                })}

                {/* Bombs */}
                {bombs.map((bomb, idx) => {
                    let x = bomb.col * CELL_SIZE + (CELL_SIZE - 50) / 2;
                    let y = bomb.row * CELL_SIZE + (CELL_SIZE - 50) / 2;

                    if (bomb.throwing && bomb.throwStart) {
                        const startX = bomb.throwStart.col * CELL_SIZE + (CELL_SIZE - 50) / 2;
                        const startY = bomb.throwStart.row * CELL_SIZE + (CELL_SIZE - 50) / 2;
                        const progress = bomb.throwProgress || 0;
                        x = startX + (x - startX) * progress;
                        y = startY + (y - startY) * progress - Math.sin(progress * Math.PI) * 40;
                    }

                    return (
                        <div
                            key={`bomb-${idx}`}
                            style={{
                                position: 'absolute',
                                left: x,
                                top: y,
                            }}
                        >
                            <BombSprite
                                playerColor={bomb.neutral ? '#888' : (bomb.owner === 1 ? p1Settings.color : p2Settings.color)}
                                size={50}
                                fusing={true}
                            />
                        </div>
                    );
                })}

                {/* Explosions */}
                {explosions.map((exp, idx) => (
                    <div
                        key={`exp-${idx}`}
                        style={{
                            position: 'absolute',
                            left: exp.col * CELL_SIZE,
                            top: exp.row * CELL_SIZE,
                            width: CELL_SIZE,
                            height: CELL_SIZE,
                        }}
                    >
                        <ExplosionCell progress={exp.progress} />
                    </div>
                ))}

                {/* Players */}
                {players.map(player => {
                    const playerSettings = player.id === 1 ? p1Settings : p2Settings;
                    let x = player.col * CELL_SIZE + (CELL_SIZE - PLAYER_SIZE) / 2;
                    let y = player.row * CELL_SIZE + (CELL_SIZE - PLAYER_SIZE) / 2;

                    if (player.moving && player.prevCol !== undefined) {
                        const prevX = player.prevCol * CELL_SIZE + (CELL_SIZE - PLAYER_SIZE) / 2;
                        const prevY = player.prevRow * CELL_SIZE + (CELL_SIZE - PLAYER_SIZE) / 2;
                        const progress = player.moveProgress || 0;
                        x = prevX + (x - prevX) * progress;
                        y = prevY + (y - prevY) * progress - Math.sin(progress * Math.PI) * 10;
                    }

                    const opacity = player.dying ? 0 : (player.invincible > 0 ? (Math.floor(Date.now() / 100) % 2 === 0 ? 0.5 : 1) : 1);
                    const scale = player.dying ? 0 : (player.spawning ? 1 + Math.sin(Date.now() / 100) * 0.05 : 1);

                    if (player.dying) return null;

                    return (
                        <div
                            key={`player-${player.id}`}
                            style={{
                                position: 'absolute',
                                left: x,
                                top: y,
                                width: PLAYER_SIZE,
                                height: PLAYER_SIZE,
                                transform: `rotate(${getDirectionAngle(player.direction)}deg) scale(${scale})`,
                                transition: 'transform 0.1s ease-out',
                                opacity,
                            }}
                        >
                            <PlayerTriangle
                                shape={playerSettings.shape}
                                color={playerSettings.color}
                                size={PLAYER_SIZE}
                            />
                        </div>
                    );
                })}

                {/* Player Names */}
                {players.map(player => {
                    const playerSettings = player.id === 1 ? p1Settings : p2Settings;
                    let x = player.col * CELL_SIZE + CELL_SIZE / 2;
                    let y = player.row * CELL_SIZE - 10;

                    if (player.moving && player.prevCol !== undefined) {
                        const prevX = player.prevCol * CELL_SIZE + CELL_SIZE / 2;
                        const prevY = player.prevRow * CELL_SIZE - 10;
                        const progress = player.moveProgress || 0;
                        x = prevX + (x - prevX) * progress;
                        y = prevY + (y - prevY) * progress;
                    }

                    if (player.dying) return null;

                    return (
                        <div
                            key={`name-${player.id}`}
                            style={{
                                position: 'absolute',
                                left: x,
                                top: y,
                                transform: 'translateX(-50%)',
                                color: playerSettings.color,
                                fontWeight: 'bold',
                                fontSize: 12,
                                textShadow: '1px 1px 2px black',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {playerSettings.name}
                        </div>
                    );
                })}

                {/* Countdown */}
                {countdown > 0 && (
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        fontSize: 120,
                        fontWeight: 'bold',
                        color: 'white',
                        textShadow: '4px 4px 8px black',
                    }}>
                        {countdown}
                    </div>
                )}

                {/* Final Round Announcement */}
                {showFinalRound && (
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        fontSize: 48,
                        fontWeight: 'bold',
                        color: '#ff0000',
                        textShadow: '2px 2px 4px black',
                    }}>
                        FINAL ROUND
                    </div>
                )}

                {/* Sudden Death Indicator */}
                {suddenDeath && countdown === 0 && (
                    <div style={{
                        position: 'absolute',
                        top: 10,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        fontSize: 24,
                        fontWeight: 'bold',
                        color: '#ff0000',
                        textShadow: '2px 2px 4px black',
                    }}>
                        SUDDEN DEATH
                    </div>
                )}

                {/* Timer */}
                {!suddenDeath && timeRemaining > 0 && countdown === 0 && (
                    <div style={{
                        position: 'absolute',
                        top: 10,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        fontSize: 24,
                        fontWeight: 'bold',
                        color: timeRemaining < 30 ? '#ff0000' : 'white',
                        textShadow: '2px 2px 4px black',
                    }}>
                        {formatTime(timeRemaining)}
                    </div>
                )}
            </div>
        );
    };

    // Main Game Screen
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                background: '#1a1a2e',
                position: 'relative',
            }}
            tabIndex={0}
        >
            <BackButton />

            <HealthDisplay player={1} position="left" />
            <HealthDisplay player={2} position="right" />

            <ControlsPanel player={1} />
            <ControlsPanel player={2} />

            {/* Round info display: shows current/total rounds on first line, score on second line */}
            <div style={{ marginBottom: 20, color: 'white', fontSize: 18, textAlign: 'center' }}>
                <div>Round {currentRound}/{totalRounds}</div>
                <div>{p1Settings.name}: {roundWins[1]} - {p2Settings.name}: {roundWins[2]}</div>
            </div>

            <GameGrid />

            {gameState === 'paused' && <PauseMenu />}
            {showLeaveConfirm && <LeaveConfirmDialog />}
        </div>
    );
}