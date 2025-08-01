const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- הגדרות עבור Sprite Sheets וטעינת תמונות ---
const SPRITE_FRAME_WIDTH = 54;
const SPRITE_FRAME_HEIGHT = 32;
const SPRITE_TOTAL_FRAMES = 4;
let currentFrame = 0;
const animationSpeed = 10;

const JUMP_IMAGE_WIDTH = 31;
const JUMP_IMAGE_HEIGHT = 44;

const DUCK_IMAGE_WIDTH = 30;
const DUCK_IMAGE_HEIGHT = 58;

const playerRunSpriteSheet = new Image();
playerRunSpriteSheet.src = 'images/pikachu_run_sheet.png';

const playerJumpImage = new Image();
playerJumpImage.src = 'images/pikachu_jump.png';

const playerDuckImage = new Image();
playerDuckImage.src = 'images/pikachu_duck.png';

const groundImage = new Image();
groundImage.src = 'images/ground_tile.png';

const obstacleImages = [];
const obstacleImagePaths = [
    'images/obstical/170px-Pokémon_Mewtwo_art.png',
    'images/obstical/9.png',
    'images/obstical/bal.png',
    'images/obstical/binacle.jpg',
    'images/obstical/dugtrio-alolan.jpg',
    'images/obstical/evez.png',
    'images/obstical/pokepok.jpeg',
    'images/obstical/solgaleo.png',
    'images/obstical/צריזארד.png'
];

let imagesLoadedCount = 0;
const totalImagesToLoad = obstacleImagePaths.length + 4;

function imageLoaded() {
    imagesLoadedCount++;
    console.log(`Loaded ${imagesLoadedCount}/${totalImagesToLoad} images`);
    if (imagesLoadedCount === totalImagesToLoad) {
        console.log("All images loaded, starting game loop.");
        gameLoop();
    }
}

playerRunSpriteSheet.onload = imageLoaded;
playerJumpImage.onload = imageLoaded;
playerDuckImage.onload = imageLoaded;
groundImage.onload = imageLoaded;

obstacleImagePaths.forEach(path => {
    const img = new Image();
    img.src = path;
    img.onload = imageLoaded;
    obstacleImages.push(img);
});

let player = {
    x: 100,
    y: 0,
    w: SPRITE_FRAME_WIDTH,
    h: SPRITE_FRAME_HEIGHT,
    vy: 0,
    jumping: false,
    ducking: false
};

const gravity = 1;
const groundHeightValue = 50;
const groundY = canvas.height - groundHeightValue;

player.y = groundY;

let obstacles = [];
let frame = 0;
let gameOver = false;
let win = false;
let startTime = null;
const finishLineX = 8000;

let groundX = 0;
const gameSpeed = 5;
const groundTileWidth = 1000;

function drawPlayer() {
    let imageToDraw;
    let currentSpriteFrameX = 0;
    let currentSpriteFrameY = 0;
    let sourceWidth;
    let sourceHeight;
    let drawWidth;
    let drawHeight;

    if (gameOver) return;

    if (player.ducking) {
        imageToDraw = playerDuckImage;
        sourceWidth = DUCK_IMAGE_WIDTH;
        sourceHeight = DUCK_IMAGE_HEIGHT;
        drawWidth = DUCK_IMAGE_WIDTH;
        drawHeight = DUCK_IMAGE_HEIGHT;
        player.h = 20;
        player.y = groundY + (DUCK_IMAGE_HEIGHT - player.h) - 10;
    } else if (player.jumping) {
        imageToDraw = playerJumpImage;
        sourceWidth = JUMP_IMAGE_WIDTH;
        sourceHeight = JUMP_IMAGE_HEIGHT;
        drawWidth = JUMP_IMAGE_WIDTH;
        drawHeight = JUMP_IMAGE_HEIGHT;
        player.h = JUMP_IMAGE_HEIGHT;
    } else {
        imageToDraw = playerRunSpriteSheet;
        currentSpriteFrameX = currentFrame * SPRITE_FRAME_WIDTH;
        sourceWidth = SPRITE_FRAME_WIDTH;
        sourceHeight = SPRITE_FRAME_HEIGHT;
        drawWidth = SPRITE_FRAME_WIDTH;
        drawHeight = SPRITE_FRAME_HEIGHT;
        player.h = SPRITE_FRAME_HEIGHT;
        player.y = groundY;
    }

    if (!imageToDraw.complete) {
        ctx.fillStyle = player.ducking ? 'purple' : (player.jumping ? 'orange' : 'yellow');
        const fallbackHeight = player.h;
        const fallbackWidth = player.ducking ? DUCK_IMAGE_WIDTH : (player.jumping ? JUMP_IMAGE_WIDTH : SPRITE_FRAME_WIDTH);
        ctx.fillRect(player.x, player.y - fallbackHeight, fallbackWidth, fallbackHeight);
        return;
    }

    const displayY = player.y - drawHeight;

    ctx.drawImage(
        imageToDraw,
        currentSpriteFrameX,
        currentSpriteFrameY,
        sourceWidth,
        sourceHeight,
        player.x,
        displayY,
        drawWidth,
        drawHeight
    );

    if (!player.ducking && !player.jumping && frame % animationSpeed === 0) {
        currentFrame = (currentFrame + 1) % SPRITE_TOTAL_FRAMES;
    }
}

function drawGround() {
    if (!groundImage.complete) return;
    ctx.drawImage(groundImage, groundX, groundY, groundTileWidth, canvas.height - groundY);
    ctx.drawImage(groundImage, groundX + groundTileWidth, groundY, groundTileWidth, canvas.height - groundY);
}

