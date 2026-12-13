// Combat resolution and damage calculation
import { TERRAIN } from './config.js';

export function calculateDamage(attacker, defender, grid) {
  let atk = attacker.getEffectiveAtk();
  let def = defender.getEffectiveDef() + grid.getTerrainDefense(defender.x, defender.y);

  // Terrain attack bonus for attacker
  atk += grid.getTerrainAttack(attacker.x, attacker.y);

  // Height advantage (hill)
  const attackerTerrain = grid.getTerrain(attacker.x, attacker.y);
  const defenderTerrain = grid.getTerrain(defender.x, defender.y);
  if (attackerTerrain === TERRAIN.HILL && defenderTerrain !== TERRAIN.HILL) {
    atk += 1;
  }

  // Abilities
  if (attacker.abilities.includes('piercing_shot')) {
    def = Math.floor(def * 0.5);
  }
  if (attacker.abilities.includes('volley')) {
    atk += 1; // Volley gives +1 attack
  }
  if (attacker.abilities.includes('backstab')) {
    // Backstab: bonus damage when attacking from behind (opposite side from another ally)
    const allies = grid.getUnitsByTeam(attacker.team);
    const flanking = allies.some(a => a !== attacker && a.distanceTo(defender) === 1 &&
      Math.abs(a.x - defender.x) + Math.abs(a.y - defender.y) === 1 &&
      ((a.x === defender.x && attacker.x !== defender.x) || (a.y === defender.y && attacker.y !== defender.y)));
    if (flanking) atk += 3;
  }
  if (defender.abilities.includes('shield_wall') && !defender.hasMoved) {
    def += 2;
  }
  if (attacker.abilities.includes('berserk') && attacker.hp <= attacker.maxHp / 2) {
    atk += 2;
  }
  if (attacker.abilities.includes('cleave')) {
    atk += 1;
  }
  if (attacker.abilities.includes('shadow_bolt')) {
    def = Math.floor(def * 0.7); // Shadow bolt partially ignores defense
  }

  const damage = Math.max(1, atk - def);
  const critChance = attacker.abilities.includes('backstab') ? 0.15 : 0.05;
  const isCrit = Math.random() < critChance;
  return { damage: isCrit ? damage * 2 : damage, isCrit, atk, def };
}

export function resolveAttack(attacker, defender, grid) {
  const { damage, isCrit, atk, def } = calculateDamage(attacker, defender, grid);
  const result = defender.takeDamage(damage);
  return { damage: result.damage, isCrit, killed: result.killed, atk, def, defenderHp: defender.hp, evaded: result.evaded };
}

