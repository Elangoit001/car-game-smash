// ===== CONFIGURATION =====
const CONFIG = {
    canvas: { width: 1400, height: 800 },
    api: { baseUrl: 'http://localhost:3000/api' },
    arena: { width: 1400, height: 800, borderWidth: 20 },
    car: { width: 40, height: 70 },
    collectible: { radius: 12, pointValue: 10 }
};

// ===== AUTHENTICATION MANAGER (HTTP) =====
class AuthManager {
    static user = null;
    static async login(username, password) {
        try {
            const res = await fetch(`${CONFIG.api.baseUrl}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            this.user = data;
            return { success: true, user: data };
        } catch (e) { return { success: false, error: e.message }; }
    }
    static async register(username, password) {
        try {
            const res = await fetch(`${CONFIG.api.baseUrl}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            this.user = data;
            return { success: true, user: data };
        } catch (e) { return { success: false, error: e.message }; }
    }
    static async submitScore(score) {
        try {
            if (!this.user || !this.user.id) return;
            await fetch(`${CONFIG.api.baseUrl}/score`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: this.user.id, score: score })
            });
        } catch (e) { console.error("Score submit failed", e); }
    }
    static async getLeaderboard() {
        try {
            const res = await fetch(`${CONFIG.api.baseUrl}/leaderboard`);
            return await res.json();
        } catch (e) { return []; }
    }
}

// ===== UTILITIES =====
class Vector2 {
    constructor(x, y) { this.x = x; this.y = y; }
}

function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
}

// ===== COLLECTIBLE CLASS =====
class Collectible {
    constructor(x, y) {
        this.position = new Vector2(x, y);
        this.rotation = 0;
        this.pulsePhase = Math.random() * Math.PI * 2;
    }
    update(deltaTime) {
        this.rotation += deltaTime * 2;
        this.pulsePhase += deltaTime * 3;
    }
    draw(ctx, cameraOffset) {
        const screenX = this.position.x - cameraOffset.x;
        const screenY = this.position.y - cameraOffset.y;

        // Culling
        if (screenX < -50 || screenX > CONFIG.canvas.width + 50 ||
            screenY < -50 || screenY > CONFIG.canvas.height + 50) return;

        ctx.save();
        ctx.translate(screenX, screenY);

        // Pulse effect
        const pulseSize = 12 + Math.sin(this.pulsePhase) * 3;

        // Glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ffd700';

        ctx.rotate(this.rotation);

        // Draw Star
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(Math.cos((18 + i * 72) * Math.PI / 180) * pulseSize,
                Math.sin((18 + i * 72) * Math.PI / 180) * pulseSize);
            ctx.lineTo(Math.cos((54 + i * 72) * Math.PI / 180) * (pulseSize * 0.4),
                Math.sin((54 + i * 72) * Math.PI / 180) * (pulseSize * 0.4));
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}

// ===== CAR CLASS (CLIENT VISUALS) =====
class Car {
    constructor(id, isPlayer) {
        this.id = id;
        this.isPlayer = isPlayer;
        this.position = new Vector2(0, 0);
        this.rotation = 0;
        this.width = CONFIG.car.width;
        this.height = CONFIG.car.height;
        this.color = isPlayer ? '#00f0ff' : `hsl(${Math.floor(Math.random() * 360)}, 85%, 60%)`;
        this.boostActive = false;
        this.name = "Racer";
        this.score = 0;
        this.speed = 0;
    }

    updateFromState(state) {
        this.position.x = lerp(this.position.x, state.x, 0.5);
        this.position.y = lerp(this.position.y, state.y, 0.5);

        let diff = state.rotation - this.rotation;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.rotation += diff * 0.5;

        this.score = state.score;
        this.speed = state.speed;
        this.name = state.username;
        this.boostActive = state.isBoost;
    }

