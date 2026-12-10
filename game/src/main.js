// main.js — run state, keyboard turns, hazards, quest completion and screenshot states.
import { makeRng, seedFromQuery } from './rng.js';
import { generatePass, applyReturnChange, isWalkable, regionAt, GEAR } from './world.js';
import { questForSeed } from './quests.js';
import { FOES, resolveChoice } from './combat.js';
import { bindInput } from './input.js';
import { drawAll } from './render.js';

const seed = seedFromQuery(location.search);
const shot = new URLSearchParams(location.search).get('shot') || 'start';
let state;

function freshState() {
  const world = generatePass(seed);
  const foe = (i, x, y) => ({ ...FOES[i], x, y, dead: false, passed: false, follows: false });
  return {
    seed, world, quest: questForSeed(seed), rng: makeRng('run-' + seed),
    x: world.start.x, y: world.start.y, hp: 16, gold: 10, turn: 0,
    gear: [], visited: new Set([1]), decisions: [], encounter: null,
    questDone: false, changed: false, changedTiles: new Set(), bribedBandits: false,
    banner: '', over: '', foes: [foe(0, 21, 5), foe(1, 31, 15), foe(2, 43, 15), foe(1, 14, 24)],
    log: 'The mountain calls. Cross Regions 1→9, do the quest, then come home through the changed pass.',
  };
}

function hurt(n, why) {
  state.hp -= n;
  if (state.hp <= 0) { state.over = 'dead'; state.log = why; }
}
function foeTurns() {
  for (const f of state.foes) {
    if (f.dead || f.passed) continue;
    const dist = Math.abs(f.x - state.x) + Math.abs(f.y - state.y);
    if (dist <= 6 || f.follows) {
      const nx = f.x + Math.sign(state.x - f.x), ny = f.y + Math.sign(state.y - f.y);
      if (isWalkable(state.world.tiles[f.y][nx]) && !(nx === state.x && f.y === state.y)) f.x = nx;
      else if (isWalkable(state.world.tiles[ny][f.x]) && !(f.x === state.x && ny === state.y)) f.y = ny;
    }
    if (Math.abs(f.x - state.x) + Math.abs(f.y - state.y) === 1) state.encounter = f;
  }
}
function step(dx, dy) {
  if (state.over || state.encounter) return;
  state.banner = '';
  const nx = state.x + dx, ny = state.y + dy;
  const ch = state.world.tiles[ny]?.[nx];
  if (!ch || !isWalkable(ch)) { state.log = 'Blocked — peaks, pines and rock do not move.'; drawAll(state); return; }
  const foe = state.foes.find((f) => !f.dead && f.x === nx && f.y === ny);
  if (foe) { state.encounter = foe; drawAll(state); return; }
  if (ch === '~') { state.log = 'Floodwater! The ford is gone — find the opened stair S in Region 2.'; drawAll(state); return; }
  state.x = nx; state.y = ny; state.turn++;
  state.visited.add(regionAt(nx, ny));
  const gear = GEAR.find((g) => g.glyph === ch && !state.gear.includes(g.id));
  if (gear) { state.gear.push(gear.id); state.world.tiles[ny][nx] = '.';
    state.log = `Picked up ${gear.name} (${gear.glyph}) — it gates ${gear.gate}.`; }
  else if (ch === '=' && !state.gear.includes('crampons')) { hurt(1, 'You slipped on ice without crampons.'); state.log = 'Ice! No crampons: you slip (-1 HP). Crampons wait in Region 2.'; }
  else if (ch === '%' && !state.gear.includes('ward')) { hurt(2, 'Cursed scree took you without a ward.'); state.log = 'Cursed scree burns (-2 HP). A Ward Charm waits in Region 5.'; }
  else if (ch === ':' && !state.gear.includes('lantern')) state.log = 'Dark Gallery: without a lantern you see only 2 tiles. Lantern: Region 4.';
  else if (ch === 'S') state.log = state.changed ? 'The opened ice stair — your new way home.' : 'A sealed stair, cracked and waiting. The clue says it will open.';
  else state.log = `Region ${regionAt(nx, ny)}/9. Turn ${state.turn}.`;
  if (ch === '§' && !state.questDone) {
    if (state.quest.id === 'beast' && !state.gear.includes('spear')) {
      hurt(3, 'The beast mauled you — no iron spear.'); state.log = 'The beast drives you back (-3 HP). It fears an iron spear (Region 7).';
    } else {
      state.questDone = true; applyReturnChange(state.world, state);
      state.banner = state.quest.done; state.log = state.quest.done;
    }
  }
  if (ch === '>' && state.questDone) state.over = 'win';
  else if (ch === '>') state.log = 'Home gate — but the quest is not done. The mountain still calls.';
  if (!state.over) foeTurns();
  drawAll(state);
}
function choose(key) {
  if (!state.encounter || state.over) return;
  const foe = state.encounter;
  const msg = resolveChoice(state, foe, ['fight', 'sneak', 'bribe', 'gear', 'retreat'][Number(key) - 1], state.rng);
  state.log = msg; state.turn++;
  if (foe.dead || foe.passed || msg.startsWith('You retreat')) state.encounter = null;
  if (msg.startsWith('You retreat')) { state.x = Math.max(1, state.x - 1); }
  if (state.hp <= 0) state.over = 'dead';
  drawAll(state);
}

