// Main game state machine
import { GRID_SIZE, PHASE, SCREEN, TEAM, UNIT_DATA, BEST_KEY } from './config.js';
import { ACTION_CONFIRM, ACTION_CANCEL, ACTION_PAUSE, ACTION_UP, ACTION_DOWN, ACTION_LEFT, ACTION_RIGHT } from './input.js';
import { createRandom } from './rng.js';
import { Grid } from './grid.js';
import { createUnit } from './units.js';
import { EnemyAI } from './ai.js';
import { getAttackPreview } from './combat.js';

export class GameState {
  constructor(seed, shot = null) {
    this.rng = createRandom(seed);
    this.grid = new Grid(seed, this.rng);
    this.seed = seed;
    this.shot = shot;
    this.screen = shot ? SCREEN.PLAY : SCREEN.TITLE;
    this.phase = PHASE.SELECT;
    this.turn = 1;
    this.turnIndex = 0;
    this.turnOrder = [];
    this.selectedUnit = null;
    this.moveRange = null;
    this.currentPath = null;
    this.attackRange = null;
    this.targetUnit = null;
    this.enemiesDefeated = 0;
    this.survivedCount = 0;
    this.log = [];
    this.ai = new EnemyAI(this.grid, this.rng);

    this.initUnits();
    this.calculateTurnOrder();

    // For screenshot staging
    if (shot === 'start') this.stageStart();
    else if (shot === 'play') this.stagePlay();
    else if (shot === 'end') this.stageEnd();
  }

  initUnits() {
    // Player units (bottom-left) - 4 classes now
    const playerPositions = [
      { x: 1, y: 1, type: 'knight' },
      { x: 2, y: 1, type: 'archer' },
      { x: 1, y: 2, type: 'mage' },
      { x: 2, y: 2, type: 'rogue' },
    ];

    // Enemy units (top-right) - varied composition
    const enemyPositions = [
      { x: 8, y: 8, type: 'goblin' },
      { x: 9, y: 8, type: 'orc' },
      { x: 8, y: 9, type: 'shaman' },
      { x: 7, y: 7, type: 'goblin' },
      { x: 9, y: 7, type: 'orc' },
      { x: 7, y: 8, type: 'troll' },
      { x: 8, y: 6, type: 'necromancer' },
    ];

    let id = 0;
    for (const p of playerPositions) {
      const unit = createUnit(p.type, p.x, p.y, id++);
      unit.initiative = this.rng.nextInt(20) + 10;
      this.grid.setUnit(p.x, p.y, unit);
    }
    for (const p of enemyPositions) {
      const unit = createUnit(p.type, p.x, p.y, id++);
      unit.initiative = this.rng.nextInt(20) + 10;
      this.grid.setUnit(p.x, p.y, unit);
    }
  }

  calculateTurnOrder() {
    this.turnOrder = this.grid.getAllUnits().sort((a, b) => b.initiative - a.initiative);
    this.turnIndex = 0;
  }

  getCurrentUnit() {
    if (this.turnIndex >= this.turnOrder.length) return null;
    return this.turnOrder[this.turnIndex];
  }

  isPlayerTurn() {
    const current = this.getCurrentUnit();
    return current && current.team === TEAM.PLAYER;
  }

  advanceTurn() {
    this.turnIndex++;
    if (this.turnIndex >= this.turnOrder.length) {
      this.turn++;
      this.calculateTurnOrder();
      // Reset all units for new round
      for (const unit of this.grid.getAllUnits()) {
        unit.resetTurn();
        unit.tickStatusEffects();
      }
    }
    this.selectedUnit = null;
    this.moveRange = null;
    this.currentPath = null;
    this.attackRange = null;
    this.targetUnit = null;
    this.phase = PHASE.SELECT;
  }

  getAttackPreview(target) {
    if (!this.selectedUnit) return null;
    return getAttackPreview(this.selectedUnit, target, this.grid);
  }

  getTurnOrder() {
    return [...this.turnOrder].filter(u => u.isAlive());
  }

  checkVictory() {
    const enemies = this.grid.getUnitsByTeam(TEAM.ENEMY);
    const players = this.grid.getUnitsByTeam(TEAM.PLAYER);
    if (enemies.length === 0) return 'victory';
    if (players.length === 0) return 'defeat';
    return null;
  }

