// Grid logic: terrain, pathfinding, range calculation
import { GRID_SIZE, TERRAIN, TERRAIN_NAMES } from './config.js';

export class Grid {
  constructor(seed, rng) {
    this.size = GRID_SIZE;
    this.terrain = this.generateTerrain(seed, rng);
    this.units = new Map(); // key: "x,y" -> unit
  }

  generateTerrain(seed, rng) {
    const terrain = [];
    for (let y = 0; y < this.size; y++) {
      const row = [];
      for (let x = 0; x < this.size; x++) {
        const val = rng.next();
        if (val < 0.15) row.push(TERRAIN.FOREST);
        else if (val < 0.22) row.push(TERRAIN.HILL);
        else if (val < 0.27) row.push(TERRAIN.WATER);
        else if (val < 0.30) row.push(TERRAIN.WALL);
        else row.push(TERRAIN.PLAIN);
      }
      terrain.push(row);
    }
    // Ensure spawn areas are clear
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 4; x++) {
        terrain[y][x] = TERRAIN.PLAIN;
      }
    }
    for (let y = this.size - 3; y < this.size; y++) {
      for (let x = this.size - 4; x < this.size; x++) {
        terrain[y][x] = TERRAIN.PLAIN;
      }
    }
    return terrain;
  }

  getTerrain(x, y) {
    if (x < 0 || x >= this.size || y < 0 || y >= this.size) return TERRAIN.WALL;
    return this.terrain[y][x];
  }

  getTerrainName(x, y) {
    return TERRAIN_NAMES[this.getTerrain(x, y)];
  }

  isPassable(x, y, unit) {
    if (x < 0 || x >= this.size || y < 0 || y >= this.size) return false;
    const t = this.getTerrain(x, y);
    if (t === TERRAIN.WATER || t === TERRAIN.WALL) return false;
    const key = `${x},${y}`;
    if (this.units.has(key)) return false;
    return true;
  }

  getUnitAt(x, y) {
    return this.units.get(`${x},${y}`) || null;
  }

  setUnit(x, y, unit) {
    if (unit) this.units.set(`${x},${y}`, unit);
    else this.units.delete(`${x},${y}`);
  }

  removeUnit(unit) {
    this.units.delete(`${unit.x},${unit.y}`);
  }

  getUnitsByTeam(team) {
    const result = [];
    for (const unit of this.units.values()) {
      if (unit.team === team && unit.isAlive()) result.push(unit);
    }
    return result;
  }

  getAllUnits() {
    return Array.from(this.units.values()).filter(u => u.isAlive());
  }

  // BFS for movement range
  getMoveRange(unit) {
    const visited = new Map(); // key -> {dist, prev}
    const queue = [{ x: unit.x, y: unit.y, dist: 0 }];
    visited.set(`${unit.x},${unit.y}`, { dist: 0, prev: null });

    while (queue.length > 0) {
      const { x, y, dist } = queue.shift();
      if (dist >= unit.move) continue;

      const dirs = [[0,1],[0,-1],[1,0],[-1,0]];
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (!this.isPassable(nx, ny, unit)) continue;
        visited.set(key, { dist: dist + 1, prev: { x, y } });
        queue.push({ x: nx, y: ny, dist: dist + 1 });
      }
    }
    return visited;
  }

  // Get path from move range result
  getPath(moveRange, targetX, targetY) {
    const key = `${targetX},${targetY}`;
    if (!moveRange.has(key)) return null;
    const path = [];
    let current = key;
    while (current) {
      const [x, y] = current.split(',').map(Number);
      path.unshift({ x, y });
      const entry = moveRange.get(current);
      current = entry.prev ? `${entry.prev.x},${entry.prev.y}` : null;
    }
    return path;
  }

  // Attack range (including terrain modifiers)
  getAttackRange(unit) {
    const range = unit.range;
    const results = [];
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        const dist = Math.abs(unit.x - x) + Math.abs(unit.y - y);
        if (dist > 0 && dist <= range && this.hasLineOfSight(unit.x, unit.y, x, y)) {
          results.push({ x, y, dist });
        }
      }
    }
    return results;
  }

  hasLineOfSight(x1, y1, x2, y2) {
    // Bresenham line algorithm
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;
    let err = dx - dy;
    let x = x1, y = y1;

    while (true) {
      if (x === x2 && y === y2) break;
      // Check intermediate tiles for LOS blocking
      if (!(x === x1 && y === y1)) {
        const t = this.getTerrain(x, y);
        if (t === TERRAIN.FOREST || t === TERRAIN.WALL) return false;
      }
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
    return true;
  }

  // Terrain defense bonus
  getTerrainDefense(x, y) {
    const t = this.getTerrain(x, y);
    if (t === TERRAIN.FOREST) return 1;
    if (t === TERRAIN.HILL) return 1;
    return 0;
  }

  // Terrain attack bonus
  getTerrainAttack(x, y) {
    const t = this.getTerrain(x, y);
    if (t === TERRAIN.HILL) return 1;
    return 0;
  }
}