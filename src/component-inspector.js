import * as THREE from 'three';
import { components, routeTypes } from './components.js';
import './component-inspector.css';

export function mountComponentInspector({ host, windowsContainer, routesContainer, camera, onFocus, onOpenChange, getSystemName }) {
  const panel = document.createElement('section');
  panel.className = 'float-window component-inspector';
  panel.id = 'window-piece';
  panel.dataset.window = 'piece';
  panel.hidden = true; // Starts minimized so the 3D view is clean until user selects a marker/piece
  panel.innerHTML = `
    <header class="float-header">
      <div class="float-title-group">
        <span class="piece-badge" id="piece-number">#1</span>
        <div>
          <strong id="piece-heading">Ficha del componente</strong>
          <small id="piece-system">Sistema activo</small>
        </div>
      </div>
      <button type="button" class="win-minimize" data-minimize="piece" title="Minimizar ventana" aria-label="Minimizar ficha de componente">—</button>
    </header>
    <div class="float-body">
      <label class="sr-only" for="component-choice">Elegir pieza numerada</label>
      <select id="component-choice" class="piece-select"></select>

      <div class="piece-sections" aria-live="polite">
        <div class="piece-block highlight">
          <h4>¿Para qué sirve?</h4>
          <p id="component-function"></p>
        </div>
        <div class="piece-block">
          <h4>¿Cómo funciona junto con el sistema?</h4>
          <p id="component-integration"></p>
        </div>
        <div class="piece-meta-grid">
          <div>
            <h5>Conexión en el circuito</h5>
            <p id="component-connection"></p>
          </div>
          <div>
            <h5>Ubicación en el invernadero</h5>
            <p id="component-location"></p>
          </div>
        </div>
      </div>
    </div>
    <footer class="piece-actions">
      <button type="button" class="piece-step-btn" id="piece-prev" title="Pieza anterior">‹ Anterior</button>
      <button type="button" class="piece-focus-btn" id="component-focus">Acercar cámara</button>
      <button type="button" class="piece-step-btn" id="piece-next" title="Siguiente pieza">Siguiente ›</button>
    </footer>`;
  windowsContainer.append(panel);

  // Inject route & marker toggles into the Layers window so everything visual is grouped cleanly
  routesContainer.innerHTML = `
    <div class="routes-group">
      <span class="routes-title">Trazados y numeración</span>
      <label class="switch-row compact">Marcadores numerados (1, 2…)<input class="switch" type="checkbox" id="component-markers" checked></label>
      <div class="route-chips">
        ${Object.entries(routeTypes).map(([id, route]) => `
          <label class="route-chip">
            <input type="checkbox" data-route="${id}" ${id === 'hydraulic' ? 'checked' : ''}>
            <i style="--route:${route.color}" aria-hidden="true"></i>${route.name}
          </label>`).join('')}
      </div>
    </div>`;

  const overlay = document.createElement('div');
  overlay.className = 'component-markers';
  overlay.setAttribute('aria-label', 'Piezas numeradas del modelo 3D');
  host.append(overlay);

  const choice = panel.querySelector('#component-choice');
  const focusBtn = panel.querySelector('#component-focus');
  const prevBtn = panel.querySelector('#piece-prev');
  const nextBtn = panel.querySelector('#piece-next');
  const badgeNode = panel.querySelector('#piece-number');
  const headingNode = panel.querySelector('#piece-heading');
  const sysNode = panel.querySelector('#piece-system');
  const fnNode = panel.querySelector('#component-function');
  const intNode = panel.querySelector('#component-integration');
  const connNode = panel.querySelector('#component-connection');
  const locNode = panel.querySelector('#component-location');

  const toggleMarkers = routesContainer.querySelector('#component-markers');
  const routeToggles = [...routesContainer.querySelectorAll('[data-route]')];
  const position = new THREE.Vector3();

  let equipment;
  let markers = [];
  let orderedIds = [];
  let selected = 'tank';

  function setOpen(open) {
    panel.hidden = !open;
    onOpenChange?.(open, getSummaryLabel());
  }

  function getSummaryLabel() {
    const idx = orderedIds.indexOf(selected);
    return idx >= 0 ? `Ficha (#${idx + 1})` : 'Ficha de pieza';
  }

  function select(id, { shouldFocus = false, openWindow = true } = {}) {
    if (!equipment?.points.has(id)) return false;
    selected = id;
    choice.value = id;
    const idx = orderedIds.indexOf(id);
    const entries = equipment.entries ?? components;
    const [name, location, purpose, connection, integration] = entries[id];

    badgeNode.textContent = `#${idx + 1}`;
    headingNode.textContent = name;
    sysNode.textContent = `Integrado en: ${getSystemName()}`;
    fnNode.textContent = purpose;
    intNode.textContent = integration || connection;
    connNode.textContent = connection;
    locNode.textContent = location;

    markers.forEach(marker => marker.node.setAttribute('aria-pressed', String(marker.id === id)));

    if (openWindow) setOpen(true);
    else onOpenChange?.(!panel.hidden, getSummaryLabel());

    if (shouldFocus) onFocus(equipment.points.get(id), id);
    return true;
  }

  function stepPiece(delta) {
    if (!orderedIds.length) return;
    const idx = orderedIds.indexOf(selected);
    const nextIdx = (idx + delta + orderedIds.length) % orderedIds.length;
    select(orderedIds[nextIdx], { shouldFocus: true, openWindow: true });
  }

  function syncRoutes() {
    if (!equipment) return;
    routeToggles.forEach(input => equipment.routes[input.dataset.route].visible = input.checked);
  }

  choice.addEventListener('change', () => select(choice.value, { shouldFocus: false, openWindow: true }));
  focusBtn.addEventListener('click', () => select(selected, { shouldFocus: true, openWindow: true }));
  prevBtn.addEventListener('click', () => stepPiece(-1));
  nextBtn.addEventListener('click', () => stepPiece(1));
  routeToggles.forEach(input => input.addEventListener('change', syncRoutes));
  toggleMarkers.addEventListener('change', () => overlay.hidden = !toggleMarkers.checked);

  function setEquipment(model) {
    equipment = model;
    choice.replaceChildren();
    overlay.replaceChildren();
    markers = [];
    orderedIds = [];
    let count = 0;

    Object.entries(model.entries ?? components).forEach(([id, [name]]) => {
      if (!model.points.has(id)) return;
      count += 1;
      orderedIds.push(id);
      const option = new Option(`${count}. ${name}`, id);
      choice.add(option);

      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'component-marker';
      node.textContent = String(count);
      node.title = `${count}. ${name} (pulsa para ver cómo funciona)`;
      node.setAttribute('aria-label', `${count}. ${name}`);
      node.addEventListener('click', () => select(id, { shouldFocus: false, openWindow: true }));
      overlay.append(node);
      markers.push({ id, node, point: model.points.get(id) });
    });

    syncRoutes();
    const targetId = model.points.has(selected) ? selected : orderedIds[0];
    select(targetId, { shouldFocus: false, openWindow: !panel.hidden });
  }

  let width = 0, height = 0;
  function resize(w, h) {
    width = w;
    height = h;
  }

  function draw() {
    if (!equipment || !toggleMarkers.checked || !width || !height) return;
    const taken = [];
    const primary = markers.find(marker => marker.id === selected);
    for (const marker of [primary, ...markers.filter(item => item !== primary)]) {
      if (!marker) continue;
      const visible = marker.point.group.parent.visible;
      position.copy(marker.point.anchor).project(camera);
      const x = (position.x + 1) * width * .5;
      const y = (1 - position.y) * height * .5;
      const inFrame = visible && position.z > -1 && position.z < 1
        && x > 18 && x < width - 18 && y > 68 && y < height - 88;
      const overlap = taken.some(([a, b]) => Math.abs(x - a) < 24 && Math.abs(y - b) < 24);
      marker.node.hidden = !inFrame || overlap;
      if (marker.node.hidden) continue;
      marker.node.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
      taken.push([x, y]);
    }
  }

  return {
    select: (id, shouldFocus = false, openWindow = true) => select(id, { shouldFocus, openWindow }),
    setEquipment,
    setOpen,
    get isOpen() { return !panel.hidden; },
    getSummaryLabel,
    draw,
    resize,
  };
}
