const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const levelElement = document.getElementById("level");
const startBtn = document.getElementById("start-btn");
const playerNameInput = document.getElementById("player-name");
const playerRankBadge = document.getElementById("player-rank");
const userListElement = document.getElementById("user-list");
const gameWrapper = document.querySelector(".game-wrapper");
const liveNotifications = document.getElementById("live-notifications");
const quoteText = document.getElementById("quote-text");

// Game Settings
const gridSize = 20; 
let tileCountX, tileCountY;

function resizeCanvas() {
    if (window.innerWidth <= 950) {
        // Use actual physical dimensions of the container to completely avoid mobile browser address bar bugs
        let w = gameWrapper.clientWidth || window.innerWidth;
        let h = gameWrapper.clientHeight || (window.innerHeight - 90);
        
        canvas.width = Math.floor(w / gridSize) * gridSize;
        canvas.height = Math.floor(h / gridSize) * gridSize; 
    } else {
        canvas.width = 640;
        canvas.height = 440;
    }
    
    tileCountX = canvas.width / gridSize;
    tileCountY = canvas.height / gridSize;
    
    // Safety check if user resizes window while playing
    if (typeof snake !== 'undefined' && snake.length > 0) {
        for (let s of snake) {
            if (s.x >= tileCountX) s.x = Math.max(0, tileCountX - 1);
            if (s.y >= tileCountY) s.y = Math.max(0, tileCountY - 1);
        }
    }
}

// Event listener moved to bottom of file
let baseSpeed = 4; 
let speed = baseSpeed; 
let gameLoopInterval;

const levelColors = ["#00ffcc", "#ff007f", "#ffff00", "#ff6600", "#cc00ff", "#00b3ff", "#ffffff"];

// Mixed Collectibles: Old Fruits + Rasmalai & Rasgulla
const collectibles = [
    { symbol: "🍎", name: "Apple", points: 10 },
    { symbol: "🍒", name: "Cherry", points: 20 },
    { symbol: "🍮", name: "Rasmalai", points: 30 },
    { symbol: "🍡", name: "Rasgulla", points: 50 },
    { symbol: "⭐", name: "Star", points: 100 }
];

// Epic Ancient Indian Wisdom Quotes (Gita, Ramayana, Mahabharata, Vedas)
const quotes = [
    "\"कर्म करो, फल की चिंता मत करो।\" – भगवद् गीता",
    "\"परिवर्तन ही संसार का नियम है।\" – भगवद् गीता",
    "\"मन अशांत है, लेकिन अभ्यास से इसे वश में किया जा सकता है।\" – भगवद् गीता",
    "\"जो हुआ अच्छा हुआ, जो हो रहा है वह भी अच्छा हो रहा है।\" – भगवद् गीता",
    "\"क्रोध से भ्रम पैदा होता है, और भ्रम से बुद्धि नष्ट होती है।\" – भगवद् गीता",
    "\"मनुष्य अपने विश्वास से निर्मित होता है, जैसा वह विश्वास करता है वैसा वह बन जाता है।\" – भगवद् गीता",
    "\"जन्म लेने वाले के लिए मृत्यु उतनी ही निश्चित है, जितना कि मृत होने वाले के लिए जन्म लेना।\" – भगवद् गीता",
    "\"कोई भी इंसान जन्म से नहीं बल्कि अपने कर्मों से महान बनता है।\" – भगवद् गीता",
    "\"रघुकुल रीति सदा चली आई, प्राण जाई पर वचन न जाई।\" – रामायण",
    "\"अहंकार और सत्य का कभी मेल नहीं हो सकता।\" – रामायण",
    "\"जहाँ सुमति तहँ संपति नाना, जहाँ कुमति तहँ बिपति निदाना।\" – रामायण",
    "\"धर्म की रक्षा करने वाले की रक्षा स्वयं धर्म करता है।\" – रामायण",
    "\"जो धर्म के मार्ग पर चलता है, उसकी विजय निश्चित है।\" – महाभारत",
    "\"समय बड़ा बलवान है, यह राजा को रंक और रंक को राजा बना सकता है।\" – महाभारत",
    "\"मनुष्य का सबसे बड़ा शत्रु उसका अपना अहंकार है।\" – महाभारत",
    "\"सत्य हमेशा कड़वा होता है, लेकिन इसका परिणाम हमेशा मीठा होता है।\" – महाभारत",
    "\"असतो मा सद्गमय। तमसो मा ज्योतिर्गमय।\" – उपनिषद",
    "\"एकं सद् विप्रा बहुधा वदन्ति। (सत्य एक है, ज्ञानी उसे अलग-अलग नामों से पुकारते हैं)\" – ऋग्वेद",
    "\"विद्या ददाति विनयं।\" – प्राचीन ज्ञान",
    "\"सत्यमेव जयते नानृतं।\" – मुंडक उपनिषद",
    "\"अहिंसा परमो धर्मः।\" – महाभारत"
];

