// combat.js — ordinary encounters as lasting tactical choices, not just odds.
export const FOES = [
  { kind: 'wolf', glyph: 'g', name: 'Grey Wolf', hp: 6, bite: 3, bribe: 4, sneak: 55 },
  { kind: 'bandit', glyph: 'b', name: 'Pass Bandit', hp: 8, bite: 4, bribe: 8, sneak: 40 },
  { kind: 'wraith', glyph: 'w', name: 'Scree Wraith', hp: 7, bite: 5, bribe: 6, sneak: 35 },
];
export function encounterOptions(state, foe) {
  const has = (id) => state.gear.includes(id);
  const fight = has('spear') ? 85 : 60;
  const sneak = foe.sneak + (has('lantern') ? 15 : 0);
  return [
    { key: '1', id: 'fight', label: `FIGHT  ${fight}%${has('spear') ? ' (spear)' : ''}`,
      cost: `win: +${foe.bribe} gold · lose: -${foe.bite} HP, foe stays` },
    { key: '2', id: 'sneak', label: `SNEAK PAST  ${sneak}%${has('lantern') ? ' (lantern)' : ''}`,
      cost: 'free, but foe stays alive behind you' },
    { key: '3', id: 'bribe', label: `BRIBE  ${foe.bribe} gold (you have ${state.gold})`,
      cost: foe.kind === 'bandit' ? 'safe now — funds a barricade on your return' : 'safe now, gold gone' },
    { key: '4', id: 'gear', label: has('spear') ? 'BRACE SPEAR — drive it off' : 'USE GEAR — none fits this foe',
      cost: has('spear') ? 'certain, but spear is left behind' : 'find gear in Regions 2/4/5/7' },
    { key: '5', id: 'retreat', label: 'RETREAT  1 step back',
      cost: 'no cost now — foe follows next turn' },
  ];
}
export function resolveChoice(state, foe, id, rng) {
  const opt = encounterOptions(state, foe).find((o) => o.id === id);
  state.decisions.push(`${foe.name}: ${id}`);
  if (id === 'fight') {
    const pct = state.gear.includes('spear') ? 85 : 60;
    if (rng.next() * 100 < pct) { state.gold += foe.bribe; foe.dead = true;
      return `You beat the ${foe.name}. +${foe.bribe} gold. The way is clear for good.`; }
    state.hp -= foe.bite; return `The ${foe.name} mauls you (-${foe.bite} HP) and holds the path.`;
  }
  if (id === 'sneak') {
    const pct = foe.sneak + (state.gear.includes('lantern') ? 15 : 0);
    if (rng.next() * 100 < pct) { foe.passed = true;
      return `You slip past the ${foe.name}. It still lives behind you.`; }
    state.hp -= foe.bite; return `Spotted! The ${foe.name} bites (-${foe.bite} HP).`;
  }
  if (id === 'bribe') {
    if (state.gold < foe.bribe) return 'Not enough gold. Choose again.';
    state.gold -= foe.bribe; foe.dead = true;
    if (foe.kind === 'bandit') { state.bribedBandits = true;
      return 'Bandit paid. Word spreads: expect a barricade on the way back.'; }
    return `The ${foe.name} takes the gold and melts away.`;
  }
  if (id === 'gear') {
    if (!state.gear.includes('spear')) return 'No gear fits. Choose again.';
    state.gear = state.gear.filter((g) => g !== 'spear'); foe.dead = true;
    return 'Spear braced, foe driven off — but the spear stays planted here.';
  }
  foe.follows = true;
  return `You retreat. The ${foe.name} will follow next turn.`;
}
