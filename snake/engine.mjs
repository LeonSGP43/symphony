export const DIRECTIONS = Object.freeze({
  up: Object.freeze({ x: 0, y: -1 }),
  down: Object.freeze({ x: 0, y: 1 }),
  left: Object.freeze({ x: -1, y: 0 }),
  right: Object.freeze({ x: 1, y: 0 }),
});

const DEFAULT_GRID_SIZE = 20;

function clonePoint(point) {
  return { x: point.x, y: point.y };
}

function samePoint(a, b) {
  return a.x === b.x && a.y === b.y;
}

function isOpposite(a, b) {
  return a.x + b.x === 0 && a.y + b.y === 0;
}

function createDefaultSnake(gridSize) {
  const middle = Math.floor(gridSize / 2);
  return [
    { x: middle, y: middle },
    { x: middle - 1, y: middle },
    { x: middle - 2, y: middle },
  ];
}

function normalizeDirection(input) {
  if (typeof input === "string") {
    const fromName = DIRECTIONS[input.toLowerCase()];
    if (!fromName) {
      throw new Error(`Unknown direction: ${input}`);
    }
    return clonePoint(fromName);
  }

  if (!input || typeof input.x !== "number" || typeof input.y !== "number") {
    throw new Error("Direction must be a known name or an {x, y} object");
  }

  const vector = { x: Math.sign(input.x), y: Math.sign(input.y) };
  const axisCount = Number(vector.x !== 0) + Number(vector.y !== 0);
  if (axisCount !== 1) {
    throw new Error("Direction must move along exactly one axis");
  }

  return vector;
}

function normalizeSnake(inputSnake, gridSize) {
  const snake = (inputSnake && inputSnake.length > 0) ? inputSnake : createDefaultSnake(gridSize);
  return snake.map((segment) => ({ x: segment.x, y: segment.y }));
}

function randomCell(gridSize, snake, randomSource) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const candidates = [];

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) {
        candidates.push({ x, y });
      }
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  const randomValue = randomSource();
  const index = Math.floor(randomValue * candidates.length) % candidates.length;
  return candidates[index];
}

function inBounds(point, gridSize) {
  return point.x >= 0 && point.y >= 0 && point.x < gridSize && point.y < gridSize;
}

export function createGameEngine(options = {}) {
  const gridSize = Number.isInteger(options.gridSize) && options.gridSize >= 8
    ? options.gridSize
    : DEFAULT_GRID_SIZE;
  const randomSource = typeof options.random === "function" ? options.random : Math.random;

  const baseConfig = {
    initialSnake: normalizeSnake(options.initialSnake, gridSize),
    initialDirection: normalizeDirection(options.initialDirection || DIRECTIONS.right),
    initialFood: options.initialFood ? clonePoint(options.initialFood) : null,
  };

  let snake = [];
  let direction = clonePoint(baseConfig.initialDirection);
  let queuedDirection = clonePoint(baseConfig.initialDirection);
  let food = null;
  let score = 0;
  let gameOver = false;
  let won = false;

  function spawnFood() {
    return randomCell(gridSize, snake, randomSource);
  }

  function initialize(overrides = {}) {
    const sourceSnake = overrides.initialSnake
      ? normalizeSnake(overrides.initialSnake, gridSize)
      : normalizeSnake(baseConfig.initialSnake, gridSize);

    snake = sourceSnake;
    direction = normalizeDirection(overrides.initialDirection || baseConfig.initialDirection);
    queuedDirection = clonePoint(direction);
    score = 0;
    gameOver = false;
    won = false;

    const explicitFood = overrides.initialFood || baseConfig.initialFood;
    food = explicitFood ? clonePoint(explicitFood) : spawnFood();

    if (food && snake.some((segment) => samePoint(segment, food))) {
      food = spawnFood();
    }

    if (!food) {
      won = true;
      gameOver = true;
    }
  }

  function snapshot() {
    return {
      gridSize,
      snake: snake.map((segment) => clonePoint(segment)),
      direction: clonePoint(direction),
      food: food ? clonePoint(food) : null,
      score,
      gameOver,
      won,
    };
  }

  function setDirection(nextDirection) {
    if (gameOver) {
      return false;
    }

    const normalized = normalizeDirection(nextDirection);
    if (isOpposite(normalized, direction)) {
      return false;
    }

    queuedDirection = normalized;
    return true;
  }

  function tick() {
    if (gameOver) {
      return snapshot();
    }

    if (!isOpposite(queuedDirection, direction)) {
      direction = clonePoint(queuedDirection);
    }

    const nextHead = {
      x: snake[0].x + direction.x,
      y: snake[0].y + direction.y,
    };

    if (!inBounds(nextHead, gridSize)) {
      gameOver = true;
      return snapshot();
    }

    const ateFood = food ? samePoint(nextHead, food) : false;
    const collisionBody = ateFood ? snake : snake.slice(0, snake.length - 1);
    if (collisionBody.some((segment) => samePoint(segment, nextHead))) {
      gameOver = true;
      return snapshot();
    }

    snake = [nextHead, ...snake];

    if (ateFood) {
      score += 1;
      food = spawnFood();
      if (!food) {
        won = true;
        gameOver = true;
      }
    } else {
      snake.pop();
    }

    return snapshot();
  }

  function reset(overrides = {}) {
    initialize(overrides);
    return snapshot();
  }

  initialize();

  return {
    getState: snapshot,
    reset,
    setDirection,
    tick,
  };
}