  // Input handling
  handleAction(actions, mouseGrid) {
    if (this.screen !== SCREEN.PLAY) return;

    if (actions & ACTION_PAUSE) {
      this.screen = SCREEN.PAUSED;
      return;
    }

    const current = this.getCurrentUnit();
    if (!current || current.team !== TEAM.PLAYER) return;

    // Directional input for keyboard movement
    let dir = { x: 0, y: 0 };
    if (actions & ACTION_UP) dir.y = -1;
    if (actions & ACTION_DOWN) dir.y = 1;
    if (actions & ACTION_LEFT) dir.x = -1;
    if (actions & ACTION_RIGHT) dir.x = 1;

    if (this.phase === PHASE.SELECT) {
      if (this.selectedUnit) {
        // Deselect or switch
        if (actions & ACTION_CANCEL) {
          this.selectedUnit = null;
          this.moveRange = null;
        } else if (actions & ACTION_CONFIRM) {
          // Confirm selection -> move phase
          this.phase = PHASE.MOVE;
        }
      } else if (mouseGrid) {
        // Select unit at mouse position
        const unit = this.grid.getUnitAt(mouseGrid.x, mouseGrid.y);
        if (unit && unit.team === TEAM.PLAYER && unit.isAlive() && !unit.hasActed) {
          this.selectedUnit = unit;
          this.moveRange = this.grid.getMoveRange(unit);
        }
      }
      // Keyboard navigation in select phase
      if (dir.x !== 0 || dir.y !== 0) {
        if (this.selectedUnit) {
          const nx = this.selectedUnit.x + dir.x;
          const ny = this.selectedUnit.y + dir.y;
          const unit = this.grid.getUnitAt(nx, ny);
          if (unit && unit.team === TEAM.PLAYER && unit.isAlive() && !unit.hasActed) {
            this.selectedUnit = unit;
            this.moveRange = this.grid.getMoveRange(unit);
          }
        }
      }
    } else if (this.phase === PHASE.MOVE) {
      if (actions & ACTION_CANCEL) {
        this.phase = PHASE.SELECT;
        this.currentPath = null;
      } else if (mouseGrid && this.moveRange && this.moveRange.has(`${mouseGrid.x},${mouseGrid.y}`)) {
        // Show path preview
        this.currentPath = this.grid.getPath(this.moveRange, mouseGrid.x, mouseGrid.y);
        if (actions & ACTION_CONFIRM) {
          // Execute move
          this.executeMove(this.selectedUnit, mouseGrid.x, mouseGrid.y);
          this.phase = PHASE.ATTACK;
          this.attackRange = this.grid.getAttackRange(this.selectedUnit);
        }
      }
      // Keyboard movement in move phase
      if (dir.x !== 0 || dir.y !== 0) {
        const nx = this.selectedUnit.x + dir.x;
        const ny = this.selectedUnit.y + dir.y;
        if (this.moveRange && this.moveRange.has(`${nx},${ny}`)) {
          this.currentPath = this.grid.getPath(this.moveRange, nx, ny);
          if (actions & ACTION_CONFIRM) {
            this.executeMove(this.selectedUnit, nx, ny);
            this.phase = PHASE.ATTACK;
            this.attackRange = this.grid.getAttackRange(this.selectedUnit);
          }
        }
      }
    } else if (this.phase === PHASE.ATTACK) {
      if (actions & ACTION_CANCEL) {
        this.phase = PHASE.MOVE;
        this.attackRange = null;
        this.targetUnit = null;
      } else if (mouseGrid) {
        const target = this.grid.getUnitAt(mouseGrid.x, mouseGrid.y);
        if (target && target.team === TEAM.ENEMY && this.attackRange && this.attackRange.some(t => t.x === mouseGrid.x && t.y === mouseGrid.y)) {
          this.targetUnit = target;
          if (actions & ACTION_CONFIRM) {
            this.executeAttack(this.selectedUnit, target);
          }
        }
      }
      // Keyboard: cycle through targets
      if (actions & ACTION_CONFIRM && this.targetUnit) {
        this.executeAttack(this.selectedUnit, this.targetUnit);
      }
    }
  }

  executeMove(unit, x, y) {
    this.grid.setUnit(unit.x, unit.y, null);
    unit.x = x;
    unit.y = y;
    this.grid.setUnit(x, y, unit);
    unit.hasMoved = true;
    this.currentPath = null;
    this.moveRange = null;
    this.log.unshift(`${unit.name} moves to (${x},${y})`);
  }

