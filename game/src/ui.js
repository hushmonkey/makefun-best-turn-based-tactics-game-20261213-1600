// UI rendering: unit sprites, terrain, effects, UI panels
import { CELL_SIZE, GRID_SIZE, CANVAS_SIZE, UI_HEIGHT, TERRAIN, TERRAIN_COLORS, UNIT_CLASSES, PHASE, SCREEN } from './config.js';

export class UIRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.animations = [];
    this.damageNumbers = [];
  }

  // Draw terrain tile
  drawTerrain(x, y, terrainType, selected = false, inRange = false, inMoveRange = false, isTarget = false) {
    const px = x * CELL_SIZE;
    const py = y * CELL_SIZE;

    // Base terrain
    this.ctx.fillStyle = TERRAIN_COLORS[terrainType];
    this.ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

    // Terrain detail patterns
    this.ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(px + 0.5, py + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);

    if (terrainType === TERRAIN.FOREST) {
      this.drawForest(px, py);
    } else if (terrainType === TERRAIN.HILL) {
      this.drawHill(px, py);
    } else if (terrainType === TERRAIN.WATER) {
      this.drawWater(px, py);
    } else if (terrainType === TERRAIN.WALL) {
      this.drawWall(px, py);
    }

    // Highlights
    if (isTarget) {
      this.ctx.fillStyle = 'rgba(255, 60, 60, 0.4)';
      this.ctx.fillRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    } else if (inRange) {
      this.ctx.fillStyle = 'rgba(255, 100, 100, 0.25)';
      this.ctx.fillRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    } else if (inMoveRange) {
      this.ctx.fillStyle = 'rgba(100, 200, 255, 0.2)';
      this.ctx.fillRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    }

    if (selected) {
      this.ctx.strokeStyle = '#FFD700';
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }
  }

  drawForest(px, py) {
    this.ctx.fillStyle = '#1B5E20';
    for (let i = 0; i < 4; i++) {
      const tx = px + 8 + (i % 2) * 24;
      const ty = py + 8 + Math.floor(i / 2) * 24;
      this.ctx.beginPath();
      this.ctx.moveTo(tx + 16, ty);
      this.ctx.lineTo(tx + 32, ty + 24);
      this.ctx.lineTo(tx, ty + 24);
      this.ctx.closePath();
      this.ctx.fill();
    }
  }

  drawHill(px, py) {
    this.ctx.fillStyle = '#B87333';
    this.ctx.beginPath();
    this.ctx.ellipse(px + 32, py + 48, 28, 12, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#A0522D';
    this.ctx.beginPath();
    this.ctx.ellipse(px + 32, py + 52, 24, 8, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawWater(px, py) {
    this.ctx.fillStyle = '#5DADE2';
    this.ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
    this.ctx.strokeStyle = '#3498DB';
    this.ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const y = py + 12 + i * 16;
      this.ctx.beginPath();
      this.ctx.moveTo(px, y);
      this.ctx.bezierCurveTo(px + 16, y - 4, px + 48, y + 4, px + 64, y);
      this.ctx.stroke();
    }
  }

  drawWall(px, py) {
    this.ctx.fillStyle = '#4A4A4A';
    this.ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
    this.ctx.strokeStyle = '#2C2C2C';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        this.ctx.strokeRect(px + i * 16, py + j * 16, 16, 16);
      }
    }
  }

  // Draw unit sprite (procedural)
  drawUnit(unit, px, py, alpha = 1, selected = false) {
    this.ctx.globalAlpha = alpha;
    const cx = px + CELL_SIZE / 2;
    const cy = py + CELL_SIZE / 2;
    const r = CELL_SIZE / 2 - 6;

    // Team indicator ring
    this.ctx.strokeStyle = unit.team === 'player' ? '#4A90D9' : '#E74C3C';
    this.ctx.lineWidth = selected ? 4 : 2;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    this.ctx.stroke();

    // Unit body
    this.ctx.fillStyle = unit.color;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
    this.ctx.fill();

    // Class-specific details
    this.drawUnitClass(unit, cx, cy, r);

    // HP bar
    this.drawHPBar(unit, px, py - 10);

    // Action indicators
    if (unit.hasMoved) this.drawIcon(cx - 20, py + CELL_SIZE - 10, '⏭');
    if (unit.hasActed) this.drawIcon(cx + 10, py + CELL_SIZE - 10, '⚔');

    this.ctx.globalAlpha = 1;
  }

  drawUnitClass(unit, cx, cy, r) {
    this.ctx.fillStyle = 'rgba(255,255,255,0.9)';
    this.ctx.font = 'bold 20px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    const symbols = {
      knight: '♞',
      archer: '🏹',
      mage: '🔮',
      rogue: '🗡',
      goblin: '👺',
      orc: '👹',
      shaman: '🎭',
      troll: '🧌',
      necromancer: '💀',
    };
    this.ctx.fillText(symbols[unit.type] || '?', cx, cy + 2);
  }

  drawHPBar(unit, x, y) {
    const w = CELL_SIZE - 4;
    const h = 5;
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(x + 2, y, w, h);
    const pct = unit.hp / unit.maxHp;
    this.ctx.fillStyle = pct > 0.5 ? '#2ECC71' : pct > 0.25 ? '#F39C12' : '#E74C3C';
    this.ctx.fillRect(x + 2, y, w * pct, h);
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x + 2, y, w, h);
  }

  drawIcon(x, y, text) {
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '12px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(text, x, y);
  }

  // Draw attack range overlay
  drawAttackRange(grid, unit) {
    const range = unit.range;
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; y++) {
        const dist = Math.abs(unit.x - x) + Math.abs(unit.y - y);
        if (dist > 0 && dist <= range && grid.hasLineOfSight(unit.x, unit.y, x, y)) {
          const px = x * CELL_SIZE;
          const py = y * CELL_SIZE;
          this.ctx.fillStyle = 'rgba(255, 80, 80, 0.3)';
          this.ctx.fillRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
          // Crosshair
          this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.6)';
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.moveTo(px + 8, py + CELL_SIZE / 2);
          this.ctx.lineTo(px + CELL_SIZE - 8, py + CELL_SIZE / 2);
          this.ctx.moveTo(px + CELL_SIZE / 2, py + 8);
          this.ctx.lineTo(px + CELL_SIZE / 2, py + CELL_SIZE - 8);
          this.ctx.stroke();
        }
      }
    }
  }

  // Draw move range overlay
  drawMoveRange(moveRange, currentPath = null) {
    for (const [key, { dist }] of moveRange) {
      if (dist === 0) continue;
      const [x, y] = key.split(',').map(Number);
      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;
      // Check if on current path
      const onPath = currentPath && currentPath.some(p => p.x === x && p.y === y);
      this.ctx.fillStyle = onPath ? 'rgba(255, 215, 0, 0.4)' : 'rgba(74, 144, 217, 0.25)';
      this.ctx.fillRect(px + 4, py + 4, CELL_SIZE - 8, CELL_SIZE - 8);
      // Movement cost indicator
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '10px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(dist.toString(), px + CELL_SIZE / 2, py + CELL_SIZE / 2 + 3);
    }
  }

  // Draw path preview
  drawPath(path, unit) {
    if (!path || path.length < 2) return;
    this.ctx.strokeStyle = '#FFD700';
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(unit.x * CELL_SIZE + CELL_SIZE / 2, unit.y * CELL_SIZE + CELL_SIZE / 2);
    for (const p of path) {
      this.ctx.lineTo(p.x * CELL_SIZE + CELL_SIZE / 2, p.y * CELL_SIZE + CELL_SIZE / 2);
    }
    this.ctx.stroke();

    // Arrow at end
    const last = path[path.length - 1];
    const prev = path[path.length - 2] || unit;
    const dx = (last.x - prev.x) * CELL_SIZE;
    const dy = (last.y - prev.y) * CELL_SIZE;
    const angle = Math.atan2(dy, dx);
    const cx = last.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = last.y * CELL_SIZE + CELL_SIZE / 2;
    this.ctx.fillStyle = '#FFD700';
    this.ctx.beginPath();
    this.ctx.moveTo(cx + Math.cos(angle) * 16, cy + Math.sin(angle) * 16);
    this.ctx.lineTo(cx + Math.cos(angle - 2.5) * 12, cy + Math.sin(angle - 2.5) * 12);
    this.ctx.lineTo(cx + Math.cos(angle + 2.5) * 12, cy + Math.sin(angle + 2.5) * 12);
    this.ctx.fill();
  }

  // Damage numbers animation
  addDamageNumber(x, y, damage, isCrit, isHeal = false) {
    this.damageNumbers.push({
      x: x * CELL_SIZE + CELL_SIZE / 2,
      y: y * CELL_SIZE + CELL_SIZE / 2,
      text: (isHeal ? '+' : '-') + damage,
      color: isHeal ? '#2ECC71' : isCrit ? '#FFD700' : '#E74C3C',
      life: 60,
      vy: -1,
      scale: isCrit ? 1.5 : 1,
    });
  }

  updateDamageNumbers() {
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.y += d.vy;
      d.life--;
      if (d.life <= 0) this.damageNumbers.splice(i, 1);
    }
  }

  drawDamageNumbers() {
    for (const d of this.damageNumbers) {
      this.ctx.globalAlpha = d.life / 60;
      this.ctx.fillStyle = d.color;
      this.ctx.font = `bold ${Math.round(18 * d.scale)}px Arial`;
      this.ctx.textAlign = 'center';
      this.ctx.strokeStyle = '#000';
      this.ctx.lineWidth = 3;
      this.ctx.strokeText(d.text, d.x, d.y);
      this.ctx.fillText(d.text, d.x, d.y);
    }
    this.ctx.globalAlpha = 1;
  }

  // UI Panels
  drawSidePanel(gameState, selectedUnit, hoverTile) {
    const panelX = CANVAS_SIZE;
    const panelW = 280;
    const h = CANVAS_SIZE + UI_HEIGHT;

    // Panel background
    this.ctx.fillStyle = '#1A1A2E';
    this.ctx.fillRect(panelX, 0, panelW, h);
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(panelX, 0);
    this.ctx.lineTo(panelX, h);
    this.ctx.stroke();

    let y = 20;
    // Turn info
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = 'bold 16px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`${gameState.turn} Turn`, panelX + 15, y);
    y += 25;

    // Current unit
    if (gameState.phase === PHASE.SELECT || gameState.phase === PHASE.MOVE || gameState.phase === PHASE.ATTACK) {
      const current = gameState.getCurrentUnit();
      if (current) {
        this.ctx.fillStyle = current.team === 'player' ? '#4A90D9' : '#E74C3C';
        this.ctx.fillText(`${current.name} (${current.team})`, panelX + 15, y);
        y += 22;
        this.ctx.fillStyle = '#CCC';
        this.ctx.font = '13px Arial';
        this.ctx.fillText(`HP: ${current.hp}/${current.maxHp}`, panelX + 15, y); y += 18;
        this.ctx.fillText(`Move: ${current.move} | Range: ${current.range}`, panelX + 15, y); y += 18;
        this.ctx.fillText(`Atk: ${current.getEffectiveAtk()} | Def: ${current.getEffectiveDef()}`, panelX + 15, y); y += 18;
        if (current.abilities.length) {
          this.ctx.fillText(`Abilities: ${current.abilities.join(', ')}`, panelX + 15, y); y += 18;
        }
        y += 10;
      }
    }

    // Selected unit details
    if (selectedUnit) {
      this.ctx.fillStyle = '#FFD700';
      this.ctx.font = 'bold 14px Arial';
      this.ctx.fillText('SELECTED', panelX + 15, y); y += 22;
      this.ctx.fillStyle = '#CCC';
      this.ctx.font = '13px Arial';
      this.ctx.fillText(`${selectedUnit.name}`, panelX + 15, y); y += 18;
      this.ctx.fillText(`HP: ${selectedUnit.hp}/${selectedUnit.maxHp}`, panelX + 15, y); y += 18;
      this.ctx.fillText(`Atk: ${selectedUnit.getEffectiveAtk()} | Def: ${selectedUnit.getEffectiveDef()}`, panelX + 15, y); y += 18;
      if (selectedUnit.abilities.length) {
        this.ctx.fillText(`Abilities: ${selectedUnit.abilities.join(', ')}`, panelX + 15, y); y += 18;
      }
      y += 10;
    }

    // Hover tile info
    if (hoverTile && hoverTile.x >= 0 && hoverTile.x < GRID_SIZE && hoverTile.y >= 0 && hoverTile.y < GRID_SIZE) {
      const unit = gameState.grid.getUnitAt(hoverTile.x, hoverTile.y);
      const terrain = gameState.grid.getTerrain(hoverTile.x, hoverTile.y);
      this.ctx.fillStyle = '#888';
      this.ctx.font = '12px Arial';
      this.ctx.fillText(`Tile: ${hoverTile.x},${hoverTile.y} - ${gameState.grid.getTerrainName(hoverTile.x, hoverTile.y)}`, panelX + 15, y); y += 18;
      if (unit) {
        this.ctx.fillStyle = unit.team === 'player' ? '#4A90D9' : '#E74C3C';
        this.ctx.fillText(`${unit.name} (${unit.team}) HP: ${unit.hp}/${unit.maxHp}`, panelX + 15, y); y += 18;
        if (gameState.phase === PHASE.ATTACK && gameState.selectedUnit && gameState.selectedUnit !== unit) {
          const preview = gameState.getAttackPreview(unit);
          this.ctx.fillStyle = preview.willKill ? '#FFD700' : '#FFF';
          this.ctx.fillText(`Preview: ${preview.damage} dmg ${preview.isCrit ? '(CRIT!)' : ''} -> HP ${preview.hpAfter}`, panelX + 15, y); y += 18;
        }
      }
    }

    // Turn order
    y = h - 220;
    this.ctx.fillStyle = '#888';
    this.ctx.font = 'bold 13px Arial';
    this.ctx.fillText('TURN ORDER', panelX + 15, y); y += 20;
    const order = gameState.getTurnOrder();
    for (let i = 0; i < Math.min(8, order.length); i++) {
      const u = order[i];
      const isCurrent = u === gameState.getCurrentUnit();
      this.ctx.fillStyle = isCurrent ? '#FFD700' : (u.team === 'player' ? '#4A90D9' : '#E74C3C');
      this.ctx.font = isCurrent ? 'bold 12px Arial' : '12px Arial';
      const indicator = isCurrent ? '▶ ' : '  ';
      this.ctx.fillText(`${indicator}${u.name} (${u.hp}/${u.maxHp})`, panelX + 15, y); y += 16;
    }

    // Controls help
    y = h - 80;
    this.ctx.fillStyle = '#666';
    this.ctx.font = '11px Arial';
    this.ctx.fillText('Controls:', panelX + 15, y); y += 14;
    this.ctx.fillText('Click/WASD: Move  |  Space/Enter: Confirm', panelX + 15, y); y += 14;
    this.ctx.fillText('Esc/X: Cancel  |  P: Pause', panelX + 15, y); y += 14;
  }

  drawScreen(screen, gameState) {
    this.ctx.fillStyle = 'rgba(0,0,0,0.85)';
    this.ctx.fillRect(0, 0, CANVAS_SIZE + 280, CANVAS_SIZE + UI_HEIGHT);

    this.ctx.fillStyle = '#FFF';
    this.ctx.textAlign = 'center';
    const cx = (CANVAS_SIZE + 280) / 2;
    const cy = (CANVAS_SIZE + UI_HEIGHT) / 2;

    if (screen === SCREEN.TITLE) {
      this.ctx.font = 'bold 48px Arial';
      this.ctx.fillText('IRON TACTICS', cx, cy - 60);
      this.ctx.font = '20px Arial';
      this.ctx.fillStyle = '#AAA';
      this.ctx.fillText('A Turn-Based Tactics Game', cx, cy - 20);
      this.ctx.font = '18px Arial';
      this.ctx.fillStyle = '#FFD700';
      this.ctx.fillText('Press Space or Click to Start', cx, cy + 40);
      this.ctx.fillStyle = '#888';
      this.ctx.font = '14px Arial';
      this.ctx.fillText('Command your units. Outflank the enemy. Claim victory.', cx, cy + 80);
    } else if (screen === SCREEN.PAUSED) {
      this.ctx.font = 'bold 36px Arial';
      this.ctx.fillText('PAUSED', cx, cy - 20);
      this.ctx.font = '18px Arial';
      this.ctx.fillStyle = '#AAA';
      this.ctx.fillText('Press P or Space to Resume', cx, cy + 30);
    } else if (screen === SCREEN.VICTORY) {
      this.ctx.font = 'bold 48px Arial';
      this.ctx.fillStyle = '#2ECC71';
      this.ctx.fillText('VICTORY!', cx, cy - 40);
      this.ctx.font = '20px Arial';
      this.ctx.fillStyle = '#FFF';
      this.ctx.fillText(`Enemies Defeated: ${gameState.enemiesDefeated}`, cx, cy + 10);
      this.ctx.fillText(`Turns Taken: ${gameState.turn}`, cx, cy + 40);
      this.ctx.fillText(`Units Survived: ${gameState.survivedCount}`, cx, cy + 70);
      this.ctx.fillStyle = '#FFD700';
      this.ctx.font = '16px Arial';
      this.ctx.fillText('Press Space to Return to Title', cx, cy + 120);
    } else if (screen === SCREEN.DEFEAT) {
      this.ctx.font = 'bold 48px Arial';
      this.ctx.fillStyle = '#E74C3C';
      this.ctx.fillText('DEFEAT', cx, cy - 40);
      this.ctx.font = '20px Arial';
      this.ctx.fillStyle = '#FFF';
      this.ctx.fillText('Your forces have been overwhelmed.', cx, cy + 20);
      this.ctx.fillStyle = '#FFD700';
      this.ctx.font = '16px Arial';
      this.ctx.fillText('Press Space to Try Again', cx, cy + 80);
    }
  }

  // Screenshot helper - stages a scene for capture
  stageScreenshot(name, gameState) {
    // This sets up the game state for a specific screenshot
    // The actual capture is done externally via the shot parameter
  }
}