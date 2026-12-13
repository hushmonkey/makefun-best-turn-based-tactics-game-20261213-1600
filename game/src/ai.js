// Enemy AI - Strategic and adaptive
import { TEAM } from './config.js';

export class EnemyAI {
  constructor(grid, rng) {
    this.grid = grid;
    this.rng = rng;
  }

  takeTurn(enemyUnits, playerUnits) {
    const actions = [];
    // Process each enemy unit in initiative order
    const sorted = [...enemyUnits].filter(u => u.isAlive()).sort((a, b) => b.initiative - a.initiative);

    for (const unit of sorted) {
      if (!unit.isAlive()) continue;
      const action = this.chooseAction(unit, enemyUnits, playerUnits);
      if (action) actions.push(action);
      unit.resetTurn();
    }
    return actions;
  }

  chooseAction(unit, allEnemies, playerUnits) {
    const alivePlayers = playerUnits.filter(u => u.isAlive());
    if (alivePlayers.length === 0) return null;

    // Priority 1: Use abilities strategically
    const abilityAction = this.tryAbility(unit, allEnemies, alivePlayers);
    if (abilityAction) return abilityAction;

    // Priority 2: Attack if in range and favorable
    const attackAction = this.tryAttack(unit, alivePlayers);
    if (attackAction) return attackAction;

    // Priority 3: Move to optimal position
    return this.tryMove(unit, allEnemies, alivePlayers);
  }

  tryAbility(unit, allEnemies, playerUnits) {
    // Shaman: heal injured allies
    if (unit.abilities.includes('heal')) {
      const allies = allEnemies.filter(u => u !== unit && u.isAlive() && u.hp < u.maxHp);
      if (allies.length > 0) {
        // Prioritize most injured
        allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
        const target = allies[0];
        if (unit.distanceTo(target) <= unit.range) {
          return { type: 'ability', unit, ability: 'heal', targets: [target] };
        }
        // Move to heal range if close
        if (unit.distanceTo(target) <= unit.range + unit.move) {
          return null; // Let movement handle it
        }
      }
    }

    // Shaman: curse highest threat player
    if (unit.abilities.includes('curse')) {
      // Target highest damage dealer
      const target = playerUnits.reduce((a, b) => (a.getEffectiveAtk() > b.getEffectiveAtk() ? a : b));
      if (unit.distanceTo(target) <= unit.range) {
        return { type: 'ability', unit, ability: 'curse', targets: [target] };
      }
    }

    // Knight: shield wall when low HP
    if (unit.abilities.includes('shield_wall') && unit.hp <= unit.maxHp * 0.5) {
      return { type: 'ability', unit, ability: 'shield_wall', targets: [unit] };
    }

    // Orc: berserk when low HP
    if (unit.abilities.includes('berserk') && unit.hp <= unit.maxHp * 0.4) {
      return { type: 'ability', unit, ability: 'berserk', targets: [unit] };
    }

    // Goblin: scurry for extra mobility
    if (unit.abilities.includes('scurry') && unit.hp <= unit.maxHp * 0.6) {
      return { type: 'ability', unit, ability: 'scurry', targets: [unit] };
    }

    return null;
  }