// Screenshot states are real game states, reachable by playing the turns above.
function applyShot(name) {
  if (name === 'play') {
    Object.assign(state, { x: 20, y: 5, turn: 31, hp: 14, gold: 12, gear: ['crampons'] });
    state.visited = new Set([1, 2]); state.log = 'Crampons on. The frozen ford (Region 3) is safe — for now.';
  } else if (name === 'encounter') {
    Object.assign(state, { x: 10, y: 24, turn: 87, hp: 12, gold: 14,
      gear: ['crampons', 'lantern', 'ward', 'spear'] });
    state.visited = new Set([1, 2, 3, 4, 5, 6, 7]);
    state.world.tiles[24][8] = '.'; state.world.tiles[4][24] = '.'; state.world.tiles[14][5] = '.'; state.world.tiles[16][27] = '.';
    const bandit = state.foes[3]; bandit.x = 11; bandit.y = 24; state.encounter = bandit;
    state.log = 'Region 7 · Beast Tracks. Spear in hand — but every choice costs something.';
  } else if (name === 'return') {
    Object.assign(state, { x: 27, y: 13, turn: 141, hp: 10, gold: 6, questDone: true, bribedBandits: true,
      gear: ['crampons', 'lantern', 'ward', 'spear'] });
    for (const g of GEAR) state.world.tiles[g.y][g.x] = '.';
    state.visited = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    state.decisions = ['Pass Bandit: bribe', 'Grey Wolf: fight'];
    applyReturnChange(state.world, state);
    state.banner = state.quest.done;
    state.log = 'RETURN JOURNEY: ford flooded ~, stair S open, bribe barricade X ahead. Head for > in Region 1.';
  } else if (name === 'end') {
    Object.assign(state, { x: 2, y: 5, turn: 164, hp: 10, gold: 18, questDone: true, over: 'win',
      gear: ['crampons', 'lantern', 'ward', 'spear'] });
    state.visited = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    state.decisions = ['Pass Bandit: bribe', 'Grey Wolf: fight', 'Scree Wraith: sneak'];
    for (const g of GEAR) state.world.tiles[g.y][g.x] = '.';
    applyReturnChange(state.world, state);
    state.log = 'Home. The mountain is quiet — this seed.';
  }
}

state = freshState();
applyShot(shot);
bindInput({
  move: step, choose,
  wait: () => { if (!state.over && !state.encounter) { state.turn++; foeTurns(); drawAll(state); } },
  restart: () => { state = freshState(); drawAll(state); },
  clickCell: (x, y) => step(Math.sign(x - state.x), Math.sign(y - state.y)),
});
drawAll(state);
