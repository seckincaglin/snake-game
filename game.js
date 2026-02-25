// Game configuration
const GRID_SIZE = 20;
const INITIAL_SPEED = 250; // Start slower for easier gameplay
const SPEED_INCREASE = 8; // Speed up more gradually
const MIN_SPEED = 60; // Slightly higher minimum for better control

// Canvas and context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
const canvasSize = Math.min(500, window.innerWidth - 40);
canvas.width = canvasSize;
canvas.height = canvasSize;

const tileSize = canvas.width / GRID_SIZE;

// Game state
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
let score = 0;
let highScore = 0;
let gameRunning = false;
let gameLoop = null;
let speed = INITIAL_SPEED;

// Touch/swipe detection
let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;

// DOM elements
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const finalScoreEl = document.getElementById('finalScore');
const gameOverScreen = document.getElementById('gameOver');
const startScreen = document.getElementById('startScreen');
const howToPlayScreen = document.getElementById('howToPlayScreen');
const startBtn = document.getElementById('startBtn');
const retryBtn = document.getElementById('retryBtn');
const howToPlayBtn = document.getElementById('howToPlayBtn');
const backBtn = document.getElementById('backBtn');

// Load images
const snakeHeadImg = new Image();
snakeHeadImg.src = 'snake-head.png';
const snakeBodyImg = new Image();
snakeBodyImg.src = 'snake-body.png';
const foodImg = new Image();
foodImg.src = 'food.png';

// Track if images are loaded
let imagesLoaded = false;
Promise.all([
    new Promise(resolve => snakeHeadImg.onload = resolve),
    new Promise(resolve => snakeBodyImg.onload = resolve),
    new Promise(resolve => foodImg.onload = resolve)
]).then(() => {
    imagesLoaded = true;
    draw(); // Redraw once images are loaded
});

// Load high score from localStorage
function loadHighScore() {
    const saved = localStorage.getItem('snakeHighScore');
    highScore = saved ? parseInt(saved) : 0;
    highScoreEl.textContent = highScore;
}

// Save high score to localStorage
function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreEl.textContent = highScore;
    }
}

// Initialize game
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    speed = INITIAL_SPEED;
    scoreEl.textContent = score;
    placeFood();
}

// Place food at random position
function placeFood() {
    do {
        food.x = Math.floor(Math.random() * GRID_SIZE);
        food.y = Math.floor(Math.random() * GRID_SIZE);
    } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

// Start game
function startGame() {
    if (gameRunning) return;
    
    initGame();
    gameRunning = true;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, speed);
}

// Update game state
function update() {
    if (!gameRunning) return;
    
    // Update direction
    direction = { ...nextDirection };
    
    // Calculate new head position
    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };
    
    // Check wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        endGame();
        return;
    }
    
    // Check self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        endGame();
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreEl.textContent = score;
        placeFood();
        
        // Increase speed
        if (speed > MIN_SPEED) {
            speed = Math.max(MIN_SPEED, INITIAL_SPEED - (score * SPEED_INCREASE));
            clearInterval(gameLoop);
            gameLoop = setInterval(update, speed);
        }
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    draw();
}

