// ===== Game Configuration =====
const CONFIG = {
    canvas: {
        width: 800,
        height: 600
    },
    player: {
        width: 40,
        height: 70,
        maxSpeed: 12,
        acceleration: 0.3,
        deceleration: 0.2,
        turnSpeed: 5
    },
    road: {
        width: 400,
        laneWidth: 100,
        lineWidth: 8,
        lineHeight: 40,
        lineGap: 40,
        scrollSpeed: 5
    },
    obstacles: {
        width: 40,
        height: 70,
        minGap: 200,
        maxGap: 400,
        speed: 5
    },
    colors: {
        road: '#2a2a3e',
        roadLine: '#ffa500',
        grass: '#1a4d2e',
        grassDark: '#0f3a1a',
        player: '#667eea',
        playerAccent: '#764ba2',
        obstacle: '#f5576c',
        obstacleAccent: '#f093fb',
        coin: '#ffd700',
        shadow: 'rgba(0, 0, 0, 0.3)'
    }
};

// ===== Game State =====
const gameState = {
    isRunning: false,
    score: 0,
    distance: 0,
    maxSpeed: 0,
    isPaused: false
};

// ===== DOM Elements =====
const elements = {
    menuScreen: document.getElementById('menu-screen'),
    gameScreen: document.getElementById('game-screen'),
    gameoverScreen: document.getElementById('gameover-screen'),
    canvas: document.getElementById('game-canvas'),
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    menuBtn: document.getElementById('menu-btn'),
    scoreDisplay: document.getElementById('score'),
    speedDisplay: document.getElementById('speed'),
    distanceDisplay: document.getElementById('distance'),
    finalScore: document.getElementById('final-score'),
    finalDistance: document.getElementById('final-distance'),
    maxSpeedDisplay: document.getElementById('max-speed')
};

const ctx = elements.canvas.getContext('2d');

// ===== Player =====
class Player {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = CONFIG.canvas.width / 2 - CONFIG.player.width / 2;
        this.y = CONFIG.canvas.height - CONFIG.player.height - 50;
        this.speed = 0;
        this.targetSpeed = 5;
        this.lane = 2; // 1, 2, 3, or 4
    }

    update(keys) {
        // Horizontal movement
        const roadLeft = (CONFIG.canvas.width - CONFIG.road.width) / 2;
        const roadRight = roadLeft + CONFIG.road.width;

        if (keys.left && this.x > roadLeft) {
            this.x -= CONFIG.player.turnSpeed;
        }
        if (keys.right && this.x < roadRight - CONFIG.player.width) {
            this.x += CONFIG.player.turnSpeed;
        }

        // Speed control
        if (keys.up) {
            this.targetSpeed = Math.min(this.targetSpeed + CONFIG.player.acceleration, CONFIG.player.maxSpeed);
        } else if (keys.down) {
            this.targetSpeed = Math.max(this.targetSpeed - CONFIG.player.acceleration, 2);
        }

        // Smooth speed transition
        if (this.speed < this.targetSpeed) {
            this.speed = Math.min(this.speed + CONFIG.player.acceleration, this.targetSpeed);
        } else if (this.speed > this.targetSpeed) {
            this.speed = Math.max(this.speed - CONFIG.player.deceleration, this.targetSpeed);
        }

        // Update max speed
        gameState.maxSpeed = Math.max(gameState.maxSpeed, Math.floor(this.speed * 10));
    }

    draw() {
        // Shadow
        ctx.fillStyle = CONFIG.colors.shadow;
        ctx.beginPath();
        ctx.ellipse(
            this.x + CONFIG.player.width / 2,
            this.y + CONFIG.player.height + 5,
            CONFIG.player.width / 2,
            8,
            0,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // Car body - gradient
        const gradient = ctx.createLinearGradient(
            this.x,
            this.y,
            this.x,
            this.y + CONFIG.player.height
        );
        gradient.addColorStop(0, CONFIG.colors.player);
        gradient.addColorStop(1, CONFIG.colors.playerAccent);

        ctx.fillStyle = gradient;
        ctx.fillRect(this.x, this.y, CONFIG.player.width, CONFIG.player.height);

        // Car details
        ctx.fillStyle = '#1a1a3e';
        // Windows
        ctx.fillRect(this.x + 5, this.y + 10, CONFIG.player.width - 10, 15);
        ctx.fillRect(this.x + 5, this.y + 35, CONFIG.player.width - 10, 15);

        // Wheels
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x - 3, this.y + 10, 6, 15);
        ctx.fillRect(this.x + CONFIG.player.width - 3, this.y + 10, 6, 15);
        ctx.fillRect(this.x - 3, this.y + CONFIG.player.height - 25, 6, 15);
        ctx.fillRect(this.x + CONFIG.player.width - 3, this.y + CONFIG.player.height - 25, 6, 15);

        // Headlights
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 8, this.y + CONFIG.player.height - 5, 8, 4);
        ctx.fillRect(this.x + CONFIG.player.width - 16, this.y + CONFIG.player.height - 5, 8, 4);
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: CONFIG.player.width,
            height: CONFIG.player.height
        };
    }
}

