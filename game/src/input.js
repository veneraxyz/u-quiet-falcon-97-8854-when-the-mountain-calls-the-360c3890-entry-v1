// input.js — keyboard turns (arrows/WASD, 1-5 choices, . wait) and click-to-step.
export const KEY_DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};
export function bindInput(handlers) {
  window.addEventListener('keydown', (ev) => {
    if (KEY_DIRS[ev.key]) { ev.preventDefault(); handlers.move(...KEY_DIRS[ev.key]); }
    else if (['1', '2', '3', '4', '5'].includes(ev.key)) handlers.choose(ev.key);
    else if (ev.key === '.' || ev.key === ' ') { ev.preventDefault(); handlers.wait(); }
    else if (ev.key === 'r' || ev.key === 'R') handlers.restart();
  });
  document.getElementById('map').addEventListener('click', (ev) => {
    const cell = ev.target.closest('[data-x]');
    if (cell) handlers.clickCell(Number(cell.dataset.x), Number(cell.dataset.y));
  });
}
export const CONTROLS_LINE = 'Move: Arrows / WASD / click · Wait: . · Encounter: 1-5 · Restart: R';