  tryAttack(unit, playerUnits) {
    const inRange = playerUnits.filter(p =>
      unit.canAttack(p.x, p.y) && this.grid.hasLineOfSight(unit.x, unit.y, p.x, p.y)
    );

    if (inRange.length === 0) return null;

    // Score targets: prioritize killable, then lowest HP, then highest threat
    const scored = inRange.map(target => {
      const preview = this.getAttackPreview(unit, target);
      let score = 0;
      if (preview.willKill) score += 1000;
      score += (target.maxHp - target.hp) * 10; // Damage already taken
      score += target.getEffectiveAtk() * 5; // Threat level
      score -= target.getEffectiveDef() * 2; // Tankiness
      return { target, score, preview };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];

    // Only attack if we do meaningful damage
    if (best.preview.damage > 0) {
      return { type: 'attack', unit, target: best.target };
    }

    return null;
  }

  tryMove(unit, allEnemies, playerUnits) {
    const moveRange = this.grid.getMoveRange(unit);
    const reachable = [];

    // Find positions from which we can attack
    for (const [key, { dist }] of moveRange) {
      if (dist === 0) continue;
      const [x, y] = key.split(',').map(Number);

      for (const target of playerUnits) {
        const d = Math.abs(x - target.x) + Math.abs(y - target.y);
        if (d > 0 && d <= unit.range && this.grid.hasLineOfSight(x, y, target.x, target.y)) {
          // Score this position
          let score = 0;
          score -= dist * 10; // Prefer closer moves
          // Terrain bonuses
          const terrain = this.grid.getTerrain(x, y);
          if (terrain === 2) score += 50; // Hill: attack/range bonus
          if (terrain === 1) score += 30; // Forest: defense bonus
          // Flanking: attack from different angle than allies
          const allyAttackers = allEnemies.filter(a =>
            a !== unit && a.isAlive() && a.distanceTo(target) <= a.range &&
            this.grid.hasLineOfSight(a.x, a.y, target.x, target.y)
          );
          if (allyAttackers.length > 0) score += 20;
          reachable.push({ x, y, dist, target, score });
          break;
        }
      }
    }

    if (reachable.length > 0) {
      reachable.sort((a, b) => b.score - a.score);
      const best = reachable[0];
      const path = this.grid.getPath(moveRange, best.x, best.y);
      return { type: 'move', unit, path, target: best.target };
    }

    // No attack position reachable: move towards highest priority target
    const targets = playerUnits.map(t => {
      let priority = 0;
      priority += (t.maxHp - t.hp) * 5; // Damaged targets
      priority += t.getEffectiveAtk() * 3; // High damage
      priority -= t.getEffectiveDef() * 2; // Not tanks
      priority -= unit.distanceTo(t); // Closer is better
      return { target: t, priority };
    });

    targets.sort((a, b) => b.priority - a.priority);
    const primaryTarget = targets[0].target;

    // Find best move towards primary target
    let bestMove = null;
    let bestScore = -Infinity;

    for (const [key, { dist }] of moveRange) {
      if (dist === 0) continue;
      const [x, y] = key.split(',').map(Number);
      const d = Math.abs(x - primaryTarget.x) + Math.abs(y - primaryTarget.y);
      let score = -d * 20 - dist * 5;

      // Terrain preference
      const terrain = this.grid.getTerrain(x, y);
      if (terrain === 2) score += 30; // Hill
      if (terrain === 1) score += 20; // Forest

      if (score > bestScore) {
        bestScore = score;
        bestMove = { x, y };
      }
    }

    if (bestMove) {
      const path = this.grid.getPath(moveRange, bestMove.x, bestMove.y);
      return { type: 'move', unit, path };
    }

    return null;
  }

  getAttackPreview(attacker, defender) {
    // Simplified damage preview for AI decision making
    let atk = attacker.getEffectiveAtk();
    let def = defender.getEffectiveDef() + this.grid.getTerrainDefense(defender.x, defender.y);
    atk += this.grid.getTerrainAttack(attacker.x, attacker.y);

    const attackerTerrain = this.grid.getTerrain(attacker.x, attacker.y);
    const defenderTerrain = this.grid.getTerrain(defender.x, defender.y);
    if (attackerTerrain === 2 && defenderTerrain !== 2) atk += 1;

    if (attacker.abilities.includes('piercing_shot')) def = Math.floor(def * 0.5);
    if (defender.abilities.includes('shield_wall') && !defender.hasMoved) def += 2;
    if (attacker.abilities.includes('berserk') && attacker.hp <= attacker.maxHp / 2) atk += 2;

    const damage = Math.max(1, atk - def);
    const isCrit = Math.random() < 0.05;
    const finalDamage = isCrit ? damage * 2 : damage;
    const hpAfter = Math.max(0, defender.hp - finalDamage);

    return { damage: finalDamage, isCrit, hpAfter, willKill: hpAfter === 0 };
  }
}