// --- DOM Elements ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Game Settings ---
canvas.width = 1024;
canvas.height = 576;

const gravity = 0.5;
const groundHeight = 100;
const FRAME_TIME = 1000 / 60;

// --- Level & Power-ups ---
const platforms = [
    { x: 100, y: 350, width: 250, height: 20 },
    { x: canvas.width - 350, y: 350, width: 250, height: 20 },
    { x: 387, y: 200, width: 250, height: 20 },
];
const POWERUP_TYPES = { HEALTH: 'health', SHIELD: 'shield' };
const powerUps = [];
const floatingTexts = [];
let powerUpSpawnTimer = 0;
const POWERUP_SPAWN_INTERVAL = 20000; // Slower spawn rate: 20 seconds

// --- Game State ---
let gameState = 'menu';
let gameMode = 'single';
let countdown = 3;
let countdownTimerId = null;

const menuButtons = {
    rules: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 50, width: 200, height: 50, text: '規則' },
    single: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 120, width: 200, height: 50, text: '單人模式' },
    multi: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 190, width: 200, height: 50, text: '雙人模式' }
};

const rulesBackButton = { x: canvas.width / 2 - 100, y: canvas.height - 100, width: 200, height: 50, text: '返回' };

const endScreenButtons = {
    playAgain: { x: canvas.width / 2 - 220, y: canvas.height - 150, width: 200, height: 50, text: '再玩一局' },
    mainMenu: { x: canvas.width / 2 + 20, y: canvas.height - 150, width: 200, height: 50, text: '回到主選單' }
};

const characterSelectButton = { x: canvas.width / 2 - 100, y: canvas.height - 150, width: 200, height: 50, text: '開始遊戲' };

const pauseButton = { x: 20, y: canvas.height - 60, width: 40, height: 40 };
const pauseMenuButtons = {
    resume: { x: canvas.width / 2 - 150, y: 200, width: 300, height: 50, text: '繼續遊戲 (空白鍵)' },
    restart: { x: canvas.width / 2 - 150, y: 270, width: 300, height: 50, text: '重新開始' },
    mainMenu: { x: canvas.width / 2 - 150, y: 340, width: 300, height: 50, text: '回到主選單' }
};

const characterColors = ['orange', '#6a0dad', 'red', 'blue', 'green', 'yellow', 'pink'];
let player1Color = characterColors[0];
let player2Color = characterColors[1];
let p1SelectedIndex = 0;
let p2SelectedIndex = 1;
let p1Confirmed = false;
let p2Confirmed = false;

const player = {
    x: 150,
    y: canvas.height - groundHeight - 100, // Adjust initial Y position for new height
    width: 60,
    height: 100,
    originalHeight: 100,
    velocityX: 0,
    velocityY: 0,
    speed: 5,
    jumpStrength: 15,
    facingDirection: 1,
    isJumping: false,
    isCrouching: false,
    isAttacking: false,
    isKicking: false,
    isStunned: false,
    stunTimer: 0,
    attackDuration: 250,
    kickDuration: 350,
    attackCooldown: 150,
    kickCooldown: 400,
    canAttack: true,
    health: 500,
    maxHealth: 500,
    stamina: 100,
    isHit: false,
    hitDuration: 200,
    comboHits: 0,
    shielded: false,
    shieldTimer: 0,
    attackBox: { width: 100, height: 50, offset: { x: 50, y: 20 } },
    kickBox: { width: 120, height: 60, offset: { x: 50, y: 0 } },
    stats: { normalAttacks: 0, kicks: 0, ultimateAttacks: 0 },
    animationState: 'idle',
    animationFrame: 0,
    frameTimer: 0,
    frameDelay: 100,
};

const enemy = {
    x: canvas.width - 200,
    y: canvas.height - groundHeight - 100,
    width: 60,
    height: 100,
    velocityX: 0,
    velocityY: 0,
    speed: 4,
    jumpStrength: 16,
    health: 500,
    maxHealth: 500,
    facingDirection: -1,
    isJumping: false,
    isHit: false,
    hitDuration: 150,
    stamina: 100,
    shielded: false,
    shieldTimer: 0,
    isAttacking: false,
    isLunging: false,
    isStunned: false,
    stunTimer: 0,
    canAttack: true,
    canShoot: true,
    canLunge: true,
    attackDuration: 350,
    lungeDuration: 400,
    attackCooldown: 600,
    kickDuration: 350,
    kickCooldown: 400,
    rangedAttackCooldown: 2000,
    lungeCooldown: 3000,
    attackRange: 150,
    lungeRange: 350,
    rangedAttackRange: 500,
    comboHits: 0,
    isKicking: false,
    attackBox: { width: 100, height: 50, offset: { x: 60, y: 30 } },
    kickBox: { width: 120, height: 60, offset: { x: 50, y: 0 } },
    stats: { normalAttacks: 0, kicks: 0, ultimateAttacks: 0 },
    aiState: 'idle',
    aiDecisionTimer: 0,
    aiDecisionInterval: 400,
    animationState: 'idle',
    animationFrame: 0,
    frameTimer: 0,
    frameDelay: 150,
};

const keys = { a: { pressed: false }, d: { pressed: false }, s: { pressed: false }, w: { pressed: false }, v: { pressed: false }, b: { pressed: false }, n: { pressed: false } };
const keysP2 = {
    arrowleft: { pressed: false },
    arrowright: { pressed: false },
    arrowdown: { pressed: false },
    arrowup: { pressed: false },
    '1': { pressed: false },
    '2': { pressed: false },
    '3': { pressed: false },
    '4': { pressed: false }
};
const projectiles = [];
const clouds = [];

// --- Utility Functions ---
function checkCollision(rect1, rect2) { return ( rect1.x < rect2.x + rect2.width && rect1.x + rect1.width > rect2.x && rect1.y < rect2.y + rect2.height && rect1.y + rect1.height > rect2.y ); }
function getAttackHitbox(character, attackType = 'attack') {
    const attackData = attackType === 'kick' ? character.kickBox : character.attackBox;
    const hitbox = { width: attackData.width, height: attackData.height, y: character.y + attackData.offset.y };
    if (character.facingDirection === 1) { hitbox.x = character.x + attackData.offset.x; } else { hitbox.x = character.x - attackData.offset.x - attackData.width + character.width; }
    return hitbox;
}