  executeAttack(attacker, defender) {
    const preview = getAttackPreview(attacker, defender, this.grid);
    const result = defender.takeDamage(preview.damage);
    attacker.hasActed = true;
    this.attackRange = null;
    this.targetUnit = null;

    // Add damage number for UI
    this.lastDamage = { x: defender.x, y: defender.y, damage: preview.damage, isCrit: preview.isCrit, killed: result.killed, evaded: result.evaded };

    if (result.killed) {
      this.grid.removeUnit(defender);
      this.enemiesDefeated++;
      this.log.unshift(`${attacker.name} defeats ${defender.name}!`);
    } else if (result.evaded) {
      this.log.unshift(`${attacker.name}'s attack evaded by ${defender.name}!`);
    } else {
      this.log.unshift(`${attacker.name} deals ${preview.damage}${preview.isCrit ? ' (CRIT!)' : ''} to ${defender.name}`);
    }

    // Check for counter-attack (adjacent melee)
    if (!result.killed && defender.range === 1 && defender.distanceTo(attacker) === 1 && !defender.hasActed) {
      // Simple counter for flavor
    }

    // Check victory
    const result_check = this.checkVictory();
    if (result_check === 'victory') {
      this.screen = SCREEN.VICTORY;
      this.survivedCount = this.grid.getUnitsByTeam(TEAM.PLAYER).length;
    } else if (result_check === 'defeat') {
      this.screen = SCREEN.DEFEAT;
    } else {
      this.advanceTurn();
    }
  }

  // Enemy turn processing
  processEnemyTurn() {
    if (this.screen !== SCREEN.PLAY) return;
    const current = this.getCurrentUnit();
    if (!current || current.team !== TEAM.ENEMY) return;

    const playerUnits = this.grid.getUnitsByTeam(TEAM.PLAYER);
    const enemyUnits = this.grid.getUnitsByTeam(TEAM.ENEMY);
    const actions = this.ai.takeTurn(enemyUnits, playerUnits);

    for (const action of actions) {
      if (action.type === 'move') {
        this.executeEnemyMove(action.unit, action.path);
      } else if (action.type === 'attack') {
        this.executeEnemyAttack(action.unit, action.target);
      } else if (action.type === 'ability') {
        this.executeEnemyAbility(action.unit, action.ability, action.targets);
      }
    }

    this.advanceTurn();
  }

  executeEnemyMove(unit, path) {
    if (!path || path.length < 2) return;
    const dest = path[path.length - 1];
    this.grid.setUnit(unit.x, unit.y, null);
    unit.x = dest.x;
    unit.y = dest.y;
    this.grid.setUnit(dest.x, dest.y, unit);
    unit.hasMoved = true;
  }

  executeEnemyAttack(attacker, defender) {
    const preview = getAttackPreview(attacker, defender, this.grid);
    const result = defender.takeDamage(preview.damage);
    attacker.hasActed = true;
    if (result.killed) {
      this.grid.removeUnit(defender);
      this.log.unshift(`${attacker.name} defeats ${defender.name}!`);
    } else if (result.evaded) {
      this.log.unshift(`${attacker.name}'s attack evaded by ${defender.name}!`);
    } else {
      this.log.unshift(`${attacker.name} deals ${preview.damage} to ${defender.name}`);
    }
  }

  executeEnemyAbility(unit, ability, targets) {
    // Mark as acted for most abilities
    unit.hasActed = true;
    this.log.unshift(`${unit.name} uses ${ability}!`);
  }

  // Screenshot staging
  stageStart() {
    this.screen = SCREEN.PLAY;
    this.phase = PHASE.SELECT;
    // Select the knight for demo
    this.selectedUnit = this.grid.getUnitAt(1, 1);
    if (this.selectedUnit) this.moveRange = this.grid.getMoveRange(this.selectedUnit);
  }

  stagePlay() {
    this.screen = SCREEN.PLAY;
    this.phase = PHASE.ATTACK;
    // Knight moved to attack position
    this.selectedUnit = this.grid.getUnitAt(3, 2);
    if (this.selectedUnit) {
      this.selectedUnit.x = 3; this.selectedUnit.y = 2;
      this.grid.setUnit(1, 1, null);
      this.grid.setUnit(3, 2, this.selectedUnit);
      this.selectedUnit.hasMoved = true;
      this.attackRange = this.grid.getAttackRange(this.selectedUnit);
      this.targetUnit = this.grid.getUnitAt(5, 3);
    }
  }

  stageEnd() {
    this.screen = SCREEN.VICTORY;
    this.enemiesDefeated = 7;
    this.survivedCount = 4;
    this.turn = 5;
  }

  reset() {
    // Re-initialize for new game
    this.grid.units.clear();
    this.initUnits();
    this.calculateTurnOrder();
    this.turn = 1;
    this.enemiesDefeated = 0;
    this.survivedCount = 0;
    this.log = [];
    this.screen = SCREEN.PLAY;
    this.phase = PHASE.SELECT;
    this.selectedUnit = null;
    this.moveRange = null;
    this.currentPath = null;
    this.attackRange = null;
    this.targetUnit = null;
  }
}