// Snake state
let snake = [ { x: 10, y: 10 } ];
let velocityX = 0;
let velocityY = 0;
let currentCollectible = null;

// Game state
let score = 0;
let level = 1;
let isGameOver = false;
let isGameStarted = false; // Prevents moving/crashing before START is clicked
let isPaused = false;

// Leaderboard state
let leaderboard = JSON.parse(localStorage.getItem('snakeLeaderboard')) || [
    { name: "👑 Vishal", score: 500 },
    { name: "SnakePro", score: 300 },
    { name: "PlayerOne", score: 150 },
    { name: "Guest99", score: 50 }
];

function setRandomQuote() {
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    quoteText.innerText = q;
}

function initLeaderboard() {
    const lastPlayer = localStorage.getItem('lastSnakePlayer');
    if (lastPlayer) {
        playerNameInput.value = lastPlayer;
    }
    updateLeaderboardUI();
    updatePlayerRankBadge();
}

function updateLeaderboardUI() {
    userListElement.innerHTML = "";
    leaderboard.sort((a, b) => b.score - a.score);
    const top5 = leaderboard.slice(0, 5);
    top5.forEach((user, index) => {
        const li = document.createElement("li");
        let prefix = `${index + 1}.`;
        if (index === 0) prefix = "🏆";
        if (index === 1) prefix = "🥈";
        if (index === 2) prefix = "🥉";
        li.innerHTML = `<span class="user-name">${prefix} ${user.name}</span> <span class="user-score">${user.score}</span>`;
        userListElement.appendChild(li);
    });
}

function getLiveRank() {
    let allScores = leaderboard.map(u => u.score);
    let topScore = Math.max(...allScores, 500);
    
    if (score === 0) return 9999;
    if (score >= topScore) return 1;
    
    let realRank = 1;
    let beatenAny = false;
    
    let sortedBoard = [...leaderboard].sort((a, b) => b.score - a.score);
    for (let u of sortedBoard) {
        if (score >= u.score) {
            beatenAny = true;
            break;
        }
        realRank++;
    }
    
    if (!beatenAny) {
        let lowestScore = Math.min(...allScores, 50);
        let ratio = score / lowestScore; // 0 to 1
        return Math.floor(9999 - (ratio * (9999 - sortedBoard.length)));
    }
    
    return realRank;
}

function updatePlayerRankBadge() {
    const name = playerNameInput.value.trim();
    if (!name) {
        playerRankBadge.classList.add("hidden");
        return;
    }
    
    if (isGameStarted && !isGameOver) {
        let liveRank = getLiveRank();
        playerRankBadge.innerText = `#${liveRank}`;
        playerRankBadge.classList.remove("hidden");
        return;
    }
    
    leaderboard.sort((a, b) => b.score - a.score);
    const rankIndex = leaderboard.findIndex(u => u.name.toLowerCase() === name.toLowerCase() || u.name.toLowerCase() === `👑 ${name.toLowerCase()}`);
    
    if (rankIndex !== -1) {
        playerRankBadge.innerText = `#${rankIndex + 1}`;
        playerRankBadge.classList.remove("hidden");
    } else {
        playerRankBadge.classList.add("hidden");
    }
}

// Listen to input changes to live-update rank
playerNameInput.addEventListener("input", updatePlayerRankBadge);