    draw(ctx, cameraOffset) {
        ctx.save();
        const screenX = this.position.x - cameraOffset.x;
        const screenY = this.position.y - cameraOffset.y;

        ctx.translate(screenX, screenY);
        ctx.rotate(this.rotation);

        // 1. Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.roundRect(-this.width / 2 - 2, -this.height / 2 + 4, this.width + 4, this.height, 8);
        ctx.fill();

        // 2. Wheels
        ctx.fillStyle = '#111';
        const wheelW = 8, wheelH = 12;
        ctx.fillRect(-this.width / 2 - 2, -this.height / 2 + 5, wheelW, wheelH);
        ctx.fillRect(this.width / 2 - 6, -this.height / 2 + 5, wheelW, wheelH);
        ctx.fillRect(-this.width / 2 - 2, this.height / 2 - 15, wheelW, wheelH);
        ctx.fillRect(this.width / 2 - 6, this.height / 2 - 15, wheelW, wheelH);

        // 3. Body base
        const grad = ctx.createLinearGradient(-this.width / 2, 0, this.width / 2, 0);
        grad.addColorStop(0, this.getDarkerColor(this.color, 40));
        grad.addColorStop(0.2, this.color);
        grad.addColorStop(0.8, this.color);
        grad.addColorStop(1, this.getDarkerColor(this.color, 40));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 6);
        ctx.fill();

        // 4. Racing Stripe
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(-4, -this.height / 2, 8, this.height);

        // 5. Windshield
        ctx.fillStyle = '#112';
        ctx.beginPath();
        ctx.moveTo(-this.width / 2 + 4, -this.height / 4);
        ctx.lineTo(this.width / 2 - 4, -this.height / 4);
        ctx.lineTo(this.width / 2 - 6, 0);
        ctx.lineTo(-this.width / 2 + 6, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(-this.width / 2 + 8, -this.height / 4 + 2, 4, 10);

        // 6. Spoiler
        ctx.fillStyle = this.getDarkerColor(this.color, 60);
        ctx.fillRect(-this.width / 2 - 2, this.height / 2 - 8, this.width + 4, 6);

        // 7. Lights
        ctx.shadowBlur = 15; ctx.shadowColor = '#fff';
        ctx.fillStyle = '#fff';
        ctx.fillRect(-this.width / 2 + 3, -this.height / 2 - 1, 6, 4);
        ctx.fillRect(this.width / 2 - 9, -this.height / 2 - 1, 6, 4);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#f00';
        ctx.fillRect(-this.width / 2 + 4, this.height / 2 - 2, 8, 3);
        ctx.fillRect(this.width / 2 - 12, this.height / 2 - 2, 8, 3);

        // 8. Boost
        if (this.boostActive) {
            ctx.globalCompositeOperation = 'screen';
            ctx.shadowBlur = 20; ctx.shadowColor = '#00f0ff'; ctx.fillStyle = '#00f0ff';
            ctx.beginPath();
            ctx.moveTo(-6, this.height / 2);
            ctx.lineTo(0, this.height / 2 + 20 + Math.random() * 10);
            ctx.lineTo(6, this.height / 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
        }

        // 9. Name
        ctx.rotate(-this.rotation);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.roundRect(-40, -60, 80, 16, 4);
        ctx.fill();
        ctx.fillStyle = this.isPlayer ? '#00f0ff' : 'white';
        ctx.font = 'bold 10px Orbitron';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.name, 0, -52);

        if (!this.isPlayer) {
            ctx.fillStyle = '#ffd700'; ctx.fillText(this.score, 0, -42);
        }

        ctx.restore();
    }

    getDarkerColor(color, percent) {
        if (color.startsWith('#')) return color;
        return color.replace(/(\d+)%\)/, (m, l) => `${Math.max(0, parseInt(l) - percent)}%)`);
    }
}