export function resolveAbility(attacker, ability, targets, grid, gameState) {
  const results = [];
  switch (ability) {
    case 'fireball': {
      // AoE damage in radius 1
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'fireball', evaded });
      }
      break;
    }
    case 'heal': {
      for (const target of targets) {
        const healed = Math.min(4, target.maxHp - target.hp);
        target.heal(healed);
        results.push({ target, healed, ability: 'heal' });
      }
      break;
    }
    case 'piercing_shot': {
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'piercing_shot', evaded });
      }
      break;
    }
    case 'curse': {
      for (const target of targets) {
        target.addStatusEffect('attack_down', 2, 2);
        target.addStatusEffect('defense_down', 1, 2);
        results.push({ target, ability: 'curse' });
      }
      break;
    }
    case 'shield_wall': {
      attacker.addStatusEffect('defense_up', 3, 1);
      results.push({ target: attacker, ability: 'shield_wall' });
      break;
    }
    case 'scurry': {
      attacker.hasMoved = false;
      results.push({ target: attacker, ability: 'scurry' });
      break;
    }
    case 'taunt': {
      // Taunt: enemies prioritize this unit
      attacker.addStatusEffect('taunted', 1, 1);
      results.push({ target: attacker, ability: 'taunt' });
      break;
    }
    case 'volley': {
      // Volley: attack all enemies in range
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'volley', evaded });
      }
      break;
    }
    case 'blink': {
      // Blink: teleport to adjacent tile
      if (targets.length > 0 && gameState) {
        const dest = targets[0];
        if (grid.isPassable(dest.x, dest.y, attacker)) {
          grid.setUnit(attacker.x, attacker.y, null);
          attacker.x = dest.x;
          attacker.y = dest.y;
          grid.setUnit(dest.x, dest.y, attacker);
          results.push({ target: attacker, ability: 'blink', dest });
        }
      }
      break;
    }
    case 'backstab': {
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'backstab', evaded });
      }
      break;
    }
    case 'smoke_bomb': {
      // Smoke bomb: grant evasion to self and adjacent allies
      const allies = grid.getUnitsByTeam(attacker.team);
      for (const ally of allies) {
        if (ally.distanceTo(attacker) <= 1) {
          ally.evasion = 0.5; // 50% evasion for one turn
        }
      }
      results.push({ target: attacker, ability: 'smoke_bomb' });
      break;
    }
    case 'evasion': {
      attacker.evasion = 0.3; // 30% passive evasion
      results.push({ target: attacker, ability: 'evasion' });
      break;
    }
    case 'poison_dagger': {
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        if (!killed) target.addStatusEffect('poison', 1, 3);
        results.push({ target, damage, isCrit, killed, ability: 'poison_dagger', evaded });
      }
      break;
    }
    case 'berserk': {
      attacker.addStatusEffect('attack_up', 2, 2);
      results.push({ target: attacker, ability: 'berserk' });
      break;
    }
    case 'cleave': {
      // Cleave: damage target and adjacent enemies
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'cleave', evaded });
        // Adjacent enemies
        const adjEnemies = grid.getUnitsByTeam(target.team === 'player' ? 'enemy' : 'player')
          .filter(e => e !== target && e.distanceTo(target) === 1);
        for (const adj of adjEnemies) {
          const { damage: dmg, isCrit: crit, killed: kil, evaded: ev } = resolveAttack(attacker, adj, grid);
          results.push({ target: adj, damage: dmg, isCrit: crit, killed: kil, ability: 'cleave', evaded: ev });
        }
      }
      break;
    }
    case 'lightning_bolt': {
      // Lightning bolt: chain to nearby enemies
      let currentTarget = targets[0];
      let remainingDamage = attacker.getEffectiveAtk() + 2;
      let chainCount = 0;
      const hitTargets = new Set();

      while (currentTarget && chainCount < 3 && remainingDamage > 0) {
        if (hitTargets.has(currentTarget.id)) break;
        hitTargets.add(currentTarget.id);

        const dmg = Math.max(1, remainingDamage - currentTarget.getEffectiveDef());
        const killed = currentTarget.takeDamage(dmg);
        results.push({ target: currentTarget, damage: dmg, isCrit: false, killed, ability: 'lightning_bolt' });

        // Find next target
        const enemies = grid.getUnitsByTeam(currentTarget.team === 'player' ? 'enemy' : 'player')
          .filter(e => e.isAlive() && !hitTargets.has(e.id) && e.distanceTo(currentTarget) <= 2);
        if (enemies.length === 0) break;

        enemies.sort((a, b) => a.distanceTo(currentTarget) - b.distanceTo(currentTarget));
        currentTarget = enemies[0];
        remainingDamage = Math.floor(remainingDamage * 0.7);
        chainCount++;
      }
      break;
    }
    case 'regeneration': {
      attacker.heal(3);
      results.push({ target: attacker, ability: 'regeneration' });
      break;
    }
    case 'stomp': {
      // Stomp: damage all adjacent units
      const adjacent = grid.getAllUnits().filter(u => u !== attacker && u.distanceTo(attacker) === 1);
      for (const target of adjacent) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        results.push({ target, damage, isCrit, killed, ability: 'stomp', evaded });
      }
      break;
    }
    case 'raise_dead': {
      // Raise dead: summon a skeleton at target location
      // For now, just heal self
      attacker.heal(5);
      results.push({ target: attacker, ability: 'raise_dead' });
      break;
    }
    case 'shadow_bolt': {
      for (const target of targets) {
        const { damage, isCrit, killed, evaded } = resolveAttack(attacker, target, grid);
        if (!killed) target.addStatusEffect('attack_down', 1, 2);
        results.push({ target, damage, isCrit, killed, ability: 'shadow_bolt', evaded });
      }
      break;
    }
    case 'fear': {
      // Fear: target loses next turn
      for (const target of targets) {
        target.hasActed = true;
        target.addStatusEffect('feared', 1, 1);
        results.push({ target, ability: 'fear' });
      }
      break;
    }
  }
  return results;
}

export function getAttackPreview(attacker, defender, grid) {
  const { damage, isCrit, atk, def } = calculateDamage(attacker, defender, grid);
  const hpAfter = Math.max(0, defender.hp - damage);
  return { damage, isCrit, atk, def, hpAfter, willKill: hpAfter === 0 };
}