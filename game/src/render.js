// render.js — draws the ASCII map, quest/gear panel, encounter and outcome screens.
import { W, H, GEAR, regionAt, regionLabel } from './world.js';
import { objectiveLine } from './quests.js';
import { encounterOptions } from './combat.js';
import { CONTROLS_LINE } from './input.js';

const COLORS = { '@': '#ffe45e', '^': '#9db4d0', 'T': '#3fd97a', '*': '#e8f4ff', '=': '#7fe7ff',
  '~': '#38b6ff', ':': '#9a86e8', '%': '#ff5e8a', '#': '#c9a06a', '.': '#7d8aa0', '>': '#ffe45e',
  '§': '#ffd23f', 'S': '#ffb35e', 'X': '#ff4040', 'g': '#ff7043', 'b': '#ff4040', 'w': '#c792ff',
  'B': '#ff1744', 'c': '#7fe7ff', 'l': '#ffd23f', 'o': '#ff5e8a', '/': '#ffffff' };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function drawMap(state) {
  const foeAt = new Map(state.foes.filter((f) => !f.dead).map((f) => [`${f.x},${f.y}`, f]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = state.world.tiles[y][x];
      const foe = foeAt.get(`${x},${y}`);
      if (foe) ch = foe.glyph;
      if (x === state.x && y === state.y) ch = '@';
      const dark = state.world.tiles[y][x] === ':' && !state.gear.includes('lantern')
        && Math.abs(x - state.x) + Math.abs(y - state.y) > 2 && ch !== '@';
      const changed = state.changedTiles && state.changedTiles.has(`${x},${y}`);
      const cls = changed ? 'cell changed' : 'cell';
      const col = dark ? '#554a8f' : (COLORS[ch] || (/\d/.test(ch) ? '#ffffff' : '#dfe9ff'));
      const bg = ch === '@' ? 'background:#5a4300;' : changed ? 'background:#5a1030;' : '';
      html += `<span class="${cls}" data-x="${x}" data-y="${y}" style="color:${col};${bg}">${esc(dark ? ':' : ch)}</span>`;
    }
    html += '\n';
  }
  document.getElementById('map').innerHTML = html;
}

export function drawPanel(state) {
  const region = regionAt(state.x, state.y);
  const trail = [1,2,3,4,5,6,7,8,9].map((n) =>
    `<b class="${state.visited.has(n) ? 'seen' : 'unseen'}">${n}</b>`).join('→');
  const gearRows = GEAR.map((g) => {
    const held = state.gear.includes(g.id);
    return `<div class="gear ${held ? 'held' : 'missing'}">${held ? '✓' : '○'} ${g.glyph} ${g.name}` +
      `<span>${held ? 'carried' : `Region ${g.region}`} · gates ${g.gate}</span></div>`;
  }).join('');
  const hearts = '♥'.repeat(Math.max(0, Math.ceil(state.hp / 2))) + '♡'.repeat(Math.max(0, 8 - Math.ceil(state.hp / 2)));
  document.getElementById('panel').innerHTML = `
    <div class="seed">SEED ${state.seed} · TURN ${state.turn}</div>
    <h2>${regionLabel(region)}</h2>
    <div class="trail">PASS ${trail}</div>
    <div class="hp">HP ${state.hp}/16 <span class="hearts">${hearts}</span> · GOLD ${state.gold}</div>
    <div class="quest">QUEST: ${state.quest.verb}<br><span>${objectiveLine(state)}</span></div>
    <div class="clue">${state.quest.clue}</div>
    <h3>GEAR — gates danger</h3>${gearRows}
    <div class="log">${esc(state.log)}</div>
    <div class="controls">${CONTROLS_LINE}</div>
    <div class="credits">Original ASCII art &amp; code by veneraxyz · no external assets</div>`;
}

export function drawOverlay(state) {
  const el = document.getElementById('overlay');
  if (state.over) {
    const win = state.over === 'win';
    el.innerHTML = `<div class="card end">
      <h1>${win ? '★ THE MOUNTAIN LETS YOU HOME ★' : '† THE MOUNTAIN KEEPS YOU †'}</h1>
      <p class="outcome">${win
        ? `${state.quest.target} dealt with, and you returned through the changed pass to the Region 1 gate.`
        : `You died in ${regionLabel(regionAt(state.x, state.y))}. Death ends the run — the pass resets.`}</p>
      <p class="stats">Seed ${state.seed} · Quest: ${state.quest.verb} · Turns ${state.turn}<br>
      Regions visited: ${[...state.visited].sort().join(' → ')} (${state.visited.size}/9) · HP ${Math.max(0, state.hp)}/16 · Gold ${state.gold}<br>
      Gear carried: ${state.gear.join(', ') || 'none'} · Decisions: ${state.decisions.join('; ') || 'none'}</p>
      <p class="again">Press R for a new run (same seed) · change ?seed=N for a new pass</p>
      <p class="credits">When the Mountain Calls — original ASCII roguelike by veneraxyz · all art original ASCII, no external assets</p></div>`;
    el.style.display = 'flex'; return;
  }
  if (state.encounter) {
    const foe = state.encounter;
    const rows = encounterOptions(state, foe).map((o) =>
      `<div class="opt"><b>[${o.key}] ${o.label}</b><span>${o.cost}</span></div>`).join('');
    el.innerHTML = `<div class="card encounter">
      <h1>${foe.glyph} ${foe.name.toUpperCase()} BLOCKS THE PATH</h1>
      <p>Ordinary encounter, real choice — press 1–5. Every option changes the run, not just this turn.</p>
      ${rows}</div>`;
    el.style.display = 'flex'; return;
  }
  if (state.banner) {
    el.innerHTML = `<div class="card banner"><h1>⚠ THE PASS HAS CHANGED ⚠</h1><p>${state.banner}</p>
      <p>Changed tiles glow red. The frozen ford (Region 3) is floodwater ~ · the sealed stair S (Region 2) is open ice =${state.bribedBandits ? ' · your bribe funded a barricade X (Region 5)' : ''}. Get home to &gt; in Region 1.</p></div>`;
    el.style.display = 'flex'; return;
  }
  el.style.display = 'none'; el.innerHTML = '';
}

export function drawAll(state) {
  document.getElementById('titlebar').textContent =
    `WHEN THE MOUNTAIN CALLS — ASCII roguelike · seed ${state.seed} · ${state.quest.verb}`;
  drawMap(state); drawPanel(state); drawOverlay(state);
}