function resetGame() {
    player.health = player.maxHealth; player.stamina = 100; player.x = 150; player.y = canvas.height - groundHeight - 80; player.velocityX = 0; player.velocityY = 0; player.comboHits = 0; player.shielded = false; player.shieldTimer = 0; player.isStunned = false; player.stunTimer = 0;
    player.stats = { normalAttacks: 0, kicks: 0, ultimateAttacks: 0 };
    enemy.health = enemy.maxHealth; enemy.stamina = 100; enemy.x = canvas.width - 200; enemy.y = canvas.height - groundHeight - 100; enemy.velocityX = 0; enemy.velocityY = 0; enemy.comboHits = 0; enemy.shielded = false; enemy.shieldTimer = 0; enemy.isStunned = false; enemy.stunTimer = 0;
    enemy.stats = { normalAttacks: 0, kicks: 0, ultimateAttacks: 0 };
    projectiles.length = 0; powerUps.length = 0; floatingTexts.length = 0; powerUpSpawnTimer = 0;
    p1SelectedIndex = 0;
    p2SelectedIndex = 1;
    p1Confirmed = false;
    p2Confirmed = false;
    player1Color = characterColors[p1SelectedIndex];
    player2Color = characterColors[p2SelectedIndex];
}

function initClouds() { clouds.length = 0; for (let i = 0; i < 5; i++) { clouds.push({ x: Math.random() * canvas.width, y: Math.random() * (canvas.height / 2 - 50) + 50, width: Math.random() * 100 + 50, height: Math.random() * 30 + 20, speed: Math.random() * 0.5 + 0.1 }); } }

