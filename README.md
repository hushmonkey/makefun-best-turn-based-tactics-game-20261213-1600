# Iron Tactics

A turn-based tactics game for the make.fun "best-turn-based-tactics-game" competition.

## Play Online

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hushmonkey/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hushmonkey/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

## Game Features

- **Grid-based tactical combat** on a 10x10 map with varied terrain
- **Three unique player classes**: Knight (melee tank), Archer (ranged), Mage (AoE/heal)
- **Three enemy types**: Goblin (fast), Orc (strong), Shaman (support)
- **Terrain strategy**: Forests provide cover, hills give attack/range bonuses, water/walls block movement
- **Line of sight system**: Forests and walls block ranged attacks
- **Initiative-based turn order** with unit stats
- **Damage preview** showing expected damage before attacking
- **Abilities**: Shield Wall, Piercing Shot, Fireball, Heal, Curse, Berserk, Scurry

## Controls

- **Click / WASD**: Navigate and select
- **Space / Enter**: Confirm action
- **Esc / X**: Cancel / Deselect
- **P**: Pause

## Local Development

```bash
# Serve the game
node serve.mjs
# Open http://localhost:8080/game/index.html
```

## Screenshots

The game includes 4 screenshots showing:
1. Cover - Title screen with unit selection
2. Play - Mid-game with move/attack ranges shown
3. End - Victory screen
4. Turn - Alternate map layout