// ===== Obstacle =====
class Obstacle {
    constructor(lane, y, type = 'car') {
        this.type = type;
        const roadLeft = (CONFIG.canvas.width - CONFIG.road.width) / 2;
        this.x = roadLeft + (lane - 1) * CONFIG.road.laneWidth + (CONFIG.road.laneWidth - CONFIG.obstacles.width) / 2;
        this.y = y;
        this.width = CONFIG.obstacles.width;
        this.height = CONFIG.obstacles.height;
        this.color = this.type === 'coin' ? CONFIG.colors.coin : CONFIG.colors.obstacle;
        this.rotation = 0;
    }

    update(speed) {
        this.y += speed;
        if (this.type === 'coin') {
            this.rotation += 0.1;
        }
    }

    draw() {
        if (this.type === 'coin') {
            // Draw coin
            ctx.save();
            ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
            ctx.rotate(this.rotation);

            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#b8860b';
            ctx.lineWidth = 3;
            ctx.stroke();

            ctx.fillStyle = '#b8860b';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 0);

            ctx.restore();
        } else {
            // Shadow
            ctx.fillStyle = CONFIG.colors.shadow;
            ctx.beginPath();
            ctx.ellipse(
                this.x + this.width / 2,
                this.y + this.height + 5,
                this.width / 2,
                8,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();

            // Car body - gradient
            const gradient = ctx.createLinearGradient(
                this.x,
                this.y,
                this.x,
                this.y + this.height
            );
            gradient.addColorStop(0, CONFIG.colors.obstacle);
            gradient.addColorStop(1, CONFIG.colors.obstacleAccent);

            ctx.fillStyle = gradient;
            ctx.fillRect(this.x, this.y, this.width, this.height);

            // Car details
            ctx.fillStyle = '#3a1a1a';
            // Windows
            ctx.fillRect(this.x + 5, this.y + 10, this.width - 10, 12);
            ctx.fillRect(this.x + 5, this.y + 30, this.width - 10, 12);

            // Wheels
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x - 3, this.y + 5, 6, 12);
            ctx.fillRect(this.x + this.width - 3, this.y + 5, 6, 12);
            ctx.fillRect(this.x - 3, this.y + this.height - 17, 6, 12);
            ctx.fillRect(this.x + this.width - 3, this.y + this.height - 17, 6, 12);

            // Taillights
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(this.x + 5, this.y + 2, 6, 3);
            ctx.fillRect(this.x + this.width - 11, this.y + 2, 6, 3);
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    isOffScreen() {
        return this.y > CONFIG.canvas.height;
    }
}

// ===== Road =====
class Road {
    constructor() {
        this.offset = 0;
        this.grassOffset = 0;
    }

    update(speed) {
        this.offset += speed;
        this.grassOffset += speed * 0.5;

        if (this.offset > CONFIG.road.lineHeight + CONFIG.road.lineGap) {
            this.offset = 0;
        }
    }

    draw() {
        const roadLeft = (CONFIG.canvas.width - CONFIG.road.width) / 2;
        const roadRight = roadLeft + CONFIG.road.width;

        // Grass background (left)
        ctx.fillStyle = CONFIG.colors.grass;
        ctx.fillRect(0, 0, roadLeft, CONFIG.canvas.height);

        // Grass pattern (left)
        ctx.fillStyle = CONFIG.colors.grassDark;
        for (let y = -this.grassOffset; y < CONFIG.canvas.height; y += 30) {
            ctx.fillRect(0, y, roadLeft, 10);
        }

        // Grass background (right)
        ctx.fillStyle = CONFIG.colors.grass;
        ctx.fillRect(roadRight, 0, CONFIG.canvas.width - roadRight, CONFIG.canvas.height);

        // Grass pattern (right)
        ctx.fillStyle = CONFIG.colors.grassDark;
        for (let y = -this.grassOffset; y < CONFIG.canvas.height; y += 30) {
            ctx.fillRect(roadRight, y, CONFIG.canvas.width - roadRight, 10);
        }

        // Road
        ctx.fillStyle = CONFIG.colors.road;
        ctx.fillRect(roadLeft, 0, CONFIG.road.width, CONFIG.canvas.height);

        // Road lines (center)
        ctx.fillStyle = CONFIG.colors.roadLine;
        for (let y = -this.offset; y < CONFIG.canvas.height; y += CONFIG.road.lineHeight + CONFIG.road.lineGap) {
            ctx.fillRect(
                CONFIG.canvas.width / 2 - CONFIG.road.lineWidth / 2,
                y,
                CONFIG.road.lineWidth,
                CONFIG.road.lineHeight
            );
        }

        // Lane markers
        const lanePositions = [
            roadLeft + CONFIG.road.laneWidth,
            roadLeft + CONFIG.road.laneWidth * 2,
            roadLeft + CONFIG.road.laneWidth * 3
        ];

        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        for (const laneX of lanePositions) {
            for (let y = -this.offset; y < CONFIG.canvas.height; y += 30) {
                ctx.fillRect(laneX - 2, y, 4, 15);
            }
        }

        // Road edges
        ctx.fillStyle = '#fff';
        ctx.fillRect(roadLeft - 4, 0, 4, CONFIG.canvas.height);
        ctx.fillRect(roadRight, 0, 4, CONFIG.canvas.height);
    }
}

// ===== Game Manager =====
class Game {
    constructor() {
        this.player = new Player();
        this.road = new Road();
        this.obstacles = [];
        this.keys = {
            left: false,
            right: false,
            up: false,
            down: false
        };
        this.lastObstacleY = 0;
        this.frameCount = 0;
        this.setupCanvas();
        this.setupEventListeners();
    }

