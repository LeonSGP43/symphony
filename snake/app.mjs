import { createGameEngine } from "./engine.mjs";

const GRID_SIZE = 20;
const STEP_MS = 130;
const BEST_SCORE_KEY = "snake-best-score";

const board = document.getElementById("board");
const scoreValue = document.getElementById("scoreValue");
const bestValue = document.getElementById("bestValue");
const statusText = document.getElementById("statusText");
const pauseButton = document.getElementById("pauseButton");
const restartButton = document.getElementById("restartButton");

const context = board.getContext("2d");
const engine = createGameEngine({ gridSize: GRID_SIZE });
let paused = false;
let timerHandle = null;
let bestScore = loadBestScore();

const keyboardDirections = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  a: "left",
  s: "down",
  d: "right",
  W: "up",
  A: "left",
  S: "down",
  D: "right",
};

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(value));
  } catch {
    // Ignore storage failures; gameplay should continue even in private mode.
  }
}

function updateStatus(state) {
  scoreValue.textContent = String(state.score);

  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(bestScore);
  }
  bestValue.textContent = String(bestScore);

  if (state.gameOver && state.won) {
    statusText.textContent = "你赢了！棋盘已满，点击 Restart 再来一局。";
  } else if (state.gameOver) {
    statusText.textContent = "Game over. 点击 Restart 继续。";
  } else if (paused) {
    statusText.textContent = "Paused. 按方向键或 Resume 继续。";
  } else {
    statusText.textContent = "进行中：方向键 / WASD 控制移动。";
  }
}

function drawBackground(cellSize) {
  context.fillStyle = "#0f1b2d";
  context.fillRect(0, 0, board.width, board.height);

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const isDark = (x + y) % 2 === 0;
      context.fillStyle = isDark ? "#13233a" : "#112035";
      context.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }
}

function drawFood(cellSize, food) {
  if (!food) {
    return;
  }

  const inset = Math.max(2, cellSize * 0.12);
  context.fillStyle = "#f97316";
  context.fillRect(
    food.x * cellSize + inset,
    food.y * cellSize + inset,
    cellSize - inset * 2,
    cellSize - inset * 2,
  );
}

function drawSnake(cellSize, snake) {
  snake.forEach((segment, index) => {
    const inset = index === 0 ? Math.max(1, cellSize * 0.08) : Math.max(2, cellSize * 0.12);
    context.fillStyle = index === 0 ? "#14b8a6" : "#2dd4bf";
    context.fillRect(
      segment.x * cellSize + inset,
      segment.y * cellSize + inset,
      cellSize - inset * 2,
      cellSize - inset * 2,
    );
  });
}

function drawOverlay(state) {
  if (!state.gameOver) {
    return;
  }

  context.fillStyle = "rgba(2, 8, 23, 0.72)";
  context.fillRect(0, 0, board.width, board.height);

  context.fillStyle = "#f8fafc";
  context.font = "bold 34px 'Avenir Next', 'Trebuchet MS', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(state.won ? "YOU WIN" : "GAME OVER", board.width / 2, board.height / 2 - 14);

  context.font = "18px 'Avenir Next', 'Trebuchet MS', sans-serif";
  context.fillStyle = "#cbd5e1";
  context.fillText("Press Restart to play again", board.width / 2, board.height / 2 + 26);
}

function render() {
  const state = engine.getState();
  const cellSize = board.width / GRID_SIZE;

  drawBackground(cellSize);
  drawFood(cellSize, state.food);
  drawSnake(cellSize, state.snake);
  drawOverlay(state);
  updateStatus(state);
}

function tick() {
  const state = engine.tick();
  render();

  if (state.gameOver && timerHandle) {
    window.clearInterval(timerHandle);
    timerHandle = null;
    pauseButton.textContent = "Resume";
  }
}

function startLoop() {
  if (timerHandle) {
    return;
  }
  timerHandle = window.setInterval(() => {
    if (!paused) {
      tick();
    }
  }, STEP_MS);
}

function togglePause() {
  const state = engine.getState();
  if (state.gameOver) {
    return;
  }

  paused = !paused;
  pauseButton.textContent = paused ? "Resume" : "Pause";
  render();
}

function restart() {
  paused = false;
  pauseButton.textContent = "Pause";
  engine.reset();
  render();
  startLoop();
}

window.addEventListener("keydown", (event) => {
  const direction = keyboardDirections[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  if (paused) {
    paused = false;
    pauseButton.textContent = "Pause";
  }

  engine.setDirection(direction);
  if (!timerHandle) {
    startLoop();
  }
});

pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restart);

bestValue.textContent = String(bestScore);
render();
startLoop();