// --- Drawing Functions ---
function drawBackground() {
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height); skyGradient.addColorStop(0, '#87CEEB'); skyGradient.addColorStop(1, '#ADD8E6'); ctx.fillStyle = skyGradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
    clouds.forEach(cloud => { ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'; ctx.beginPath(); ctx.arc(cloud.x, cloud.y, cloud.width / 3, 0, Math.PI * 2); ctx.arc(cloud.x + cloud.width / 2, cloud.y - cloud.height / 3, cloud.width / 3, 0, Math.PI * 2); ctx.arc(cloud.x + cloud.width, cloud.y, cloud.width / 3, 0, Math.PI * 2); ctx.fill(); cloud.x += cloud.speed; if (cloud.x > canvas.width + cloud.width) { cloud.x = -cloud.width; cloud.y = Math.random() * (canvas.height / 2 - 50) + 50; } });
}

function drawGround() { ctx.fillStyle = '#4CAF50'; ctx.beginPath(); ctx.moveTo(0, canvas.height - groundHeight); ctx.bezierCurveTo(canvas.width * 0.2, canvas.height - groundHeight - 50, canvas.width * 0.4, canvas.height - groundHeight - 20, canvas.width * 0.6, canvas.height - groundHeight - 70); ctx.bezierCurveTo(canvas.width * 0.8, canvas.height - groundHeight - 100, canvas.width, canvas.height - groundHeight - 50, canvas.width, canvas.height - groundHeight); ctx.lineTo(canvas.width, canvas.height); ctx.lineTo(0, canvas.height); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8B4513'; ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight); ctx.fillStyle = '#6a8d33'; ctx.fillRect(0, canvas.height - groundHeight, canvas.width, 10); }
function drawPlatforms() { platforms.forEach(platform => { ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; ctx.fillRect(platform.x, platform.y, platform.width, platform.height); ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; ctx.fillRect(platform.x, platform.y + platform.height - 5, platform.width, 5); }); }
const animations = { idle: { frames: 2, length: 800 }, run: { frames: 2, length: 200 }, jump: { frames: 1, length: 100 }, attack: { frames: 1, length: 200 }, kick: { frames: 1, length: 300 }, lunge: { frames: 1, length: 400 }, crouch: { frames: 1, length: 100 }, };

function drawFlameEffect(character, drawX) { if (character === player && player.comboHits < 10) return; if (character === enemy && enemy.comboHits < 10) return; const flameCount = 10; for (let i = 0; i < flameCount; i++) { const radius = Math.random() * 10 + 5; const xOffset = (Math.random() - 0.5) * character.width; const yOffset = (Math.random()) * character.height; const alpha = Math.random() * 0.5 + 0.2; ctx.fillStyle = `rgba(255, ${Math.random() * 150}, 0, ${alpha})`; ctx.beginPath(); ctx.arc(drawX + character.width / 2 + xOffset, character.y + yOffset, radius, 0, Math.PI * 2); ctx.fill(); } }
function drawStunSymbol(character) { if (!character.isStunned) return; ctx.save(); ctx.fillStyle = 'yellow'; ctx.strokeStyle = 'black'; ctx.lineWidth = 1; const angle = (Date.now() / 100) % (Math.PI * 2); for (let i = 0; i < 3; i++) { const x = character.x + character.width / 2 + Math.cos(angle + i * Math.PI * 2/3) * 15; const y = character.y - 30 + Math.sin(angle + i * Math.PI * 2/3) * 5; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } ctx.restore(); }

function drawCharacter(character) {
    if (character.health <= 0) return;
    const anim = animations[character.animationState]; if (anim) { character.frameTimer += FRAME_TIME; if (character.frameTimer >= anim.length) { character.frameTimer = 0; character.animationFrame = (character.animationFrame + 1) % anim.frames; } }
    ctx.save();
    if (character.facingDirection === -1) { ctx.scale(-1, 1); }
    const drawX = character.facingDirection === 1 ? character.x : -character.x - character.width;
    
    const color = character === player ? player1Color : player2Color;
    ctx.fillStyle = character.isHit ? 'white' : color; 
    
    ctx.strokeStyle = 'black'; ctx.lineWidth = 2;
    const bodyHeight = character.height * 0.6, bodyWidth = character.width * 0.8, headRadius = character.width / 2.5, limbWidth = 10, limbLength = 25, bodyX = drawX + character.width / 2 - bodyWidth / 2, headX = drawX + character.width / 2, headY = character.y - headRadius / 2, shoulderY = character.y + 5, hipY = character.y + bodyHeight, breath = character.animationState === 'idle' && character.animationFrame === 0 ? 0 : 2, bodyY = character.y + breath;
    ctx.fillRect(bodyX, bodyY, bodyWidth, bodyHeight);
    ctx.beginPath(); ctx.arc(headX, headY + breath, headRadius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawFlameEffect(character, drawX);
    ctx.fillStyle = color; 
    ctx.strokeStyle = 'black'; ctx.lineWidth = 2;
    const drawStaticArms = () => { ctx.fillRect(drawX, shoulderY, limbWidth, limbLength); ctx.fillRect(drawX + character.width - limbWidth, shoulderY, limbWidth, limbLength); };
    switch (character.animationState) {
        case 'jump': drawStaticArms(); ctx.fillRect(bodyX, hipY, limbWidth, limbLength * 0.8); ctx.fillRect(bodyX + bodyWidth - limbWidth, hipY, limbWidth, limbLength * 0.8); break;
        case 'run': drawStaticArms(); const legOffset = character.animationFrame === 0 ? 15 : -5; ctx.fillRect(bodyX, hipY, limbWidth, limbLength + legOffset); ctx.fillRect(bodyX + bodyWidth - limbWidth, hipY, limbWidth, limbLength - legOffset); break;
        case 'attack': ctx.fillRect(drawX + character.width - 10, shoulderY + 10, limbLength + 20, limbWidth); ctx.fillRect(drawX, shoulderY, limbLength, limbWidth); ctx.fillRect(bodyX - 5, hipY, limbWidth, limbLength + 5); ctx.fillRect(bodyX + bodyWidth, hipY, limbWidth, limbLength); break;
        case 'kick': drawStaticArms(); ctx.fillRect(drawX + character.width - 15, shoulderY, limbLength + 30, limbWidth); ctx.fillRect(bodyX, hipY, limbWidth, limbLength + 10); break;
        case 'lunge': ctx.fillRect(drawX + character.width, shoulderY + 15, limbLength + 25, limbWidth); ctx.fillRect(drawX, shoulderY, limbLength, limbWidth); ctx.fillRect(bodyX - 10, hipY, limbWidth, limbLength + 10); ctx.fillRect(bodyX + bodyWidth + 5, hipY, limbWidth, limbLength); break;
        default: drawStaticArms(); ctx.fillRect(bodyX, hipY, limbWidth, limbLength); ctx.fillRect(bodyX + bodyWidth - limbWidth, hipY, limbWidth, limbLength); break;
    }
    ctx.restore();
    if (character.isAttacking || (character.isLunging && character === enemy)) { const attackHitbox = getAttackHitbox(character, 'attack'); ctx.fillStyle = 'rgba(255, 0, 100, 0.5)'; ctx.fillRect(attackHitbox.x, attackHitbox.y, attackHitbox.width, attackHitbox.height); }
    if (character.isKicking) { const kickHitbox = getAttackHitbox(character, 'kick'); ctx.fillStyle = 'rgba(255, 100, 0, 0.5)'; ctx.fillRect(kickHitbox.x, kickHitbox.y, kickHitbox.width, kickHitbox.height); }
}

function drawUI() {
    const barWidth = 300, barHeight = 25;

    // --- Player 1 UI (Left) ---
    // Health Bar
    ctx.fillStyle = 'black'; ctx.fillRect(20, 20, barWidth + 4, barHeight + 4);
    if (player.shielded) { ctx.strokeStyle = 'lime'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, barWidth + 8, barHeight + 8); }
    ctx.fillStyle = 'red'; ctx.fillRect(22, 22, (player.health / player.maxHealth) * barWidth, barHeight);
    ctx.fillStyle = 'white'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${player.health} / ${player.maxHealth}`, 22 + barWidth / 2, 22 + barHeight / 2);

    // Stamina Bar
    ctx.fillStyle = 'black'; ctx.fillRect(20, 55, barWidth / 2 + 4, barHeight - 5 + 4);
    ctx.fillStyle = 'blue'; ctx.fillRect(22, 57, (player.stamina / 100) * (barWidth / 2), barHeight - 5);

    // Combo Bar
    ctx.fillStyle = 'black'; ctx.fillRect(20, 85, barWidth + 4, barHeight - 10 + 4);
    ctx.fillStyle = player.comboHits >= 10 ? 'red' : 'yellow';
    ctx.fillRect(22, 87, (player.comboHits / 10) * barWidth, barHeight - 10);
    ctx.fillStyle = 'white'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`大招: ${player.comboHits} / 10`, 22 + barWidth / 2, 87 + (barHeight - 10) / 2);

    // --- Player 2 / Enemy UI (Right) ---
    const enemyBarX = canvas.width - barWidth - 20;
    // Health Bar
    ctx.fillStyle = 'black'; ctx.fillRect(enemyBarX - 2, 20, barWidth + 4, barHeight + 4);
    if (enemy.shielded) { ctx.strokeStyle = 'lime'; ctx.lineWidth = 4; ctx.strokeRect(enemyBarX - 4, 18, barWidth + 8, barHeight + 8); }
    ctx.fillStyle = 'red'; ctx.fillRect(enemyBarX, 22, (enemy.health / enemy.maxHealth) * barWidth, barHeight);
    ctx.fillStyle = 'white'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${enemy.health} / ${enemy.maxHealth}`, enemyBarX + barWidth / 2, 22 + barHeight / 2);

    // Stamina Bar
    const enemyStaminaX = canvas.width - (barWidth / 2) - 20;
    ctx.fillStyle = 'black'; ctx.fillRect(enemyStaminaX - 2, 55, barWidth / 2 + 4, barHeight - 5 + 4);
    ctx.fillStyle = 'blue'; ctx.fillRect(enemyStaminaX, 57, (enemy.stamina / 100) * (barWidth / 2), barHeight - 5);

    // Combo Bar
    ctx.fillStyle = 'black'; ctx.fillRect(enemyBarX - 2, 85, barWidth + 4, barHeight - 10 + 4);
    const enemyComboThreshold = gameMode === 'single' ? 15 : 10;
    ctx.fillStyle = enemy.comboHits >= enemyComboThreshold ? 'red' : 'yellow';
    ctx.fillRect(enemyBarX, 87, (enemy.comboHits / enemyComboThreshold) * barWidth, barHeight - 10);
    ctx.fillStyle = 'white'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`大招: ${enemy.comboHits} / ${enemyComboThreshold}`, enemyBarX + barWidth / 2, 87 + (barHeight - 10) / 2);
}