    setupCanvas() {
        elements.canvas.width = CONFIG.canvas.width;
        elements.canvas.height = CONFIG.canvas.height;
    }

    setupEventListeners() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
                this.keys.left = true;
                e.preventDefault();
            }
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
                this.keys.right = true;
                e.preventDefault();
            }
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
                this.keys.up = true;
                e.preventDefault();
            }
            if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
                this.keys.down = true;
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
                this.keys.left = false;
            }
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
                this.keys.right = false;
            }
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
                this.keys.up = false;
            }
            if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
                this.keys.down = false;
            }
        });

        // Button controls
        elements.startBtn.addEventListener('click', () => this.startGame());
        elements.restartBtn.addEventListener('click', () => this.startGame());
        elements.menuBtn.addEventListener('click', () => this.showMenu());
    }

    startGame() {
        // Reset game state
        this.player.reset();
        this.obstacles = [];
        this.lastObstacleY = 0;
        this.frameCount = 0;
        gameState.score = 0;
        gameState.distance = 0;
        gameState.maxSpeed = 0;
        gameState.isRunning = true;

        // Show game screen
        elements.menuScreen.classList.add('hidden');
        elements.gameoverScreen.classList.add('hidden');
        elements.gameScreen.classList.remove('hidden');

        // Start game loop
        this.gameLoop();
    }

    showMenu() {
        elements.gameScreen.classList.add('hidden');
        elements.gameoverScreen.classList.add('hidden');
        elements.menuScreen.classList.remove('hidden');
    }

    gameOver() {
        gameState.isRunning = false;

        // Update final stats
        elements.finalScore.textContent = gameState.score;
        elements.finalDistance.textContent = Math.floor(gameState.distance) + 'm';
        elements.maxSpeedDisplay.textContent = gameState.maxSpeed + ' km/h';

        // Show game over screen
        setTimeout(() => {
            elements.gameScreen.classList.add('hidden');
            elements.gameoverScreen.classList.remove('hidden');
        }, 500);
    }

    spawnObstacle() {
        const minGap = 150;

        if (this.lastObstacleY === 0 || -this.lastObstacleY > minGap) {
            const lane = Math.floor(Math.random() * 4) + 1;
            const type = Math.random() < 0.3 ? 'coin' : 'car';
            this.obstacles.push(new Obstacle(lane, -CONFIG.obstacles.height, type));
            this.lastObstacleY = 0;
        }
    }

    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y;
    }

    update() {
        if (!gameState.isRunning) return;

        this.frameCount++;

        // Update player
        this.player.update(this.keys);

        // Update road
        this.road.update(this.player.speed);

        // Update distance and score
        gameState.distance += this.player.speed * 0.1;
        gameState.score += Math.floor(this.player.speed);

        // Spawn obstacles
        this.lastObstacleY -= this.player.speed;
        if (this.frameCount % 60 === 0) {
            this.spawnObstacle();
        }

        // Update obstacles
        const playerBounds = this.player.getBounds();
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.update(this.player.speed);

            // Check collision
            const obstacleBounds = obstacle.getBounds();
            if (this.checkCollision(playerBounds, obstacleBounds)) {
                if (obstacle.type === 'coin') {
                    // Collect coin
                    gameState.score += 100;
                    this.obstacles.splice(i, 1);
                } else {
                    // Game over
                    this.gameOver();
                    return;
                }
            }

            // Remove off-screen obstacles
            if (obstacle.isOffScreen()) {
                this.obstacles.splice(i, 1);
                if (obstacle.type !== 'coin') {
                    gameState.score += 10; // Bonus for avoiding
                }
            }
        }

        // Update HUD
        this.updateHUD();
    }

    updateHUD() {
        elements.scoreDisplay.textContent = gameState.score;
        elements.speedDisplay.textContent = Math.floor(this.player.speed * 10);
        elements.distanceDisplay.textContent = Math.floor(gameState.distance);
    }

    draw() {
        // Clear canvas
        ctx.clearRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

        // Draw road
        this.road.draw();

        // Draw obstacles
        this.obstacles.forEach(obstacle => obstacle.draw());

        // Draw player
        this.player.draw();
    }

    gameLoop() {
        if (!gameState.isRunning) return;

        this.update();
        this.draw();

        requestAnimationFrame(() => this.gameLoop());
    }
}

// ===== Initialize Game =====
const game = new Game();
