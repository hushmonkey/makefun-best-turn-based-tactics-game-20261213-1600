// Input handling
export const ACTION_CONFIRM = 1;
export const ACTION_CANCEL = 2;
export const ACTION_PAUSE = 4;
export const ACTION_UP = 8;
export const ACTION_DOWN = 16;
export const ACTION_LEFT = 32;
export const ACTION_RIGHT = 64;

export function createInput(canvas) {
  const keys = new Set();
  const actions = 0;
  let mouseX = 0, mouseY = 0;
  let mouseDown = false;

  function onKeyDown(e) {
    keys.add(e.code);
    // Prevent default for game keys
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','Escape','KeyZ','KeyX'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }

  function onMouseDown(e) {
    if (e.button === 0) mouseDown = true;
  }

  function onMouseUp(e) {
    if (e.button === 0) mouseDown = false;
  }

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function takeActions() {
    let result = 0;
    if (keys.has('Space') || keys.has('Enter') || keys.has('KeyZ')) result |= ACTION_CONFIRM;
    if (keys.has('Escape') || keys.has('KeyX')) result |= ACTION_CANCEL;
    if (keys.has('KeyP')) result |= ACTION_PAUSE;
    if (keys.has('ArrowUp') || keys.has('KeyW')) result |= ACTION_UP;
    if (keys.has('ArrowDown') || keys.has('KeyS')) result |= ACTION_DOWN;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) result |= ACTION_LEFT;
    if (keys.has('ArrowRight') || keys.has('KeyD')) result |= ACTION_RIGHT;
    // Clear one-shot keys
    keys.delete('Space'); keys.delete('Enter'); keys.delete('KeyZ');
    keys.delete('Escape'); keys.delete('KeyX'); keys.delete('KeyP');
    return result;
  }

  function getMouseGridPos(cellSize, offsetX = 0, offsetY = 0) {
    return {
      x: Math.floor((mouseX - offsetX) / cellSize),
      y: Math.floor((mouseY - offsetY) / cellSize),
    };
  }

  function isMouseDown() {
    return mouseDown;
  }

  function destroy() {
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  return { takeActions, getMouseGridPos, isMouseDown, destroy, get mouseX() { return mouseX; }, get mouseY() { return mouseY; } };
}