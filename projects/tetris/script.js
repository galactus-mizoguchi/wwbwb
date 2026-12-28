const canvas = document.getElementById('tetris');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

const scoreElement = document.getElementById('score');
const startBtn = document.getElementById('start-btn');

// 高解像度の画面でもぼやけないよう、canvasは表示サイズの2倍で描画する
ctx.scale(40, 40);
nextCtx.scale(40, 40);

// Game Constants
const COLS = 12;
const ROWS = 20;
const BLOCK_SIZE = 1; // Since we scaled the context

// Tetromino Colors
const COLORS = [
    null,
    '#FF0D72', // T - Magenta
    '#0DC2FF', // I - Cyan
    '#0DFF72', // S - Green
    '#F538FF', // Z - Purple (Actually Z receives Red usually, let's fix standard colors)
    '#FF8E0D', // L - Orange
    '#FFE138', // O - Yellow
    '#3877FF', // J - Blue
];

// Standard Tetris Colors adjustment if needed, but neon theme allows flexibility
// I=Cyan, J=Blue, L=Orange, O=Yellow, S=Green, T=Purple, Z=Red
const PIECES = [
    [ // T
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
    ],
    [ // I
        [0, 2, 0, 0],
        [0, 2, 0, 0],
        [0, 2, 0, 0],
        [0, 2, 0, 0],
    ],
    [ // S
        [0, 3, 3],
        [3, 3, 0],
        [0, 0, 0],
    ],
    [ // Z
        [4, 4, 0],
        [0, 4, 4],
        [0, 0, 0],
    ],
    [ // L
        [0, 5, 0],
        [0, 5, 0],
        [0, 5, 5],
    ],
    [ // O
        [6, 6],
        [6, 6],
    ],
    [ // J
        [0, 7, 0],
        [0, 7, 0],
        [7, 7, 0],
    ],
];

// Game State
let board = createMatrix(COLS, ROWS);
let player = {
    pos: { x: 0, y: 0 },
    matrix: null,
    score: 0,
    next: null,
};

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isPaused = false;
let isGameOver = false;
let animationId = null;

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function createPiece(type) {
    if (type === 'I') return PIECES[1];
    if (type === 'L') return PIECES[4];
    if (type === 'J') return PIECES[6];
    if (type === 'O') return PIECES[5];
    if (type === 'Z') return PIECES[3];
    if (type === 'S') return PIECES[2];
    if (type === 'T') return PIECES[0];
}

function getRandomPiece() {
    const pieces = 'ILJOTSZ';
    // 回転は配列を直接書き換えるため、定義元ではなくコピーを渡す
    return createPiece(pieces[pieces.length * Math.random() | 0]).map(row => [...row]);
}

function drawMatrix(matrix, offset, context = ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = COLORS[value];
                context.fillRect(x + offset.x, y + offset.y, 1, 1);

                // Add a slight bevel/border effect for better visibility
                context.lineWidth = 0.05;
                context.strokeStyle = 'rgba(0,0,0,0.5)';
                context.strokeRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawMatrix(board, { x: 0, y: 0 });
    if (player.matrix) {
        drawMatrix(player.matrix, player.pos);
    }

    if (isGameOver) {
        drawOverlay(['GAME', 'OVER']);
    } else if (isPaused) {
        drawOverlay(['PAUSE']);
    }
}

function drawOverlay(lines) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, COLS, ROWS);

    ctx.fillStyle = '#fff';
    ctx.font = '2px Arial'; // Scaled font size
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
        ctx.fillText(line, COLS / 2, 10 + i * 2.2);
    });
}