// Draw game
function draw() {
    // Clear canvas
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (subtle)
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * tileSize, 0);
        ctx.lineTo(i * tileSize, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * tileSize);
        ctx.lineTo(canvas.width, i * tileSize);
        ctx.stroke();
    }
    
    // Draw snake
    snake.forEach((segment, index) => {
        if (imagesLoaded) {
            // Use DALL-E generated images
            const img = index === 0 ? snakeHeadImg : snakeBodyImg;
            ctx.drawImage(
                img,
                segment.x * tileSize + 2,
                segment.y * tileSize + 2,
                tileSize - 4,
                tileSize - 4
            );
        } else {
            // Fallback to gradient rendering while images load
            const gradient = ctx.createLinearGradient(
                segment.x * tileSize,
                segment.y * tileSize,
                (segment.x + 1) * tileSize,
                (segment.y + 1) * tileSize
            );
            
            if (index === 0) {
                gradient.addColorStop(0, '#667eea');
                gradient.addColorStop(1, '#764ba2');
            } else {
                const opacity = 1 - (index / snake.length) * 0.5;
                gradient.addColorStop(0, `rgba(102, 126, 234, ${opacity})`);
                gradient.addColorStop(1, `rgba(118, 75, 162, ${opacity})`);
            }
            
            ctx.fillStyle = gradient;
            ctx.fillRect(
                segment.x * tileSize + 2,
                segment.y * tileSize + 2,
                tileSize - 4,
                tileSize - 4
            );
        }
    });
    
    // Draw food with animation
    const time = Date.now() / 1000;
    const pulse = Math.sin(time * 5) * 0.1 + 1; // Subtle pulsing effect
    const foodSize = (tileSize - 4) * pulse;
    const offset = (tileSize - foodSize) / 2;
    
    if (imagesLoaded) {
        // Use DALL-E generated food image
        ctx.drawImage(
            foodImg,
            food.x * tileSize + offset + 2,
            food.y * tileSize + offset + 2,
            foodSize,
            foodSize
        );
    } else {
        // Fallback to gradient rendering
        const foodGradient = ctx.createRadialGradient(
            food.x * tileSize + tileSize / 2,
            food.y * tileSize + tileSize / 2,
            0,
            food.x * tileSize + tileSize / 2,
            food.y * tileSize + tileSize / 2,
            foodSize / 2
        );
        foodGradient.addColorStop(0, '#ff6b6b');
        foodGradient.addColorStop(1, '#ee5a6f');
        
        ctx.fillStyle = foodGradient;
        ctx.beginPath();
        ctx.arc(
            food.x * tileSize + tileSize / 2,
            food.y * tileSize + tileSize / 2,
            foodSize / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(
            food.x * tileSize + tileSize / 2 - foodSize / 6,
            food.y * tileSize + tileSize / 2 - foodSize / 6,
            foodSize / 6,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
}

// End game
function endGame() {
    gameRunning = false;
    clearInterval(gameLoop);
    saveHighScore();
    finalScoreEl.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

// Change direction
function changeDirection(newDirection) {
    // Prevent 180-degree turns
    if (newDirection.x === -direction.x && newDirection.y === -direction.y) {
        return;
    }
    nextDirection = newDirection;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;
    
    switch (e.key) {
        case 'ArrowUp':
            e.preventDefault();
            changeDirection({ x: 0, y: -1 });
            break;
        case 'ArrowDown':
            e.preventDefault();
            changeDirection({ x: 0, y: 1 });
            break;
        case 'ArrowLeft':
            e.preventDefault();
            changeDirection({ x: -1, y: 0 });
            break;
        case 'ArrowRight':
            e.preventDefault();
            changeDirection({ x: 1, y: 0 });
            break;
    }
});

// Touch controls
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (!gameRunning) return;
    
    touchEndX = e.changedTouches[0].clientX;
    touchEndY = e.changedTouches[0].clientY;
    
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    const minSwipeDistance = 30;
    
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (Math.abs(deltaX) > minSwipeDistance) {
            if (deltaX > 0) {
                changeDirection({ x: 1, y: 0 });
            } else {
                changeDirection({ x: -1, y: 0 });
            }
        }
    } else {
        // Vertical swipe
        if (Math.abs(deltaY) > minSwipeDistance) {
            if (deltaY > 0) {
                changeDirection({ x: 0, y: 1 });
            } else {
                changeDirection({ x: 0, y: -1 });
            }
        }
    }
}, { passive: false });

// Button event listeners
startBtn.addEventListener('click', startGame);
retryBtn.addEventListener('click', startGame);
howToPlayBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    howToPlayScreen.classList.remove('hidden');
});
backBtn.addEventListener('click', () => {
    howToPlayScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
});

// Initialize
loadHighScore();
draw();

// Handle window resize
window.addEventListener('resize', () => {
    const newCanvasSize = Math.min(500, window.innerWidth - 40);
    if (newCanvasSize !== canvas.width) {
        canvas.width = newCanvasSize;
        canvas.height = newCanvasSize;
        draw();
    }
});
