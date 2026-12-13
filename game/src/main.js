// Main entry point and game loop
import { CANVAS_SIZE, UI_HEIGHT, SCREEN, PHASE, STEP, MAX_FRAME, BEST_KEY } from './config.js';
import { ACTION_CONFIRM, ACTION_CANCEL, ACTION_PAUSE } from './input.js';
import { createRandom } from './rng.js';
import { GameState } from './game.js';
import { UIRenderer } from './ui.js';
import { createInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

// Canvas setup for high DPI
const dpr = window.devicePixelRatio || 1;
const width = CANVAS_SIZE + 280;
const height = CANVAS_SIZE + UI_HEIGHT;
canvas.width = width * dpr;
canvas.height = height * dpr;
canvas.style.width = width + 'px';
canvas.style.height = height + 'px';
const ctx = canvas.getContext('2d');
ctx.scale(dpr, dpr);

const gameState = new GameState(seed, shot);
const renderer = new UIRenderer(canvas);
const input = createInput(canvas);

let last = performance.now();
let accumulator = 0;
let shotReady = false;

function announce(message) {
  statusEl.textContent = message;
}

function readBest() {
  try {
    return Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch { return 0; }
}

function saveBest(value) {
  try { localStorage.setItem(BEST_KEY, String(value)); } catch {}
}

function runShot(name) {
  // Staging is done in GameState constructor
  let painted = 0;
  function paint() {
    draw();
    painted++;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  // Draw grid
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const terrain = gameState.grid.getTerrain(x, y);
      const selected = gameState.selectedUnit && gameState.selectedUnit.x === x && gameState.selectedUnit.y === y;
      const inMoveRange = gameState.moveRange && gameState.moveRange.has(`${x},${y}`);
      const inAttackRange = gameState.attackRange && gameState.attackRange.some(t => t.x === x && t.y === y);
      const isTarget = gameState.targetUnit && gameState.targetUnit.x === x && gameState.targetUnit.y === y;

      renderer.drawTerrain(x, y, terrain, selected, inAttackRange, inMoveRange, isTarget);
    }
  }

  // Draw move range overlay
  if (gameState.moveRange && gameState.phase === PHASE.MOVE) {
    renderer.drawMoveRange(gameState.moveRange, gameState.currentPath);
  }

  // Draw attack range overlay
  if (gameState.attackRange && gameState.phase === PHASE.ATTACK) {
    renderer.drawAttackRange(gameState.grid, gameState.selectedUnit);
  }

  // Draw path preview
  if (gameState.currentPath) {
    renderer.drawPath(gameState.currentPath, gameState.selectedUnit);
  }

  // Draw units
  for (const unit of gameState.grid.getAllUnits()) {
    const px = unit.x * 64;
    const py = unit.y * 64;
    const alpha = (unit.hasActed && unit.team === 'player') ? 0.5 : 1;
    renderer.drawUnit(unit, px, py, alpha, unit === gameState.selectedUnit);
  }

  // Draw damage numbers
  renderer.updateDamageNumbers();
  renderer.drawDamageNumbers();

  // Show last damage
  if (gameState.lastDamage) {
    renderer.addDamageNumber(
      gameState.lastDamage.x,
      gameState.lastDamage.y,
      gameState.lastDamage.damage,
      gameState.lastDamage.isCrit
    );
    gameState.lastDamage = null;
  }

  // Draw side panel
  const hoverTile = input.getMouseGridPos(64);
  renderer.drawSidePanel(gameState, gameState.selectedUnit, hoverTile);

  // Draw screen overlay
  if (gameState.screen !== SCREEN.PLAY) {
    renderer.drawScreen(gameState.screen, gameState);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;

  const actions = input.takeActions();

  if (gameState.screen === SCREEN.TITLE) {
    if (actions & (ACTION_CONFIRM | ACTION_CANCEL | ACTION_PAUSE)) {
      gameState.screen = SCREEN.PLAY;
      announce('Your turn. Select a unit.');
    }
  } else if (gameState.screen === SCREEN.PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      gameState.screen = SCREEN.PLAY;
      announce('Resumed.');
    }
  } else if (gameState.screen === SCREEN.VICTORY || gameState.screen === SCREEN.DEFEAT) {
    if (actions & ACTION_CONFIRM) {
      gameState.reset();
      gameState.screen = SCREEN.TITLE;
      announce('Iron Tactics. Press Space to start.');
    }
  } else if (gameState.screen === SCREEN.PLAY) {
    gameState.handleAction(actions, hoverTile);

    // Process enemy turns automatically
    while (gameState.screen === SCREEN.PLAY) {
      const current = gameState.getCurrentUnit();
      if (!current || current.team !== 'player') {
        gameState.processEnemyTurn();
      } else {
        break;
      }
    }
  }

  draw();
}

// Handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState.screen === SCREEN.PLAY) {
    gameState.screen = SCREEN.PAUSED;
    announce('Paused.');
  }
});

// Screenshot mode
if (shot) {
  runShot(shot);
} else {
  announce('Iron Tactics. Press Space or Click to start.');
  requestAnimationFrame(frame);
}