function drawPauseButton() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(pauseButton.x, pauseButton.y, pauseButton.width, pauseButton.height);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
        const lineY = pauseButton.y + 13 + i * 8;
        ctx.beginPath();
        ctx.moveTo(pauseButton.x + 8, lineY);
        ctx.lineTo(pauseButton.x + pauseButton.width - 8, lineY);
        ctx.stroke();
    }
}

function drawPauseMenu() {
    // Semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw buttons
    drawButton(pauseMenuButtons.resume);
    drawButton(pauseMenuButtons.restart);
    drawButton(pauseMenuButtons.mainMenu);
}

function drawLowHealthWarning() {
    const p1Low = player.health > 0 && player.health < 100;
    const p2Low = gameMode === 'multi' && enemy.health > 0 && enemy.health < 100;

    if (!p1Low && !p2Low) return; // Exit if no one is low on health

    let healthForSpeed = Infinity;
    if (p1Low) {
        healthForSpeed = Math.min(healthForSpeed, player.health);
    }
    if (p2Low) {
        healthForSpeed = Math.min(healthForSpeed, enemy.health);
    }

    let flashSpeed = 150;
    if (healthForSpeed < 50) {
        flashSpeed = 75;
    }

    const alpha = 0.25 * (1 + Math.sin(Date.now() / flashSpeed));
    ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
    
    const borderWidth = 20;
    ctx.fillRect(0, 0, canvas.width, borderWidth); // Top
    ctx.fillRect(0, canvas.height - borderWidth, canvas.width, borderWidth); // Bottom
    ctx.fillRect(0, 0, borderWidth, canvas.height); // Left
    ctx.fillRect(canvas.width - borderWidth, 0, borderWidth, canvas.height); // Right
}

function drawPowerUps() { powerUps.forEach(p => { if (p.active) { ctx.font = '24px sans-serif'; if (p.type === POWERUP_TYPES.HEALTH) { ctx.fillStyle = 'red'; ctx.fillText('❤️', p.x, p.y); } else { ctx.fillStyle = 'green'; ctx.fillText('🛡️', p.x, p.y); } } }); }
function drawFloatingTexts() { floatingTexts.forEach(t => { ctx.fillStyle = `rgba(0, 255, 0, ${t.alpha})`; ctx.font = 'bold 24px sans-serif'; ctx.fillText(t.text, t.x, t.y); }); }
function drawProjectiles() { projectiles.forEach(p => { if (p.active) { ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2, false); ctx.fillStyle = p.owner === 'player' ? '#FFFF00' : '#FF0000'; ctx.fill(); } }); }

// --- Update Functions ---
function handlePlatformCollision(character) {
    platforms.forEach(platform => {
        // Check if character is falling and will land on the platform in this frame
        if (
            character.velocityY > 0 &&
            (character.y + character.height - character.velocityY) <= platform.y && // Check previous position was above
            (character.y + character.height) >= platform.y && // Check current position is below
            character.x + character.width > platform.x &&
            character.x < platform.x + platform.width
        ) {
            character.velocityY = 0;
            character.y = platform.y - character.height;
            character.isJumping = false;
        }
    });
}

function updatePlayer() {
    if (player.isStunned) { player.stunTimer -= FRAME_TIME / 1000; if (player.stunTimer <= 0) { player.isStunned = false; } return; }
    if (player.health <= 0) return;

    if (player.shieldTimer > 0) { player.shieldTimer -= FRAME_TIME / 1000; } else { player.shielded = false; }
    
    player.velocityX = 0;
    if (keys.a.pressed && !player.isCrouching) { player.velocityX = -player.speed; player.facingDirection = -1; }
    else if (keys.d.pressed && !player.isCrouching) { player.velocityX = player.speed; player.facingDirection = 1; }

    if (player.isAttacking) player.animationState = 'attack';
    else if (player.isKicking) player.animationState = 'kick';
    else if (player.isJumping) player.animationState = 'jump';
    else if (keys.a.pressed || keys.d.pressed) player.animationState = 'run';
    else player.animationState = 'idle';

    player.isCrouching = keys.s.pressed;
    player.height = player.isCrouching ? player.originalHeight / 2 : player.originalHeight;
    player.x += player.velocityX;
    player.velocityY += gravity;
    player.y += player.velocityY;

    handlePlatformCollision(player);

    if (player.y + player.height > canvas.height - groundHeight) { player.y = canvas.height - groundHeight - player.height; player.velocityY = 0; player.isJumping = false; }
    if (player.y < 0) player.y = 0;
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;
}

function updateEnemyAsPlayer2() {
    if (enemy.isStunned) { enemy.stunTimer -= FRAME_TIME / 1000; if (enemy.stunTimer <= 0) { enemy.isStunned = false; } return; }
    if (enemy.health <= 0) return;

    if (enemy.shieldTimer > 0) { enemy.shieldTimer -= FRAME_TIME / 1000; } else { enemy.shielded = false; }

    enemy.velocityX = 0;
    if (keysP2.arrowleft.pressed) { enemy.velocityX = -enemy.speed; enemy.facingDirection = -1; }
    else if (keysP2.arrowright.pressed) { enemy.velocityX = enemy.speed; enemy.facingDirection = 1; }

    if (enemy.isAttacking) enemy.animationState = 'attack';
    else if (enemy.isKicking) enemy.animationState = 'kick';
    else if (enemy.isJumping) enemy.animationState = 'jump';
    else if (keysP2.arrowleft.pressed || keysP2.arrowright.pressed) enemy.animationState = 'run';
    else enemy.animationState = 'idle';

    if (keysP2.arrowup.pressed && !enemy.isJumping) {
        enemy.velocityY = -enemy.jumpStrength;
        enemy.isJumping = true;
    }

    if (keysP2['1'].pressed && enemy.canAttack) {
        enemy.stats.normalAttacks++;
        enemy.isAttacking = true;
        enemy.canAttack = false;
        setTimeout(() => { enemy.isAttacking = false; }, enemy.attackDuration);
        setTimeout(() => { enemy.canAttack = true; }, enemy.attackCooldown + enemy.attackDuration);
    }
    if (keysP2['2'].pressed && enemy.canAttack) {
        enemy.stats.kicks++;
        enemy.isKicking = true;
        enemy.canAttack = false;
        setTimeout(() => { enemy.isKicking = false; }, enemy.kickDuration);
        setTimeout(() => { enemy.canAttack = true; }, enemy.kickCooldown + enemy.kickDuration);
    }
    if (keysP2['3'].pressed && enemy.comboHits >= 10) {
        enemy.stats.ultimateAttacks++;
        enemy.comboHits = 0;
        projectiles.push({ owner: 'enemy', x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, radius: 30, velocityX: 10 * enemy.facingDirection, active: true, isUltimate: true });
    }
    
    enemy.x += enemy.velocityX;
    enemy.velocityY += gravity;
    enemy.y += enemy.velocityY;

    handlePlatformCollision(enemy);

    if (enemy.y + enemy.height > canvas.height - groundHeight) { enemy.y = canvas.height - groundHeight - enemy.height; enemy.velocityY = 0; enemy.isJumping = false; }
    if (enemy.y < 0) enemy.y = 0;
    if (enemy.x < 0) enemy.x = 0;
    if (enemy.x + enemy.width > canvas.width) enemy.x = canvas.width - enemy.width;
}

