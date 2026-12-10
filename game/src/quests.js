// quests.js — the one quest a seed sets, its true clue, and its causal return change.
export const QUESTS = [
  {
    id: 'relic', verb: 'RECOVER THE RELIC', target: 'Sun Relic', glyph: '§',
    place: 'Region 9 · Summit Shrine',
    clue: 'TRUE CLUE: The Sun Relic rests in Region 9. Lifting it melts the frozen ford — the old way home will flood.',
    done: 'Relic lifted. Meltwater roars down: the frozen ford floods, the sealed stair cracks open.',
  },
  {
    id: 'curse', verb: 'BREAK THE CURSE', target: 'Curse Bell', glyph: '§',
    place: 'Region 9 · Summit Shrine',
    clue: 'TRUE CLUE: The Curse Bell hangs in Region 9. Silencing it shakes the peak — snow will bury the ford.',
    done: 'Bell silenced. The peak shudders: an avalanche buries the ford, the sealed stair cracks open.',
  },
  {
    id: 'beast', verb: 'DRIVE OUT THE BEAST', target: 'Horned Beast', glyph: 'B',
    place: 'Region 9 · Summit Lair',
    clue: 'TRUE CLUE: The Horned Beast dens in Region 9 and fears an iron spear. Driving it out stampedes the ford.',
    done: 'Beast driven out. Its stampede collapses the ford; the sealed stair cracks open behind it.',
  },
];
export function questForSeed(seed) { return QUESTS[Math.abs(seed) % QUESTS.length]; }
export function objectiveLine(state) {
  if (state.questDone) return 'OBJECTIVE DONE — return to Region 1 gate (>) alive.';
  return `OBJECTIVE: ${state.quest.verb} — ${state.quest.place}.`;
}
