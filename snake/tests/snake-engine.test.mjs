import assert from "node:assert/strict";
import test from "node:test";

import { DIRECTIONS, createGameEngine } from "../engine.mjs";

function hasPoint(list, target) {
  return list.some((point) => point.x === target.x && point.y === target.y);
}

test("initial state has snake, score 0, and food off-body", () => {
  const game = createGameEngine({ gridSize: 12, random: () => 0 });
  const state = game.getState();

  assert.equal(state.snake.length, 3);
  assert.equal(state.score, 0);
  assert.equal(state.gameOver, false);
  assert.ok(state.food);
  assert.equal(hasPoint(state.snake, state.food), false);
});

test("engine rejects immediate reverse direction", () => {
  const game = createGameEngine({ gridSize: 12, initialFood: { x: 0, y: 0 } });
  const before = game.getState();

  const accepted = game.setDirection("left");
  assert.equal(accepted, false);

  const after = game.tick();
  assert.deepEqual(after.snake[0], { x: before.snake[0].x + 1, y: before.snake[0].y });
});

test("eating food increases score and snake length", () => {
  const game = createGameEngine({
    gridSize: 12,
    initialFood: { x: 7, y: 6 },
    random: () => 0,
  });

  const before = game.getState();
  const after = game.tick();

  assert.equal(after.score, 1);
  assert.equal(after.snake.length, before.snake.length + 1);
  assert.equal(after.gameOver, false);
});

test("wall collision ends the game", () => {
  const game = createGameEngine({
    gridSize: 8,
    initialSnake: [
      { x: 7, y: 4 },
      { x: 6, y: 4 },
      { x: 5, y: 4 },
    ],
    initialDirection: DIRECTIONS.right,
    initialFood: { x: 0, y: 0 },
  });

  const after = game.tick();
  assert.equal(after.gameOver, true);
  assert.equal(after.won, false);
});

test("self-collision ends the game", () => {
  const game = createGameEngine({
    gridSize: 8,
    initialSnake: [
      { x: 3, y: 2 },
      { x: 3, y: 3 },
      { x: 2, y: 3 },
      { x: 2, y: 2 },
      { x: 2, y: 1 },
    ],
    initialDirection: DIRECTIONS.left,
    initialFood: { x: 7, y: 7 },
  });

  const after = game.tick();
  assert.equal(after.gameOver, true);
  assert.equal(after.won, false);
});

test("reset returns to a fresh state", () => {
  const game = createGameEngine({ gridSize: 12, initialFood: { x: 7, y: 6 } });
  game.tick();

  const resetState = game.reset({ initialFood: { x: 0, y: 0 } });
  assert.equal(resetState.score, 0);
  assert.equal(resetState.snake.length, 3);
  assert.deepEqual(resetState.food, { x: 0, y: 0 });
  assert.equal(resetState.gameOver, false);
});