function drawObstacles() {
    obstacles.forEach(ob => {
        if (ob.image && ob.image.complete) {
            ctx.drawImage(ob.image, ob.x, ob.y - ob.h, ob.w, ob.h);
        } else {
            ctx.fillStyle = 'brown';
            ctx.fillRect(ob.x, ob.y - ob.h, ob.w, ob.h);
        }
    });
}

function updateObstacles() {
    if (frame % 120 === 0 && !win && obstacleImages.length > 0) {
        const type = Math.random() < 0.5 ? 'ground' : 'air';
        const h = type === 'ground' ? 40 : 30;
        const y = type === 'ground' ? groundY : groundY - 50;
        const randomObstacleImage = obstacleImages[Math.floor(Math.random() * obstacleImages.length)];
        obstacles.push({
            x: canvas.width + Math.random() * 400,
            y: y,
            w: 40,
            h: h,
            type: type,
            image: randomObstacleImage
        });
    }

    obstacles.forEach(ob => ob.x -= gameSpeed);
    obstacles = obstacles.filter(ob => ob.x + ob.w > 0);
}

function checkCollision() {
    obstacles.forEach(ob => {
        let playerCurrentDrawHeight;
        let playerCurrentDrawWidth;

        if (player.ducking) {
            playerCurrentDrawHeight = player.h;
            playerCurrentDrawWidth = DUCK_IMAGE_WIDTH;
        } else if (player.jumping) {
            playerCurrentDrawHeight = JUMP_IMAGE_HEIGHT;
            playerCurrentDrawWidth = JUMP_IMAGE_WIDTH;
        } else {
            playerCurrentDrawHeight = SPRITE_FRAME_HEIGHT;
            playerCurrentDrawWidth = SPRITE_FRAME_WIDTH;
        }

        const playerTop = player.y - playerCurrentDrawHeight;
        const playerBottom = player.y;
        const playerRight = player.x + playerCurrentDrawWidth;
        const playerLeft = player.x;

        const obstacleTop = ob.y - ob.h;
        const obstacleBottom = ob.y;
        const obstacleRight = ob.x + ob.w;
        const obstacleLeft = ob.x;

        const collision =
            playerRight > obstacleLeft &&
            playerLeft < obstacleRight &&
            playerBottom > obstacleTop &&
            playerTop < obstacleBottom;

        if (collision) {
            gameOver = true;
            alert('💥 Game Over!');
            document.location.reload();
        }
    });
}

function drawScore() {
    if (!startTime) return;
    const now = Date.now();
    const seconds = Math.floor((now - startTime) / 1000);
    ctx.fillStyle = 'black';
    ctx.font = '20px Arial';
    ctx.fillText(`⏱ זמן: ${seconds} שניות`, 20, 30);
}

function drawFinishLine() {
    const currentFinishLineX = finishLineX - (frame * gameSpeed);
    if (currentFinishLineX < canvas.width + 100 && currentFinishLineX > -100) {
        ctx.fillStyle = 'blue';
        ctx.fillRect(currentFinishLineX, 0, 10, canvas.height);
        ctx.fillText('🏠 בית', currentFinishLineX - 30, 50);
    }
}

function checkWin() {
    const currentFinishLineX = finishLineX - (frame * gameSpeed);
    if (currentFinishLineX <= player.x && !win) {
        win = true;
        alert('🎉 ניצחת! כל הכבוד!');
        document.location.reload();
    }
}

function gameLoop() {
    if (gameOver || win) return;
    if (!startTime) startTime = Date.now();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    groundX -= gameSpeed;
    if (groundX <= -groundTileWidth) {
        groundX = 0;
    }
    drawGround();

    if (player.jumping) {
        player.y += player.vy;
        player.vy += gravity;
        if (player.y >= groundY) {
            player.y = groundY;
            player.jumping = false;
        }
    }

    drawPlayer();
    updateObstacles();
    drawObstacles();
    checkCollision();
    drawScore();
    drawFinishLine();
    checkWin();

    frame++;
    requestAnimationFrame(gameLoop);
}

// פונקציות השליטה
function jump() {
    if (!player.jumping && !gameOver) {
        player.vy = -15;
        player.jumping = true;
        player.ducking = false;
    }
}

function duck() {
    if (!player.jumping && !gameOver) {
        player.ducking = true;
    }
}

// הוספת האזנה לכפתורים של המובייל
const jumpButton = document.getElementById('jumpButton');
const duckButton = document.getElementById('duckButton');

if (jumpButton) {
    jumpButton.addEventListener('click', jump);
    jumpButton.addEventListener('touchstart', (e) => {
        e.preventDefault();
        jump();
    });
}

if (duckButton) {
    duckButton.addEventListener('mousedown', duck);
    duckButton.addEventListener('touchstart', (e) => {
        e.preventDefault();
        duck();
    });
    duckButton.addEventListener('mouseup', () => player.ducking = false);
    duckButton.addEventListener('touchend', () => player.ducking = false);
}

// האזנה לאירועי מקלדת (למחשב)
document.addEventListener('keydown', (e) => {
    if (gameOver) return;
    switch (e.code) {
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
            jump();
            break;
        case 'ArrowDown':
        case 'KeyS':
            if (!player.jumping) {
                player.ducking = true;
            }
            break;
    }
});

document.addEventListener('keyup', (e) => {
    if (gameOver) return;
    switch (e.code) {
        case 'ArrowDown':
        case 'KeyS':
            player.ducking = false;
            break;
    }
});