function updateEnemy() {
    if (enemy.isStunned) { enemy.stunTimer -= FRAME_TIME / 1000; if (enemy.stunTimer <= 0) { enemy.isStunned = false; } enemy.velocityX = 0; return; }
    if (enemy.health <= 0) { enemy.velocityX = 0; return; }

    updateEnemyAI();

    if (!enemy.isLunging) { enemy.x += enemy.velocityX; }
    enemy.velocityY += gravity;
    enemy.y += enemy.velocityY;

    handlePlatformCollision(enemy);

    if (enemy.y + enemy.height > canvas.height - groundHeight) { enemy.y = canvas.height - groundHeight - enemy.height; enemy.velocityY = 0; enemy.isJumping = false; }
    if (enemy.y < 0) enemy.y = 0;
    if (enemy.x < 0) enemy.x = 0;
    if (enemy.x + enemy.width > canvas.width) enemy.x = canvas.width - enemy.width;
}

function updateEnemyAI() {
    if (enemy.isLunging) enemy.animationState = 'lunge'; else if (enemy.isAttacking) enemy.animationState = 'attack'; else if (enemy.aiState === 'chasing') enemy.animationState = 'run'; else enemy.animationState = 'idle';
    enemy.aiDecisionTimer -= FRAME_TIME;
    if (enemy.aiDecisionTimer <= 0) {
        const distance = player.x - enemy.x, absDistance = Math.abs(distance), yDistance = player.y - enemy.y;
        if (enemy.comboHits >= 15) { enemy.aiState = 'ultimate_attacking'; } 
        else if (yDistance < -50 && !enemy.isJumping && Math.random() < 0.8) { enemy.velocityY = -enemy.jumpStrength; enemy.isJumping = true; } // Jump if player is high up
        else if (enemy.canLunge && absDistance > enemy.attackRange && absDistance < enemy.lungeRange && Math.random() < 0.5) { enemy.aiState = 'lunge_attacking'; } 
        else if (enemy.canShoot && absDistance > enemy.lungeRange && absDistance < enemy.rangedAttackRange) { enemy.aiState = 'ranged_attacking'; } 
        else if (absDistance < enemy.attackRange) { enemy.aiState = 'attacking'; } 
        else { enemy.aiState = 'chasing'; }
        enemy.aiDecisionTimer = enemy.aiDecisionInterval;
    }
    if (enemy.aiState === 'chasing') { enemy.velocityX = player.x > enemy.x ? enemy.speed : -enemy.speed; enemy.facingDirection = player.x > enemy.x ? 1 : -1; } 
    else if (enemy.aiState === 'attacking') { enemy.stats.normalAttacks++; enemy.velocityX = 0; enemy.facingDirection = player.x > enemy.x ? 1 : -1; if (enemy.canAttack) { enemy.isAttacking = true; enemy.canAttack = false; setTimeout(() => { enemy.isAttacking = false; }, enemy.attackDuration); setTimeout(() => { enemy.canAttack = true; }, enemy.attackCooldown); } } 
    else if (enemy.aiState === 'ranged_attacking') { enemy.velocityX = 0; enemy.facingDirection = player.x > enemy.x ? 1 : -1; if (enemy.canShoot) { enemy.canShoot = false; enemy.comboHits++; projectiles.push({ owner: 'enemy', x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, radius: 10, velocityX: 8 * enemy.facingDirection, active: true, isUltimate: false }); setTimeout(() => { enemy.canShoot = true; }, enemy.rangedAttackCooldown); } } 
    else if (enemy.aiState === 'lunge_attacking') { enemy.stats.normalAttacks++; enemy.velocityX = 0; enemy.facingDirection = player.x > enemy.x ? 1 : -1; if (enemy.canLunge) { enemy.isLunging = true; enemy.canLunge = false; const lungeSpeed = 8; enemy.velocityX = enemy.facingDirection * lungeSpeed; setTimeout(() => { enemy.isLunging = false; enemy.velocityX = 0; }, enemy.lungeDuration); setTimeout(() => { enemy.canLunge = true; }, enemy.lungeCooldown); } } 
    else if (enemy.aiState === 'ultimate_attacking') { enemy.stats.ultimateAttacks++; enemy.velocityX = 0; enemy.facingDirection = player.x > enemy.x ? 1 : -1; if (enemy.canShoot) { enemy.canShoot = false; enemy.comboHits = 0; projectiles.push({ owner: 'enemy', x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, radius: 30, velocityX: 10 * enemy.facingDirection, active: true, isUltimate: true }); setTimeout(() => { enemy.canShoot = true; }, enemy.rangedAttackCooldown); } }
    else { enemy.velocityX = 0; }
}

function handlePlayerMeleeAttacks() {
    if (enemy.health <= 0 || enemy.isStunned) return;
    const processHit = (damage) => { enemy.health -= damage; enemy.isHit = true; if (player.comboHits < 10) player.comboHits++; setTimeout(() => { enemy.isHit = false; }, enemy.hitDuration); };
    if (player.isAttacking) { const attackHitbox = getAttackHitbox(player, 'attack'); if (checkCollision(attackHitbox, enemy)) { processHit(10); player.isAttacking = false; } }
    if (player.isKicking) { const kickHitbox = getAttackHitbox(player, 'kick'); if (checkCollision(kickHitbox, enemy)) { processHit(15); player.isKicking = false; } }
    if (enemy.health <= 0) { enemy.health = 0; }
}

