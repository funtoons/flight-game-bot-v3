// Keyboard and mouse for Langit Biru. Arrow keys fly the plane, W and S
// work the throttle, a mouse drag steers the same way, and single keys
// switch camera, pause, restart, mute, and drop the cargo.

export function makeControls() {
  return {
    keys: new Set(),
    pitchInput: 0,
    bankInput: 0,
    throttleChange: 0,
    dragBank: 0,
    dragPitch: 0,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    pressed: new Set(),
  };
}

export function attachControls(canvas, controls, actions) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      controls.pressed.add(event.code);
      if (event.code === 'KeyC') actions.toggleCamera();
      if (event.code === 'KeyP') actions.togglePause();
      if (event.code === 'KeyR') actions.restart();
      if (event.code === 'KeyM') actions.toggleMute();
      if (event.code === 'Space') actions.dropCargo();
      if (event.code === 'Enter') actions.start();
    }
    controls.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    controls.keys.delete(event.code);
  });
  canvas.addEventListener('pointerdown', (event) => {
    controls.dragging = true;
    controls.lastPointerX = event.clientX;
    controls.lastPointerY = event.clientY;
    actions.start();
  });
  window.addEventListener('pointermove', (event) => {
    if (!controls.dragging) return;
    const dx = event.clientX - controls.lastPointerX;
    const dy = event.clientY - controls.lastPointerY;
    controls.lastPointerX = event.clientX;
    controls.lastPointerY = event.clientY;
    controls.dragBank = Math.max(-1, Math.min(1, controls.dragBank + dx * 0.004));
    controls.dragPitch = Math.max(-1, Math.min(1, controls.dragPitch + dy * 0.004));
  });
  window.addEventListener('pointerup', () => {
    controls.dragging = false;
    controls.dragBank = 0;
    controls.dragPitch = 0;
  });
  window.addEventListener('blur', () => {
    controls.keys.clear();
    controls.dragging = false;
  });
}

export function readFlightInputs(controls) {
  const keys = controls.keys;
  let pitch = 0;
  let bank = 0;
  let throttle = 0;
  if (keys.has('ArrowUp')) pitch -= 1;
  if (keys.has('ArrowDown')) pitch += 1;
  if (keys.has('ArrowLeft')) bank -= 1;
  if (keys.has('ArrowRight')) bank += 1;
  if (keys.has('KeyW')) throttle += 1;
  if (keys.has('KeyS')) throttle -= 1;
  pitch += controls.dragPitch;
  bank += controls.dragBank;
  controls.pitchInput = Math.max(-1, Math.min(1, pitch));
  controls.bankInput = Math.max(-1, Math.min(1, bank));
  controls.throttleChange = throttle;
  return controls;
}

export function takePressed(controls, code) {
  if (!controls.pressed.has(code)) return false;
  controls.pressed.delete(code);
  return true;
}
