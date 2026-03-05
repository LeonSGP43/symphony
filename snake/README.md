# Snake Lab

A lightweight frontend snake game built with plain HTML/CSS/JS modules.

## Run locally

```bash
cd snake
python3 -m http.server 4173
```

Then open `http://localhost:4173` in a browser.

## Controls

- Arrow keys or `W/A/S/D`: steer the snake
- `Pause`: pause/resume the loop
- `Restart`: reset the game state

## Quick validation

```bash
node --test snake/tests/snake-engine.test.mjs
```