function saveScore() {
    if (score === 0) return; 
    let playerName = playerNameInput.value.trim();
    if (!playerName) playerName = "Anonymous";
    localStorage.setItem('lastSnakePlayer', playerName);
    
    // Check if player exists and update score if higher, else push new
    const existingIdx = leaderboard.findIndex(u => u.name.toLowerCase() === playerName.toLowerCase() || u.name.toLowerCase() === `👑 ${playerName.toLowerCase()}`);
    
    if (existingIdx !== -1) {
        if (score > leaderboard[existingIdx].score) {
            leaderboard[existingIdx].score = score; // Update high score
        }
    } else {
        leaderboard.push({ name: playerName, score: score });
    }
    
    localStorage.setItem('snakeLeaderboard', JSON.stringify(leaderboard));
    updateLeaderboardUI();
    updatePlayerRankBadge();
}

function addNotification(title, desc, color) {
    const notif = document.createElement("div");
    notif.className = "notif-item";
    notif.style.borderLeftColor = color || "#ff007f";
    notif.innerHTML = `
        <span class="notif-title" style="color: ${color || '#ff007f'}">${title}</span>
        <span class="notif-desc">${desc}</span>
    `;
    liveNotifications.prepend(notif); 
    
    if (liveNotifications.children.length > 5) {
        liveNotifications.removeChild(liveNotifications.lastChild);
    }
}

function gameLoop() {
    update();
    draw();
}

function update() {
    if (isGameOver || !isGameStarted || isPaused) return;

    const head = { x: snake[0].x + velocityX, y: snake[0].y + velocityY };

    // Wall collision based on dynamic tileCountX and tileCountY
    if (head.x < 0 || head.x >= tileCountX || head.y < 0 || head.y >= tileCountY) {
        gameOver(); return;
    }

    // Self collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y && (velocityX !== 0 || velocityY !== 0)) {
            gameOver(); return;
        }
    }

    snake.unshift(head);

    // Check food collision
    if (head.x === currentCollectible.x && head.y === currentCollectible.y) {
        score += currentCollectible.item.points; 
        scoreElement.innerText = score;
        updatePlayerRankBadge(); // Live rank update
        
        addNotification(`+${currentCollectible.item.points} PTS`, `${currentCollectible.item.name} grabbed!`, "#00ffcc");
        
        const expectedLevel = Math.floor(score / 100) + 1;
        if (expectedLevel > level) {
            triggerLevelUp(expectedLevel);
        } else {
            speed += 0.1;
            resetInterval();
        }
        spawnFood();
    } else {
        if (velocityX !== 0 || velocityY !== 0) snake.pop();
        else snake.pop(); 
    }
}

function triggerLevelUp(newLevel) {
    level = newLevel;
    levelElement.innerText = level;
    
    const bonus = 100;
    score += bonus;
    scoreElement.innerText = score;
    
    const colorIndex = (level - 1) % levelColors.length;
    const levelColor = levelColors[colorIndex];
    gameWrapper.style.borderColor = levelColor;
    gameWrapper.style.boxShadow = `0 0 25px ${levelColor}40`;
    
    addNotification(`LEVEL UP!`, `Reached Lvl ${level}. +100 Bonus!`, levelColor);
    // Note: User requested quotes to only update on Start/GameOver
    
    speed = baseSpeed + (level * 0.8);
    resetInterval();
}

