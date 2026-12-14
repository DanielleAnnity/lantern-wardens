# lantern-wardens

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/DanielleAnnity/lantern-wardens/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/DanielleAnnity/lantern-wardens/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Lantern Wardens: Tactics of Fire, Fen and Formation** is an original isometric turn-based tactics game
for the desktop browser. Five lantern-bearers hold the marsh against the Hollow across a three-mission
campaign: the Reedgate Crossing, the Cinder Terraces and the Drowned Belfry, where the Bellwraith waits.

![Cover](screenshots/1-battle.jpg)

## What is in it

- **Grid and height.** A 12x12 isometric board with heights 0-3. Jump limits who can climb a cliff; high
  ground gives +10% to hit per level, +1 damage and +1 range for bows.
- **Turn order.** Every unit acts once a round, fastest first, shown on the timeline. Quicken bends it.
- **Positioning.** Units face the way they last moved or struck: flank +10%, rear +20% and +25% damage
  (the Mothblade's backstab +60%). Thickets give cover against arrows; magic ignores it.
- **Abilities that combine.** Flare marks a foe (+20% hit, +3 damage for everyone), Kindle sets grass,
  thickets and bridges ablaze, Flashpoint does double damage to the burning, Shield Bash shoves foes into
  stone, deep water, off ledges or into the fire, Bulwark guards a formation, Pinning Shot roots.
- **Terrain that changes the plan.** Rivers with a bridge and fords, two-level cliffs with stairs, bog,
  standing stones that block sight, and fire that burns meadows down to ash and thickets to charred trunks.
- **Feel.** Every strike is previewed (hit, damage range, crit and each modifier) before you commit, a
  hover shows the path or the best tile to strike from, hovering a Hollow shows everywhere it can reach,
  and every miss says why ("Thicket cover -20%").
- **The Hollow.** An AI that weighs kills, cover, height and fire, keeps its archers at range and its
  witch healing, and a boss whose Drowned Toll punishes a bunched line.

Controls: mouse, or keys `1`-`3` actions, `Space` end turn, `U` undo move, `Esc` cancel, `Tab` cycle
targets, arrows + `Enter` cursor, `F` fast animations, `M` mute, `H` help.

Everything is plain JavaScript modules on a 2D canvas, drawn from shapes, with sounds synthesised by Web
Audio: no library, no asset file and no network request.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ and screenshots/, writes the dossier
node tools/shoot.mjs # retakes screenshots/ in headless Chrome from the scenes in shots.json
node tools/simulate.mjs  # fights every mission AI against AI as a rules check
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