function handleEnemyAttacks() {
    if (player.health <= 0 || player.isStunned) return;
    const enemyComboThreshold = gameMode === 'single' ? 15 : 10;

    // Handle normal attack and lunge
    if (enemy.isAttacking || enemy.isLunging) {
        const attackHitbox = getAttackHitbox(enemy, 'attack');
        if (checkCollision(attackHitbox, player)) {
            if (enemy.comboHits < enemyComboThreshold) enemy.comboHits++;
            const damage = player.shielded ? 1 : 10; // Symmetrical damage
            player.health -= damage;
            player.isHit = true;
            if (enemy.isAttacking) enemy.isAttacking = false;
            setTimeout(() => { player.isHit = false; }, player.hitDuration);
            if (player.health <= 0) player.health = 0;
        }
    }

    // Handle kick
    if (enemy.isKicking) {
        const kickHitbox = getAttackHitbox(enemy, 'kick');
        if (checkCollision(kickHitbox, player)) {
            if (enemy.comboHits < enemyComboThreshold) enemy.comboHits++;
            const damage = player.shielded ? 1 : 15; // Symmetrical damage
            player.health -= damage;
            player.isHit = true;
            enemy.isKicking = false;
            setTimeout(() => { player.isHit = false; }, player.hitDuration);
            if (player.health <= 0) player.health = 0;
        }
    }
}

function updateProjectiles() {
    projectiles.forEach((p) => {
        if (!p.active) return;
        p.x += p.velocityX;
        if (p.x > canvas.width || p.x < 0) p.active = false;
        if (p.owner === 'player' && enemy.health > 0 && !enemy.isStunned && checkCollision({ x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 }, enemy)) {
            enemy.health -= 20; enemy.isHit = true; p.active = false; enemy.isStunned = true; enemy.stunTimer = 3;
            if (enemy.health <= 0) enemy.health = 0;
        } else if (p.owner === 'enemy' && player.health > 0 && !player.isStunned && checkCollision({ x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 }, player)) {
            const damage = p.isUltimate ? 30 : (player.shielded ? 1 : 15);
            player.health -= damage; player.isHit = true; p.active = false;
            if (p.isUltimate) { player.isStunned = true; player.stunTimer = 3; }
            setTimeout(() => { player.isHit = false; }, player.hitDuration);
            if (player.health <= 0) player.health = 0;
        }
    });
}

function updatePowerUps() {
    powerUpSpawnTimer += FRAME_TIME;
    if (powerUpSpawnTimer > POWERUP_SPAWN_INTERVAL) {
        powerUpSpawnTimer = 0;
        const x = Math.random() * (canvas.width - 100) + 50;
        const y = 150;
        const type = Math.random() < 0.5 ? POWERUP_TYPES.HEALTH : POWERUP_TYPES.SHIELD;
        powerUps.push({ x, y, type, active: true, width: 30, height: 30 });
    }
    powerUps.forEach(p => {
        if (p.active && checkCollision(player, p)) { p.active = false; if (p.type === POWERUP_TYPES.HEALTH) { player.health = Math.min(player.maxHealth, player.health + 50); floatingTexts.push({ text: '+50', x: player.x, y: player.y, timer: 1, alpha: 1 }); } else if (p.type === POWERUP_TYPES.SHIELD) { player.shielded = true; player.shieldTimer = 10; } }
        if (p.active && checkCollision(enemy, p)) { p.active = false; if (p.type === POWERUP_TYPES.HEALTH) { enemy.health = Math.min(enemy.maxHealth, enemy.health + 50); } else if (p.type === POWERUP_TYPES.SHIELD) { enemy.shielded = true; enemy.shieldTimer = 10; } }
    });
}

function updateFloatingTexts() { floatingTexts.forEach((t, index) => { t.y -= 0.5; t.timer -= FRAME_TIME / 1000; t.alpha = t.timer; if (t.timer <= 0) { floatingTexts.splice(index, 1); } }); }

// --- Main Game Loop ---
function startCountdown() {
    countdown = 3;
    resetGame(); 

    countdownTimerId = setInterval(() => {
        countdown--;
        if (countdown <= 0) {
            clearInterval(countdownTimerId);
            gameState = 'playing';
        }
    }, 1000);
}

function drawButton(button) {
    // Button background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(button.x, button.y, button.width, button.height);
    // Button text
    ctx.fillStyle = 'white';
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(button.text, button.x + button.width / 2, button.y + button.height / 2);
}

function drawMenu() {
    drawBackground();
    drawGround();
    
    // Game Title
    ctx.fillStyle = 'white';
    ctx.font = 'bold 70px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('拳震天下', canvas.width / 2, canvas.height / 2 - 50);

    // Draw buttons
    drawButton(menuButtons.rules);
    drawButton(menuButtons.single);
    drawButton(menuButtons.multi);
}

function drawCharacterSelect() {
    drawBackground();
    const title = '選擇角色';
    ctx.fillStyle = 'white';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, canvas.width / 2, 80);

    // Instructions
    ctx.font = '20px sans-serif';
    ctx.fillText('玩家一: A/D 選擇, S 確認', canvas.width / 4, 140);
    if (gameMode === 'multi') {
        ctx.fillText('玩家二: ←/→ 選擇, ↓ 確認', canvas.width * 3 / 4, 140);
    }

    // Draw color swatches
    const swatchSize = 60;
    const swatchMargin = 25;
    const totalWidth = characterColors.length * (swatchSize + swatchMargin) - swatchMargin;
    const startX = canvas.width / 2 - totalWidth / 2;
    const swatchY = canvas.height / 2 - swatchSize / 2;

    characterColors.forEach((color, index) => {
        ctx.fillStyle = color;
        // Dim the color if it's been confirmed by the other player
        if ((p1Confirmed && index === p1SelectedIndex && !p2Confirmed) || (p2Confirmed && index === p2SelectedIndex && !p1Confirmed)) {
            ctx.globalAlpha = 0.5;
        }
        ctx.fillRect(startX + index * (swatchSize + swatchMargin), swatchY, swatchSize, swatchSize);
        ctx.globalAlpha = 1.0;

        // Player 1 Selector
        if (index === p1SelectedIndex) {
            ctx.strokeStyle = 'gold';
            ctx.lineWidth = 5;
            ctx.strokeRect(startX + index * (swatchSize + swatchMargin) - 3, swatchY - 3, swatchSize + 6, swatchSize + 6);
        }
        // Player 2 Selector
        if (gameMode === 'multi' && index === p2SelectedIndex) {
            ctx.strokeStyle = '#00FFFF'; // Cyan for P2
            ctx.lineWidth = 5;
            // Draw a dashed line for P2
            ctx.setLineDash([10, 5]);
            ctx.strokeRect(startX + index * (swatchSize + swatchMargin) - 3, swatchY - 3, swatchSize + 6, swatchSize + 6);
            ctx.setLineDash([]); // Reset to solid line
        }
    });

    // Confirmation Text
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px sans-serif';
    if (p1Confirmed) {
        ctx.fillText('玩家一 已確認', canvas.width / 4, swatchY + swatchSize + 60);
    }
    if (gameMode === 'multi' && p2Confirmed) {
        ctx.fillText('玩家二 已確認', canvas.width * 3 / 4, swatchY + swatchSize + 60);
    }
    
    // In single player, show the start button immediately. In multi, wait for both to confirm.
    if (gameMode === 'single') {
        drawButton(characterSelectButton);
    } else if (p1Confirmed && p2Confirmed) {
        ctx.fillStyle = 'lime';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText('即將開始...', canvas.width / 2, canvas.height - 100);
    }
}