function resetInterval() {
    clearInterval(gameLoopInterval);
    gameLoopInterval = setInterval(gameLoop, 1000 / speed);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (!isGameStarted && !isGameOver) {
        // Start Screen
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#00ffcc";
        
        let isMobile = window.innerWidth <= 950;
        ctx.textAlign = "center";
        
        if (isMobile) {
            let fontSize = Math.max(18, Math.floor(canvas.width / 11));
            let gap = fontSize * 0.8; // Dynamic padding based on font size
            ctx.font = `900 ${fontSize}px Orbitron`;
            ctx.fillText("TAP ANYWHERE", canvas.width / 2, canvas.height / 2 - gap);
            ctx.fillText("TO START", canvas.width / 2, canvas.height / 2 + gap);
        } else {
            ctx.font = `900 35px Orbitron`;
            ctx.fillText("PRESS START BUTTON", canvas.width / 2, canvas.height / 2);
        }
        return;
    }

    const themeColor = levelColors[(level - 1) % levelColors.length];

    for (let i = 0; i < snake.length; i++) {
        const ratio = i / (snake.length > 1 ? snake.length - 1 : 1);
        const x = snake[i].x * gridSize;
        const y = snake[i].y * gridSize;
        const size = gridSize - 2;

        if (i === 0) {
            // Sleek futuristic robot head
            ctx.fillStyle = "#ffffff"; 
            ctx.shadowBlur = 15;
            ctx.shadowColor = themeColor;
            
            ctx.beginPath();
            ctx.roundRect(x, y, gridSize, gridSize, 6); // slightly larger, rounded head
            ctx.fill();
            
            // Draw Futuristic Neon Slit Eyes
            ctx.fillStyle = "#ff007f"; 
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#ff007f";
            let eye1X, eye1Y, eye2X, eye2Y, eyeW, eyeH;
            
            if (velocityX === 1) { // Right
                eye1X = x + size - 4; eye1Y = y + 4;
                eye2X = x + size - 4; eye2Y = y + size - 6;
                eyeW = 4; eyeH = 6;
            } else if (velocityX === -1) { // Left
                eye1X = x + 2; eye1Y = y + 4;
                eye2X = x + 2; eye2Y = y + size - 6;
                eyeW = 4; eyeH = 6;
            } else if (velocityY === -1) { // Up
                eye1X = x + 4; eye1Y = y + 2;
                eye2X = x + size - 6; eye2Y = y + 2;
                eyeW = 6; eyeH = 4;
            } else { // Down or default
                eye1X = x + 4; eye1Y = y + size - 4;
                eye2X = x + size - 6; eye2Y = y + size - 4;
                eyeW = 6; eyeH = 4;
            }
            
            ctx.beginPath();
            ctx.roundRect(eye1X, eye1Y, eyeW, eyeH, 2);
            ctx.roundRect(eye2X, eye2Y, eyeW, eyeH, 2);
            ctx.fill();
            
            // Draw laser tongue extending forward
            ctx.fillStyle = "#ff0000";
            ctx.shadowBlur = 5;
            ctx.shadowColor = "#ff0000";
            ctx.beginPath();
            if (velocityX === 1) ctx.roundRect(x + gridSize, y + size/2 - 1, 6, 2, 1);
            else if (velocityX === -1) ctx.roundRect(x - 6, y + size/2 - 1, 6, 2, 1);
            else if (velocityY === -1) ctx.roundRect(x + size/2 - 1, y - 6, 2, 6, 1);
            else ctx.roundRect(x + size/2 - 1, y + gridSize, 2, 6, 1);
            ctx.fill();

        } else {
            ctx.fillStyle = themeColor;
            ctx.globalAlpha = Math.max(0.4, 1 - ratio); 
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.roundRect(x + 1, y + 1, size, size, 3);
            ctx.fill();
            ctx.globalAlpha = 1.0; 
        }
    }
    
    ctx.shadowBlur = 0;

    if (currentCollectible && isGameStarted) {
        const cx = currentCollectible.x * gridSize;
        const cy = currentCollectible.y * gridSize;
        const size = gridSize - 2;

        // Draw highlighted square block behind fruit
        ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
        ctx.strokeStyle = "#00ffcc";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#00ffcc";
        
        ctx.beginPath();
        ctx.roundRect(cx + 1, cy + 1, size, size, 4);
        ctx.fill();
        ctx.stroke();

        // Draw the emoji
        ctx.shadowBlur = 0;
        ctx.font = `${gridSize - 2}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(currentCollectible.item.symbol, cx + gridSize/2, cy + gridSize/2);
    }

    if (isPaused) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#00ffcc";
        
        let fontSize = window.innerWidth <= 950 ? Math.max(20, Math.floor(canvas.width / 8)) : 45;
        ctx.font = `900 ${fontSize}px Orbitron`;
        ctx.textAlign = "center";
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#00ffcc";
        ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
        ctx.shadowBlur = 0;
    } else if (isGameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ff007f";
        
        let isMobile = window.innerWidth <= 950;
        let titleSize = isMobile ? Math.max(28, Math.floor(canvas.width / 8)) : 40;
        ctx.font = `900 ${titleSize}px Orbitron`;
        ctx.textAlign = "center";
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff007f";
        
        if (isMobile) {
            let subSize = Math.max(16, Math.floor(canvas.width / 12));
            let titleOffset = titleSize * 0.9;
            let subOffset1 = titleSize * 0.3;
            let subOffset2 = titleSize * 0.3 + subSize * 1.5;
            
            ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - titleOffset);
            
            ctx.shadowBlur = 0;
            ctx.fillStyle = "#fff";
            ctx.font = `700 ${subSize}px Rajdhani`;
            
            ctx.fillText(`SCORE: ${score}`, canvas.width / 2, canvas.height / 2 + subOffset1);
            ctx.fillText(`LEVEL: ${level}`, canvas.width / 2, canvas.height / 2 + subOffset2);
        } else {
            // Enhanced distance for Laptop view
            ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 35);
            ctx.shadowBlur = 0;
            ctx.fillStyle = "#fff";
            ctx.font = `700 22px Rajdhani`;
            ctx.fillText(`SCORE: ${score}  |  LEVEL: ${level}`, canvas.width / 2, canvas.height / 2 + 35);
        }
    }
}

function spawnFood() {
    let validPosition = false, newX, newY;
    while (!validPosition) {
        newX = Math.floor(Math.random() * tileCountX);
        newY = Math.floor(Math.random() * tileCountY);
        validPosition = true;
        for (let i = 0; i < snake.length; i++) {
            if (newX === snake[i].x && newY === snake[i].y) { validPosition = false; break; }
        }
    }
    const rand = Math.random();
    let item = collectibles[4];
    if (rand < 0.4) item = collectibles[0]; 
    else if (rand < 0.7) item = collectibles[1]; 
    else if (rand < 0.85) item = collectibles[2]; 
    else if (rand < 0.95) item = collectibles[3]; 
    currentCollectible = { x: newX, y: newY, item: item };
}

function gameOver() {
    isGameOver = true;
    clearInterval(gameLoopInterval);
    saveScore(); 
    addNotification("GAME OVER", `Final Score: ${score}`, "#ff007f");
    
    startBtn.innerText = "RESTART GAME";
    startBtn.style.background = "linear-gradient(90deg, #ff007f, #7f00ff)";
    startBtn.style.borderColor = "#ff007f";
    startBtn.style.color = "#fff";
    
    playerNameInput.disabled = false; // Re-enable profile edit
    
    draw(); // force draw game over screen
}

function resetGame() {
    // Start from center
    snake = [{ x: Math.floor(tileCountX/2), y: Math.floor(tileCountY/2) }];
    velocityX = 0; velocityY = 0;
    score = 0; level = 1; speed = baseSpeed;
    isGameOver = false;
    isGameStarted = true;
    isPaused = false;
    
    playerNameInput.disabled = true; // Lock profile edit during game
    
    scoreElement.innerText = score;
    levelElement.innerText = level;
    gameWrapper.style.borderColor = levelColors[0];
    gameWrapper.style.boxShadow = `0 0 20px ${levelColors[0]}40`;
    
    liveNotifications.innerHTML = "";
    addNotification("SYSTEM", "Game Started!", "#00ffcc");
    
    // Change quote on game restart/start
    setRandomQuote();
    
    startBtn.innerText = "RESTARTING...";
    setTimeout(() => {
        startBtn.innerText = "RESTART GAME";
        startBtn.style.background = "linear-gradient(90deg, #ff007f, #7f00ff)";
        startBtn.style.borderColor = "#ff007f";
        startBtn.style.color = "#fff";
    }, 500);
    
    spawnFood();
    resetInterval();
}

document.addEventListener("keydown", (e) => {
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight", " ", "Spacebar"].indexOf(e.key) > -1) e.preventDefault();
    if(document.activeElement === playerNameInput) return;
    handleInput(e.key);
});

function handleInput(key) {
    if (key === "Spacebar" || key === " " || key === "Escape") {
        if (isGameStarted && !isGameOver) {
            isPaused = !isPaused;
            if (!isPaused) {
                addNotification("SYSTEM", "Game Resumed", "#00ffcc");
            } else {
                addNotification("SYSTEM", "Game Paused", "#ff007f");
            }
            draw(); 
        }
        return;
    }

    if (isGameOver || !isGameStarted || isPaused) return; 
    switch (key) {
        case "ArrowUp": case "w": case "W": if (velocityY !== 1) { velocityX = 0; velocityY = -1; } break;
        case "ArrowDown": case "s": case "S": if (velocityY !== -1) { velocityX = 0; velocityY = 1; } break;
        case "ArrowLeft": case "a": case "A": if (velocityX !== 1) { velocityX = -1; velocityY = 0; } break;
        case "ArrowRight": case "d": case "D": if (velocityX !== -1) { velocityX = 1; velocityY = 0; } break;
    }
}

startBtn.addEventListener('click', () => {
    if (!isGameStarted) {
        resetGame(); // Start for the first time
    } else if (isGameOver) {
        resetGame();
    } else {
        gameOver(); 
        setTimeout(resetGame, 500); 
    }
});

// Mobile Tap Anywhere to Start/Pause
canvas.addEventListener('click', (e) => {
    if (window.innerWidth > 950) return; // Only apply on mobile fullscreen
    
    if (!isGameStarted) {
        resetGame(); // Start
    } else if (isGameOver) {
        resetGame(); // Restart
    } else {
        // Pause Toggle
        isPaused = !isPaused;
        if (!isPaused) {
            addNotification("SYSTEM", "Game Resumed", "#00ffcc");
        } else {
            addNotification("SYSTEM", "Game Paused", "#ff007f");
        }
        draw(); 
    }
});

// --- Touch & Swipe Controls for Mobile ---
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', function(e) {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, {passive: true});

canvas.addEventListener('touchmove', function(e) {
    e.preventDefault(); // Prevent page scroll when swiping on the board
}, {passive: false});

canvas.addEventListener('touchend', function(e) {
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;
    handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
}, {passive: true});

function handleSwipe(startX, startY, endX, endY) {
    if (isGameOver || !isGameStarted || isPaused) return;

    const diffX = endX - startX;
    const diffY = endY - startY;
    
    if (Math.abs(diffX) < 15 && Math.abs(diffY) < 15) return; // Ignore small taps, highly sensitive swipe

    if (Math.abs(diffX) > Math.abs(diffY)) {
        // Horizontal swipe
        if (diffX > 0) handleInput("ArrowRight");
        else handleInput("ArrowLeft");
    } else {
        // Vertical swipe
        if (diffY > 0) handleInput("ArrowDown");
        else handleInput("ArrowUp");
    }
}

resizeCanvas(); // Initial call
window.addEventListener('resize', () => {
    resizeCanvas();
    draw(); // Force visual update
});

// --- Mobile Menu Modal Logic ---
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const mobileMenuModal = document.getElementById("mobile-menu-modal");
const closeMenuBtn = document.getElementById("close-menu-btn");
const modalWisdom = document.getElementById("modal-wisdom");
const modalLeaders = document.getElementById("modal-leaders");

mobileMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // prevent canvas click logic
    if (isGameStarted && !isGameOver && !isPaused) {
        isPaused = true;
        draw();
    }
    
    // Copy content from hidden side panels
    const quoteBox = document.querySelector(".quote-box");
    const leaderboardBox = document.querySelector(".leaderboard");
    modalWisdom.innerHTML = quoteBox.innerHTML;
    modalLeaders.innerHTML = leaderboardBox.innerHTML;
    
    mobileMenuModal.classList.remove("hidden");
});

closeMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    mobileMenuModal.classList.add("hidden");
});

initLeaderboard();
setRandomQuote(); // Initial quote on load
draw(); // Initial draw for "PRESS START" screen
