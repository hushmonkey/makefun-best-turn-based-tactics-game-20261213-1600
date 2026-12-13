// Game constants and configuration
export const GRID_SIZE = 10;
export const CELL_SIZE = 64;
export const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
export const UI_HEIGHT = 120;

export const TERRAIN = {
  PLAIN: 0,
  FOREST: 1,   // +1 defense, blocks line of sight
  HILL: 2,     // +1 attack, +1 range
  WATER: 3,    // impassable (except flyers)
  WALL: 4,     // impassable, blocks LOS
};

export const TERRAIN_NAMES = ['Plains', 'Forest', 'Hill', 'Water', 'Wall'];
export const TERRAIN_COLORS = [
  '#8FBC8F', // plains - light green
  '#2E8B57', // forest - dark green
  '#CD853F', // hill - peru
  '#4682B4', // water - steel blue
  '#696969', // wall - dim gray
];

export const UNIT_CLASSES = {
  KNIGHT: 'knight',
  ARCHER: 'archer',
  MAGE: 'mage',
  ROGUE: 'rogue',
  GOBLIN: 'goblin',
  ORC: 'orc',
  SHAMAN: 'shaman',
  TROLL: 'troll',
  NECROMANCER: 'necromancer',
};

export const UNIT_DATA = {
  knight: {
    name: 'Knight',
    hp: 14, maxHp: 14,
    move: 3, range: 1,
    atk: 5, def: 3,
    sprite: 'knight',
    color: '#4A90D9',
    team: 'player',
    abilities: ['shield_wall', 'taunt'],
  },
  archer: {
    name: 'Archer',
    hp: 9, maxHp: 9,
    move: 4, range: 5,
    atk: 4, def: 0,
    sprite: 'archer',
    color: '#D9A44A',
    team: 'player',
    abilities: ['piercing_shot', 'volley'],
  },
  mage: {
    name: 'Mage',
    hp: 7, maxHp: 7,
    move: 3, range: 4,
    atk: 6, def: 0,
    sprite: 'mage',
    color: '#D94A4A',
    team: 'player',
    abilities: ['fireball', 'heal', 'blink'],
  },
  rogue: {
    name: 'Rogue',
    hp: 10, maxHp: 10,
    move: 5, range: 1,
    atk: 5, def: 1,
    sprite: 'rogue',
    color: '#9B59B6',
    team: 'player',
    abilities: ['backstab', 'smoke_bomb', 'evasion'],
  },
  goblin: {
    name: 'Goblin',
    hp: 6, maxHp: 6,
    move: 5, range: 1,
    atk: 3, def: 0,
    sprite: 'goblin',
    color: '#8FBC8F',
    team: 'enemy',
    abilities: ['scurry', 'poison_dagger'],
  },
  orc: {
    name: 'Orc',
    hp: 12, maxHp: 12,
    move: 3, range: 1,
    atk: 5, def: 1,
    sprite: 'orc',
    color: '#556B2F',
    team: 'enemy',
    abilities: ['berserk', 'cleave'],
  },
  shaman: {
    name: 'Shaman',
    hp: 8, maxHp: 8,
    move: 3, range: 3,
    atk: 4, def: 0,
    sprite: 'shaman',
    color: '#8B4513',
    team: 'enemy',
    abilities: ['heal', 'curse', 'lightning_bolt'],
  },
  troll: {
    name: 'Troll',
    hp: 18, maxHp: 18,
    move: 2, range: 1,
    atk: 6, def: 2,
    sprite: 'troll',
    color: '#2E8B57',
    team: 'enemy',
    abilities: ['regeneration', 'stomp'],
  },
  necromancer: {
    name: 'Necromancer',
    hp: 10, maxHp: 10,
    move: 3, range: 3,
    atk: 4, def: 1,
    sprite: 'necromancer',
    color: '#4B0082',
    team: 'enemy',
    abilities: ['raise_dead', 'shadow_bolt', 'fear'],
  },
};

export const TEAM = {
  PLAYER: 'player',
  ENEMY: 'enemy',
};

export const PHASE = {
  SELECT: 'select',
  MOVE: 'move',
  ATTACK: 'attack',
  ABILITY: 'ability',
  ENEMY_TURN: 'enemy_turn',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
};

export const SCREEN = {
  TITLE: 'title',
  PLAY: 'play',
  PAUSED: 'paused',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
};

export const ACTION = {
  CONFIRM: 1,
  CANCEL: 2,
  PAUSE: 4,
  UP: 8,
  DOWN: 16,
  LEFT: 32,
  RIGHT: 64,
};

export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;
export const ANIMATION_SPEED = 8;
export const BEST_KEY = 'tactics_best_v1';