function drawRules() {
    drawBackground();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(50, 50, canvas.width - 100, canvas.height - 150);

    ctx.fillStyle = 'white';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('遊戲規則', canvas.width / 2, 100);

    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    const controlsSkillsText = [
        '玩家一控制:',
        '  A / D: 向左/向右移動',
        '  W: 跳躍',
        '  S: 蹲下',
        '  V: 普通攻擊 (拳)',
        '  N: 腳踢',
        '  B: 大招',
        '',
        '玩家二控制:',
        '  ← / →: 向左/向右移動',
        '  ↑: 跳躍',
        '  ↓: 蹲下',
        '  1: 普通攻擊 (拳)',
        '  2: 腳踢',
        '  3: 大招',
        '',
        '特殊技能:',
        '  - 連擊: 攻擊命中敵人可累積連擊點數。',
        '  - 大招: 當連擊點數達到10點時可施放，',
        '    發射一個強力的飛行道具，命中後可使敵人暈眩。',
    ];
    let textY = 150;
    controlsSkillsText.forEach(line => {
        ctx.fillText(line, 80, textY);
        textY += 28;
    });

    ctx.textAlign = 'left'; // Reset text alignment for power-ups
    const powerUpText = [
        '道具:',
        '  - ❤️ (愛心): 拾取後恢復50點生命值。',
        '  - 🛡️ (護盾): 拾取後獲得一個可抵擋傷害的護盾，持續10秒。',
        '  - 道具會隨機出現在場景中。'
    ];
    textY = 150; // Start Y position for power-ups
    const powerUpX = canvas.width / 2 + 50; // X position for power-ups
    powerUpText.forEach(line => {
        ctx.fillText(line, powerUpX, textY);
        textY += 28;
    });

    drawButton(rulesBackButton);
}

function drawCountdown() {
    drawBackground();
    drawPlatforms();
    drawGround();
    drawCharacter(player);
    drawCharacter(enemy);
    drawUI();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 150px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(countdown, canvas.width / 2, canvas.height / 2);
}

function drawEndScreen(message) {
    // Semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // "Game Over" text
    ctx.fillStyle = 'white';
    ctx.font = 'bold 60px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, canvas.width / 2, 100);

    // Stats Box
    const statsBoxX = canvas.width / 2 - 300;
    const statsBoxY = 180;
    const statsBoxWidth = 600;
    const statsBoxHeight = 250;
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.strokeRect(statsBoxX, statsBoxY, statsBoxWidth, statsBoxHeight);

    // Titles
    ctx.font = 'bold 24px sans-serif';
    const player2Title = gameMode === 'single' ? '電腦' : '玩家二';
    ctx.fillText('玩家一', statsBoxX + 150, statsBoxY + 40);
    ctx.fillText(player2Title, statsBoxX + 450, statsBoxY + 40);

    // Stats Text
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'left';
    const statY_1 = statsBoxY + 90;
    const statY_2 = statsBoxY + 140;
    const statY_3 = statsBoxY + 190;

    // Player 1 Stats
    ctx.fillText(`普通攻擊: ${player.stats.normalAttacks}`, statsBoxX + 50, statY_1);
    ctx.fillText(`腳踢: ${player.stats.kicks}`, statsBoxX + 50, statY_2);
    ctx.fillText(`大招: ${player.stats.ultimateAttacks}`, statsBoxX + 50, statY_3);

    // Player 2/Enemy Stats
    ctx.fillText(`普通攻擊: ${enemy.stats.normalAttacks}`, statsBoxX + 350, statY_1);
    ctx.fillText(`腳踢: ${enemy.stats.kicks}`, statsBoxX + 350, statY_2);
    ctx.fillText(`大招: ${enemy.stats.ultimateAttacks}`, statsBoxX + 350, statY_3);

    // Draw buttons
    drawButton(endScreenButtons.playAgain);
    drawButton(endScreenButtons.mainMenu);
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    switch (gameState) {
        case 'menu':
            drawMenu();
            break;
        case 'rules':
            drawRules();
            break;
        case 'characterSelect':
            drawCharacterSelect();
            break;
        case 'countdown':
            drawCountdown();
            break;
        case 'playing':
            updatePlayer();
            if (gameMode === 'single') {
                updateEnemy();
            } else {
                updateEnemyAsPlayer2();
            }
            updateProjectiles(); 
            handlePlayerMeleeAttacks(); 
            handleEnemyAttacks(); 
            updatePowerUps(); 
            updateFloatingTexts();
            if (player.health <= 0) gameState = 'gameOver'; else if (enemy.health <= 0) gameState = 'win';
            drawBackground(); drawPlatforms(); drawGround(); drawCharacter(player); drawCharacter(enemy); drawPowerUps(); drawUI(); drawProjectiles(); drawFloatingTexts(); drawStunSymbol(player); drawStunSymbol(enemy);
            drawLowHealthWarning();
            drawPauseButton();
            break;
        case 'paused':
            // Draw the game state as it was, but don't update it
            drawBackground(); drawPlatforms(); drawGround(); drawCharacter(player); drawCharacter(enemy); drawPowerUps(); drawUI(); drawProjectiles(); drawFloatingTexts(); drawStunSymbol(player); drawStunSymbol(enemy);
            drawLowHealthWarning();
            drawPauseButton();
            // Draw the pause menu on top
            drawPauseMenu();
            break;
        case 'gameOver': case 'win':
            drawBackground(); drawPlatforms(); drawGround(); drawCharacter(player); drawCharacter(enemy); drawUI(); drawEndScreen(gameState === 'win' ? 'You Win!' : 'Game Over');
            break;
    }
    requestAnimationFrame(gameLoop);
}

