import * as THREE from 'three';
import './view-navigation.css';

const keys = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'up', KeyQ: 'down',
};
const steps = [
  ['left', 'Izquierda', '←'], ['forward', 'Avanzar', '↑'], ['right', 'Derecha', '→'],
  ['down', 'Bajar', '−'], ['back', 'Retroceder', '↓'], ['up', 'Subir', '+'],
];

export function mountViewNavigation({ host, camera, controls, size, onModeChange, onOverview }) {
  const canvas = controls.domElement;
  canvas.tabIndex = 0;
  const panel = document.createElement('div');
  panel.className = 'view-navigation';
  panel.innerHTML = `
    <div class="view-modes" role="group" aria-label="Navegación 3D">
      <button type="button" data-mode="orbit" aria-pressed="true">Girar</button>
      <button type="button" data-mode="pan" aria-pressed="false">Desplazar</button>
      <button type="button" data-mode="walk" aria-pressed="false">Recorrer</button>
    </div>
    <div class="walk-pad" role="group" aria-label="Moverse por el modelo" hidden>
      ${steps.map(([id, label, symbol]) => `<button type="button" data-step="${id}" aria-label="${label}" title="${label}">${symbol}</button>`).join('')}
    </div>`;
  host.append(panel);
  const help = host.querySelector('.help');
  const pad = panel.querySelector('.walk-pad');
  const buttons = [...panel.querySelectorAll('[data-mode]')];
  const direction = new THREE.Vector3();
  const lateral = new THREE.Vector3();
  const movement = new THREE.Vector3();
  const heldKeys = new Map();
  const heldButtons = new Map();
  const walkRotation = new THREE.Euler(0, 0, 0, 'YXZ');
  let mode = 'orbit';
  let drag = null;
  let lastTime = 0;

  function move(actions, distance) {
    direction.set(-Math.sin(walkRotation.y), 0, -Math.cos(walkRotation.y));
    lateral.set(-direction.z, 0, direction.x);
    movement.set(0, 0, 0);
    if (actions.has('forward')) movement.add(direction);
    if (actions.has('back')) movement.sub(direction);
    if (actions.has('right')) movement.add(lateral);
    if (actions.has('left')) movement.sub(lateral);
    if (actions.has('up')) movement.y += 1;
    if (actions.has('down')) movement.y -= 1;
    camera.position.addScaledVector(movement.normalize(), distance);
    const { length, width, height } = size();
    const mini = length < 1;
    const margin = mini ? .85 : 3.4;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -length / 2 - margin, length / 2 + margin);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -width / 2 - margin, width / 2 + margin);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, mini ? .06 : .16, height + (mini ? .75 : 2.6));
  }

  function enterWalk() {
    const { length } = size();
    const mini = length < 1;
    const full = length > 2;
    camera.position.set(length / 2 + (mini ? .35 : full ? 1.2 : .95), mini ? .28 : full ? 1.5 : .86, 0);
    walkRotation.set(-.13, Math.PI / 2, 0);
    camera.quaternion.setFromEuler(walkRotation);
  }

  function setMode(next, { resetWalk = true } = {}) {
    mode = next;
    drag = null;
    heldKeys.clear();
    heldButtons.clear();
    controls.enabled = mode !== 'walk';
    controls.mouseButtons.LEFT = mode === 'pan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.touches.ONE = mode === 'pan' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.zoomToCursor = true;
    pad.hidden = mode !== 'walk';
    host.dataset.navigation = mode;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    help.textContent = {
      orbit: 'Arrastra para girar · Rueda para acercar · Botón derecho para desplazar',
      pan: 'Arrastra para desplazar · Rueda para acercar',
      walk: 'Arrastra para mirar · Usa WASD, las flechas o los botones para moverte',
    }[mode];
    onModeChange(mode);
    if (mode === 'walk' && resetWalk) enterWalk();
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    const next = button.dataset.mode;
    if (next === mode) return;
    const wasWalking = mode === 'walk';
    setMode(next);
    if (wasWalking) onOverview();
    if (mode === 'walk') canvas.focus({ preventScroll: true });
  }));

  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'walk' || event.button !== 0 || drag) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    walkRotation.y -= (event.clientX - drag.x) * .005;
    walkRotation.x = THREE.MathUtils.clamp(walkRotation.x - (event.clientY - drag.y) * .005, -1.48, 1.48);
    camera.quaternion.setFromEuler(walkRotation);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', event => {
    if (mode !== 'walk' || !keys[event.code] || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (!heldKeys.has(event.code)) move(new Set([keys[event.code]]), size().length < 1 ? .017 : .055);
    heldKeys.set(event.code, keys[event.code]);
  });
  canvas.addEventListener('keyup', event => heldKeys.delete(event.code));
  canvas.addEventListener('blur', () => heldKeys.clear());
  window.addEventListener('blur', () => {
    heldKeys.clear();
    heldButtons.clear();
  });

  for (const button of pad.querySelectorAll('button')) {
    button.addEventListener('pointerdown', event => {
      button.setPointerCapture(event.pointerId);
      heldButtons.set(event.pointerId, button.dataset.step);
      move(new Set([button.dataset.step]), size().length < 1 ? .034 : .10);
    });
    button.addEventListener('lostpointercapture', event => heldButtons.delete(event.pointerId));
    button.addEventListener('click', event => {
      if (event.detail === 0) move(new Set([button.dataset.step]), size().length < 1 ? .05 : .18);
    });
  }

  function update(time) {
    const delta = Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    if (mode !== 'walk' || (!heldKeys.size && !heldButtons.size)) return;
    const { length } = size();
    const speed = length < 1 ? .31 : length > 2 ? 1.65 : .95;
    move(new Set([...heldKeys.values(), ...heldButtons.values()]), delta * speed);
  }

  setMode('orbit');
  return { get mode() { return mode; }, setMode, enterWalk, update };
}
