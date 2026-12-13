// Unit class and factory
import { UNIT_DATA, TEAM } from './config.js';

export class Unit {
  constructor(data, x, y, id) {
    this.id = id;
    this.type = data.type || 'knight';
    this.name = data.name;
    this.maxHp = data.maxHp;
    this.hp = data.hp ?? data.maxHp;
    this.move = data.move;
    this.range = data.range;
    this.atk = data.atk;
    this.def = data.def;
    this.color = data.color;
    this.team = data.team;
    this.abilities = data.abilities || [];
    this.x = x;
    this.y = y;
    this.hasMoved = false;
    this.hasActed = false;
    this.initiative = 0;
    this.statusEffects = [];
    this.evasion = 0;
  }

  isAlive() {
    return this.hp > 0;
  }

  isPlayer() {
    return this.team === TEAM.PLAYER;
  }

  isEnemy() {
    return this.team === TEAM.ENEMY;
  }

  distanceTo(other) {
    return Math.abs(this.x - other.x) + Math.abs(this.y - other.y);
  }

  canReach(targetX, targetY, grid) {
    const dist = Math.abs(this.x - targetX) + Math.abs(this.y - targetY);
    return dist <= this.move && grid.isPassable(targetX, targetY, this);
  }

  canAttack(targetX, targetY) {
    const dist = Math.abs(this.x - targetX) + Math.abs(this.y - targetY);
    return dist <= this.range && dist > 0;
  }

  takeDamage(amount) {
    // Check evasion
    if (this.evasion > 0 && Math.random() < this.evasion) {
      this.evasion = 0;
      return { damage: 0, killed: false, evaded: true };
    }
    this.hp = Math.max(0, this.hp - amount);
    return { damage: amount, killed: this.hp === 0, evaded: false };
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  resetTurn() {
    this.hasMoved = false;
    this.hasActed = false;
    // Evasion lasts one turn
    if (this.evasion > 0) this.evasion = 0;
  }

  getEffectiveDef() {
    let def = this.def;
    for (const effect of this.statusEffects) {
      if (effect.type === 'defense_up') def += effect.value;
      if (effect.type === 'defense_down') def -= effect.value;
    }
    return Math.max(0, def);
  }

  getEffectiveAtk() {
    let atk = this.atk;
    for (const effect of this.statusEffects) {
      if (effect.type === 'attack_up') atk += effect.value;
      if (effect.type === 'attack_down') atk -= effect.value;
    }
    return Math.max(1, atk);
  }

  addStatusEffect(type, value, duration) {
    this.statusEffects.push({ type, value, duration });
  }

  tickStatusEffects() {
    for (let i = this.statusEffects.length - 1; i >= 0; i--) {
      this.statusEffects[i].duration--;
      if (this.statusEffects[i].duration <= 0) {
        this.statusEffects.splice(i, 1);
      }
    }
    // Troll regeneration
    if (this.type === 'troll' && this.hp > 0 && this.hp < this.maxHp) {
      this.heal(1);
    }
  }

  clone() {
    const u = new Unit(UNIT_DATA[this.type], this.x, this.y, this.id);
    u.hp = this.hp;
    u.initiative = this.initiative;
    u.hasMoved = this.hasMoved;
    u.hasActed = this.hasActed;
    u.statusEffects = [...this.statusEffects];
    u.evasion = this.evasion;
    return u;
  }
}

export function createUnit(type, x, y, id) {
  const data = { ...UNIT_DATA[type], type };
  return new Unit(data, x, y, id);
}