// --- Event Listeners ---
window.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    function isMouseOver(button) {
        return mouseX > button.x && mouseX < button.x + button.width &&
               mouseY > button.y && mouseY < button.y + button.height;
    }

    switch (gameState) {
        case 'playing':
            if (isMouseOver(pauseButton)) {
                gameState = 'paused';
            }
            break;
        case 'paused':
            if (isMouseOver(pauseMenuButtons.resume)) {
                gameState = 'playing';
            } else if (isMouseOver(pauseMenuButtons.restart)) {
                gameState = 'countdown';
                startCountdown();
            } else if (isMouseOver(pauseMenuButtons.mainMenu)) {
                gameState = 'menu';
            }
            break;
        case 'menu':
            if (isMouseOver(menuButtons.rules)) {
                gameState = 'rules';
            } else if (isMouseOver(menuButtons.single)) {
                gameMode = 'single';
                gameState = 'characterSelect';
            } else if (isMouseOver(menuButtons.multi)) {
                gameMode = 'multi';
                gameState = 'characterSelect';
            }
            break;
        case 'rules':
            if (isMouseOver(rulesBackButton)) {
                gameState = 'menu';
            }
            break;
        case 'characterSelect':
            if (gameMode === 'single' && isMouseOver(characterSelectButton)) {
                let availableColors = characterColors.filter(c => c !== player1Color);
                player2Color = availableColors[Math.floor(Math.random() * availableColors.length)];
                gameState = 'countdown';
                startCountdown();
            }
            break;
        case 'gameOver':
        case 'win':
            if (isMouseOver(endScreenButtons.playAgain)) {
                gameState = 'countdown';
                startCountdown();
            } else if (isMouseOver(endScreenButtons.mainMenu)) {
                gameState = 'menu';
            }
            break;
    }
});

window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();

    if (gameState === 'paused') {
        if (key === ' ') { // Spacebar to resume
            gameState = 'playing';
        }
        return;
    }

    if (gameState === 'characterSelect') {
        const numColors = characterColors.length;
        // Player 1 Controls
        if (!p1Confirmed) {
            if (key === 'a') {
                p1SelectedIndex = (p1SelectedIndex - 1 + numColors) % numColors;
            } else if (key === 'd') {
                p1SelectedIndex = (p1SelectedIndex + 1) % numColors;
            } else if (key === 's') {
                if (gameMode === 'multi' && p2Confirmed && p1SelectedIndex === p2SelectedIndex) {
                    // Can't confirm the same color as P2
                } else {
                    p1Confirmed = true;
                    player1Color = characterColors[p1SelectedIndex];
                }
            }
        }

        // Player 2 Controls (Multiplayer only)
        if (gameMode === 'multi' && !p2Confirmed) {
            if (key === 'arrowleft') {
                p2SelectedIndex = (p2SelectedIndex - 1 + numColors) % numColors;
                if (p1Confirmed && p2SelectedIndex === p1SelectedIndex) {
                    p2SelectedIndex = (p2SelectedIndex - 1 + numColors) % numColors; // Skip P1's color
                }
            } else if (key === 'arrowright') {
                p2SelectedIndex = (p2SelectedIndex + 1) % numColors;
                 if (p1Confirmed && p2SelectedIndex === p1SelectedIndex) {
                    p2SelectedIndex = (p2SelectedIndex + 1) % numColors; // Skip P1's color
                }
            } else if (key === 'arrowdown') {
                if (p1Confirmed && p1SelectedIndex === p2SelectedIndex) {
                    // Can't confirm the same color as P1
                } else {
                    p2Confirmed = true;
                    player2Color = characterColors[p2SelectedIndex];
                }
            }
        }
        
        // Start game if both confirmed in multi
        if (gameMode === 'multi' && p1Confirmed && p2Confirmed) {
             setTimeout(() => {
                gameState = 'countdown';
                startCountdown();
            }, 1000); // Short delay to show "Starting..."
        }
        return; // Prevent game controls from firing
    }

    if (gameState !== 'playing' || player.isStunned || player.health <= 0) return;
    // Player 1 controls
    switch (key) {
        case 'd': keys.d.pressed = true; break;
        case 'a': keys.a.pressed = true; break;
        case 'w': if (!player.isJumping) { player.velocityY = -player.jumpStrength; player.isJumping = true; } break;
        case 's': keys.s.pressed = true; break;
        case 'v': if (player.canAttack) { player.stats.normalAttacks++; player.isAttacking = true; player.canAttack = false; setTimeout(() => { player.isAttacking = false; }, player.attackDuration); setTimeout(() => { player.canAttack = true; }, player.attackCooldown + player.attackDuration); } break;
        case 'n': if (player.canAttack) { player.stats.kicks++; player.isKicking = true; player.canAttack = false; setTimeout(() => { player.isKicking = false; }, player.kickDuration); setTimeout(() => { player.canAttack = true; }, player.kickCooldown + player.kickDuration); } break;
        case 'b': if (player.comboHits >= 10) { player.stats.ultimateAttacks++; player.comboHits = 0; projectiles.push({ owner: 'player', x: player.x + player.width / 2, y: player.y + player.height / 2, radius: 25, velocityX: 12 * player.facingDirection, active: true, isUltimate: true }); } break;
    }

    // Player 2 controls
    if (keysP2[key] !== undefined) {
        keysP2[key].pressed = true;
    }
});

window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    // Player 1 controls
    switch (key) {
        case 'd': keys.d.pressed = false; break;
        case 'a': keys.a.pressed = false; break;
        case 's': keys.s.pressed = false; break;
    }

    // Player 2 controls
    if (keysP2[key] !== undefined) {
        keysP2[key].pressed = false;
    }
});

// --- Start Game ---
initClouds();
gameLoop();