// ===== CAMERA =====
class Camera {
    constructor() { this.offset = new Vector2(0, 0); }
    follow(target) {
        if (!target) return;
        this.offset.x = target.position.x - CONFIG.canvas.width / 2;
        this.offset.y = target.position.y - CONFIG.canvas.height / 2;
        this.offset.x = Math.max(0, Math.min(this.offset.x, CONFIG.arena.width - CONFIG.canvas.width));
        this.offset.y = Math.max(0, Math.min(this.offset.y, CONFIG.arena.height - CONFIG.canvas.height));
    }
}

// ===== GAME MANAGER =====
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CONFIG.canvas.width;
        this.canvas.height = CONFIG.canvas.height;

        this.cars = new Map();
        this.collectibles = [];
        this.playerId = null;
        this.camera = new Camera();
        this.gameState = 'LOBBY';
        this.lastGameState = 'LOBBY';

        this.inputs = { forward: false, backward: false, brake: false, left: false, right: false, boost: false };
        this.ws = null;

        this.setupEventListeners();
        this.showScreen('login-screen');
    }

    setupEventListeners() {
        let isLoginMode = true;
        const btn = document.getElementById('auth-action-btn');
        const loginTab = document.getElementById('tab-login');
        const registerTab = document.getElementById('tab-register');

        loginTab.addEventListener('click', () => {
            isLoginMode = true;
            loginTab.classList.add('active');
            registerTab.classList.remove('active');
            btn.textContent = 'ACCESS TERMINAL';
            document.getElementById('auth-error').textContent = '';
        });

        registerTab.addEventListener('click', () => {
            isLoginMode = false;
            registerTab.classList.add('active');
            loginTab.classList.remove('active');
            btn.textContent = 'INITIALIZE NEW PILOT';
            document.getElementById('auth-error').textContent = '';
        });

        btn.addEventListener('click', async () => {
            const u = document.getElementById('username').value;
            const p = document.getElementById('password').value;
            const errorDiv = document.getElementById('auth-error');

            if (!u || !p) {
                errorDiv.textContent = 'CREDENTIALS REQUIRED';
                return;
            }

            errorDiv.textContent = 'PROCESSING...';

            let res;
            if (isLoginMode) {
                res = await AuthManager.login(u, p);
            } else {
                res = await AuthManager.register(u, p);
            }

            if (res.success) {
                errorDiv.textContent = 'SUCCESS. ACCESSING MAIN MENU...';
                setTimeout(() => this.showMenu(u), 1000);
            } else {
                errorDiv.textContent = res.error.toUpperCase();
            }
        });

        document.getElementById('start-btn').addEventListener('click', () => {
            this.startGame(this.currentUsername);
        });

        document.getElementById('menu-leaderboard-btn').addEventListener('click', async () => {
            await this.showLeaderboard(true);
        });

        document.getElementById('leaderboard-screen').addEventListener('click', () => {
            if (!this.isRunning) this.showMenu(this.currentUsername);
        });

        window.addEventListener('keydown', e => this.handleKey(e, true));
        window.addEventListener('keyup', e => this.handleKey(e, false));
    }

    handleKey(e, isDown) {
        if (e.key === 'w' || e.key === 'W') this.inputs.forward = isDown;
        if (e.key === 's' || e.key === 'S') this.inputs.backward = isDown;
        if (e.key === 'a' || e.key === 'A') this.inputs.left = isDown;
        if (e.key === 'd' || e.key === 'D') this.inputs.right = isDown;
        if (e.key === ' ') this.inputs.brake = isDown;
        if (e.key === 'Shift') this.inputs.boost = isDown;

        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'INPUT', input: this.inputs }));
        }
    }

    showMenu(username) {
        this.currentUsername = username;
        this.showScreen('menu-screen');
        this.isRunning = false;

        // Reset Game Data for next race
        this.cars.clear();
        this.collectibles = [];
        this.playerId = null;
        this.gameState = 'LOBBY';
        this.scoreSubmitted = false;

        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }

    startGame(username) {
        this.showScreen('game-screen');
        this.isRunning = true;
        this.gameState = 'LOBBY';
        this.scoreSubmitted = false;
        this.ws = new WebSocket('ws://localhost:3000');

        this.ws.onopen = () => {
            console.log('Connected to Game Server');
            this.ws.send(JSON.stringify({ type: 'JOIN', username }));
        };

        this.ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);
            if (msg.type === 'JOIN_SUCCESS') {
                this.playerId = msg.playerId;
            } else if (msg.type === 'STATE') {
                this.updateState(msg.data);
            }
        };

        if (!this.loopStarted) {
            this.loopStarted = true;
            this.gameLoop();
        }
    }

    updateState(state) {
        // Submit score ONLY ONCE when game transitions to leaderboard
        if (this.gameState === 'GAME' && state.status === 'LEADERBOARD') {
            if (!this.scoreSubmitted) {
                this.scoreSubmitted = true;
                const myCar = this.cars.get(this.playerId);
                if (myCar) {
                    AuthManager.submitScore(myCar.score);
                    console.log('Final Score Submitted:', myCar.score);
                }
            }
        }

        // Reset score submission flag when entering lobby/countdown/game
        if (state.status !== 'LEADERBOARD') {
            this.scoreSubmitted = false;
        }

        if (this.gameState === 'LEADERBOARD' && state.status === 'LOBBY') {
            this.showMenu(this.currentUsername);
            return;
        }

        this.gameState = state.status;
        this.gameTimer = state.timer;

        if (state.timer !== undefined) {
            const m = Math.floor(state.timer / 60);
            const s = Math.floor(state.timer % 60);
            document.getElementById('time-display').innerText = `${m}:${s.toString().padStart(2, '0')}`;
        }

        this.collectibles = state.collectibles.map(c => new Collectible(c.x, c.y));
        const serverIds = new Set(state.players.map(p => p.id));
        for (const [id, car] of this.cars) {
            if (!serverIds.has(id)) this.cars.delete(id);
        }

        state.players.forEach(p => {
            let car = this.cars.get(p.id);
            if (!car) {
                car = new Car(p.id, p.id === this.playerId);
                this.cars.set(p.id, car);
            }
            car.updateFromState(p);
        });

        const sortedPlayers = Array.from(this.cars.values()).sort((a, b) => b.score - a.score);
        const listContainer = document.getElementById('live-leaderboard-list');
        let listHtml = '';
        sortedPlayers.forEach((p, i) => {
            const isMe = p.id === this.playerId ? 'style="color: #00f0ff; font-weight: bold;"' : '';
            listHtml += `
            <div class="leader-row" ${isMe}>
                <span style="width: 20px;">#${i + 1}</span>
                <span style="flex: 1; margin-left:10px;">${p.name}</span>
                <span style="color: #ffd700;">${p.score}</span>
            </div>`;
        });
        listContainer.innerHTML = listHtml;
    }

    async showLeaderboard(viewOnly = false) {
        this.isRunning = false;
        if (this.ws) this.ws.close();

        const globalScores = await AuthManager.getLeaderboard();
        const leaderboardList = document.getElementById('leaderboard-list');
        leaderboardList.innerHTML = '<div style="text-align:center; padding: 1rem;">Loading Global Ranks...</div>';

        if (globalScores && globalScores.length > 0) {
            leaderboardList.innerHTML = '';
            globalScores.forEach((entry, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                if (index === 0) item.classList.add('top-1');
                if (index === 1) item.classList.add('top-2');
                if (index === 2) item.classList.add('top-3');
                if (entry.username === this.currentUsername) item.classList.add('player');

                item.innerHTML = `
                    <span class="leaderboard-pos">#${index + 1}</span>
                    <span class="leaderboard-name">${entry.username}</span>
                    <span class="leaderboard-score">${entry.score}</span>
                `;
                leaderboardList.appendChild(item);
            });
        } else {
            leaderboardList.innerHTML = '<div style="text-align:center; padding: 1rem;">No global scores yet.</div>';
        }
        this.showScreen('leaderboard-screen');
    }

    gameLoop() {
        requestAnimationFrame(() => this.gameLoop());
        if (!this.isRunning) return;

        const ctx = this.ctx;
        ctx.textAlign = 'center';

        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const playerCar = this.cars.get(this.playerId);
        if (playerCar) {
            this.camera.follow(playerCar);
            const speedKm = Math.round(Math.abs(playerCar.speed) * 0.4);
            document.getElementById('score-display').textContent = playerCar.score;
            document.getElementById('speed-display').textContent = speedKm;
        }

        this.drawArena(ctx, this.camera.offset);
        this.collectibles.forEach(c => c.draw(ctx, this.camera.offset));
        this.cars.forEach(car => car.draw(ctx, this.camera.offset));

        ctx.save();
        if (this.gameState === 'LOBBY') {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.fillStyle = '#00f0ff';
            ctx.font = 'bold 40px Orbitron';
            ctx.fillText('WAITING FOR PLAYERS', this.canvas.width / 2, this.canvas.height / 2 - 50);
            ctx.fillStyle = '#fff';
            ctx.font = '30px Orbitron';
            ctx.fillText(`MATCH STARTS IN: ${this.gameTimer}s`, this.canvas.width / 2, this.canvas.height / 2 + 20);
            ctx.font = '20px Orbitron';
            ctx.fillText(`PLAYERS: ${this.cars.size}/10`, this.canvas.width / 2, this.canvas.height / 2 + 60);
        }
        else if (this.gameState === 'COUNTDOWN') {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.fillStyle = '#ff0055';
            ctx.font = 'bold 120px Orbitron';
            ctx.shadowBlur = 30; ctx.shadowColor = '#ff0055';
            const text = this.gameTimer > 0 ? Math.ceil(this.gameTimer) : 'GO!';
            ctx.fillText(text, this.canvas.width / 2, this.canvas.height / 2);
        }
        else if (this.gameState === 'LEADERBOARD') {
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 50px Orbitron';
            ctx.fillText('MATCH COMPLETE', this.canvas.width / 2, 100);

            const sorted = Array.from(this.cars.values()).sort((a, b) => b.score - a.score);
            ctx.font = '30px Orbitron';
            ctx.fillStyle = '#fff';

            sorted.slice(0, 5).forEach((p, i) => {
                const y = 200 + i * 50;
                const prefix = i === 0 ? '🏆 ' : `${i + 1}. `;
                ctx.textAlign = 'left';
                ctx.fillText(`${prefix}${p.name}`, this.canvas.width / 2 - 200, y);
                ctx.textAlign = 'right';
                ctx.fillText(p.score, this.canvas.width / 2 + 200, y);
            });

            ctx.textAlign = 'center';
            ctx.font = '20px Orbitron';
            ctx.fillText(`Returning to Lobby in ${this.gameTimer}...`, this.canvas.width / 2, this.canvas.height - 50);
        }
        ctx.restore();
    }

    drawArena(ctx, cameraOffset) {
        ctx.save();
        ctx.translate(-cameraOffset.x, -cameraOffset.y);
        ctx.strokeStyle = '#2a2a3e';
        ctx.lineWidth = 2;
        const gridSize = 100;
        for (let x = 0; x <= CONFIG.arena.width; x += gridSize) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CONFIG.arena.height); ctx.stroke();
        }
        for (let y = 0; y <= CONFIG.arena.height; y += gridSize) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CONFIG.arena.width, y); ctx.stroke();
        }
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 5;
        ctx.strokeRect(0, 0, CONFIG.arena.width, CONFIG.arena.height);
        ctx.restore();
    }

    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }
}

window.onload = () => {
    const game = new Game();
};
