// Keyboard and mouse state, owned in one place. The game loop reads this
// module; nothing else touches the DOM events. Keys are tracked by their
// physical code so WASD and arrows both work, and `pressed` reports a key
// only on the frame it went down.
const keysDown = new Set();
const keysPressed = new Set();

const mouse = {
  x: 0,
  y: 0,
  down: false,
  clicked: false,
};

function codeOf(event) {
  return event.code;
}

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keysDown.add(codeOf(event));
    keysPressed.add(codeOf(event));
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(codeOf(event))) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keysDown.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    keysDown.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0) return;
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** True while the key is held down. */
export function keyDown(...codes) {
  return codes.some((code) => keysDown.has(code));
}

/** True only on the frame the key went down; consumed by endFrame. */
export function keyPressed(...codes) {
  return codes.some((code) => keysPressed.has(code));
}

/** The movement vector from WASD or the arrow keys, normalised. */
export function moveVector() {
  let x = 0;
  let y = 0;
  if (keyDown('KeyA', 'ArrowLeft')) x -= 1;
  if (keyDown('KeyD', 'ArrowRight')) x += 1;
  if (keyDown('KeyW', 'ArrowUp')) y -= 1;
  if (keyDown('KeyS', 'ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const length = Math.hypot(x, y);
    x /= length;
    y /= length;
  }
  return { x, y };
}

/** The mouse position in canvas pixels. */
export function mousePosition() {
  return { x: mouse.x, y: mouse.y };
}

/** True on the frame the left button went down; consumed by endFrame. */
export function mouseClicked() {
  return mouse.clicked;
}

/** True while the left button is held. */
export function mouseHeld() {
  return mouse.down;
}

/** Clear the per-frame edge state. Call once per frame, after the update. */
export function endFrame() {
  keysPressed.clear();
  mouse.clicked = false;
}