function drawNext() {
    nextCtx.fillStyle = '#1a1a23'; // Match sidebar bg
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (player.next) {
        // Center the piece in the next box
        const xOffset = (4 - player.next[0].length) / 2;
        const yOffset = (4 - player.next.length) / 2;
        drawMatrix(player.next, { x: xOffset, y: yOffset }, nextCtx);
    }
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [
                matrix[x][y],
                matrix[y][x],
            ] = [
                    matrix[y][x],
                    matrix[x][y],
                ];
        }
    }

    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
                (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

// 次のピースを出す前にラインを消す(消せる場面でゲームオーバーにしないため)
function lockPiece() {
    merge(board, player);
    arenaSweep();
    updateScore();
    playerReset();
}

function playerDrop() {
    player.pos.y++;
    if (collide(board, player)) {
        player.pos.y--;
        lockPiece();
    }
    dropCounter = 0;
}

function playerHardDrop() {
    while (!collide(board, player)) {
        player.pos.y++;
    }
    player.pos.y--; // Back up one step
    lockPiece();
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(board, player)) {
        player.pos.x -= dir;
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(board, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function playerReset() {
    if (player.next === null) {
        player.next = getRandomPiece();
    }
    player.matrix = player.next;
    player.next = getRandomPiece();
    player.pos.y = 0;
    player.pos.x = (board[0].length / 2 | 0) -
        (player.matrix[0].length / 2 | 0);

    drawNext();

    if (collide(board, player)) {
        isGameOver = true;
        cancelAnimationFrame(animationId);
        draw();
        startBtn.textContent = 'RESTART';
    }
}

function arenaSweep() {
    let rowCount = 1;
    outer: for (let y = board.length - 1; y >= 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }

        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y;

        player.score += rowCount * 10;
        rowCount *= 2;
    }
}

function updateScore() {
    scoreElement.innerText = player.score;
}

function update(time = 0) {
    if (isPaused || isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    // Prevent huge jumps (e.g. from tab switch or startup keying)
    if (deltaTime < 1000) {
        dropCounter += deltaTime;
    }

    if (dropCounter > dropInterval) {
        playerDrop();
    }

    draw();
    animationId = requestAnimationFrame(update);
}

// 経過時間を測り直してからループを始める(停止中の時間を落下に数えない)
function startLoop() {
    cancelAnimationFrame(animationId);
    lastTime = performance.now();
    dropCounter = 0;
    startBtn.textContent = 'PAUSE';
    update(lastTime);
}

function togglePause() {
    isPaused = !isPaused;
    if (isPaused) {
        cancelAnimationFrame(animationId);
        startBtn.textContent = 'RESUME';
        draw();
    } else {
        startLoop();
    }
}

function isPlaying() {
    return player.matrix !== null && !isPaused && !isGameOver;
}

const ACTIONS = {
    left: () => playerMove(-1),
    right: () => playerMove(1),
    down: playerDrop,
    rotate: () => playerRotate(1),
    rotateBack: () => playerRotate(-1),
    drop: playerHardDrop,
};

const KEY_ACTIONS = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowDown: 'down',
    ArrowUp: 'rotate',
    KeyW: 'rotate',
    KeyQ: 'rotateBack',
    Space: 'drop',
};

document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.code === 'KeyP') {
        if (player.matrix && !isGameOver && !event.repeat) togglePause();
        return;
    }

    const action = KEY_ACTIONS[event.code];
    if (!action || !isPlaying()) return;
    // Tabキーでボタンを選んでいるときのスペースは、ボタンの操作を優先する
    if (event.code === 'Space' && event.target === startBtn) return;

    event.preventDefault(); // ページのスクロールを防ぐ
    if (action === 'drop' && event.repeat) return;
    ACTIONS[action]();
});

// タッチ操作: 左右と下は押し続けると連続で動く
const REPEAT_DELAY = 220;
const REPEAT_INTERVAL = 60;

document.querySelectorAll('.touch-btn').forEach(button => {
    const { action } = button.dataset;
    const canRepeat = ['left', 'right', 'down'].includes(action);
    let repeatTimer = null;

    const stop = () => {
        clearTimeout(repeatTimer);
        button.classList.remove('is-pressed');
    };

    const step = delay => {
        if (!isPlaying()) return;
        const { matrix } = player;
        ACTIONS[action]();
        // ピースが着地したら止め、次のピースまで続けて動かさない
        if (canRepeat && player.matrix === matrix) {
            repeatTimer = setTimeout(() => step(REPEAT_INTERVAL), delay);
        }
    };

    button.addEventListener('pointerdown', event => {
        event.preventDefault();
        stop();
        button.setPointerCapture(event.pointerId);
        button.classList.add('is-pressed');
        step(REPEAT_DELAY);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => {
        button.addEventListener(type, stop);
    });
    button.addEventListener('contextmenu', event => event.preventDefault());
});

startBtn.addEventListener('click', event => {
    // クリック後もフォーカスが残ると、スペースキーで再びボタンが押されてしまう
    if (event.detail > 0) startBtn.blur();

    if (player.matrix && !isGameOver) {
        togglePause();
        return;
    }

    // First start or restart
    board = createMatrix(COLS, ROWS);
    player.score = 0;
    updateScore();
    isGameOver = false;
    playerReset();
    startLoop();
});

// 画面を離れたら自動で一時停止する
document.addEventListener('visibilitychange', () => {
    if (document.hidden && isPlaying()) togglePause();
});

// Initialize Score
updateScore();
