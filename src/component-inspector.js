import * as THREE from 'three';
import { components, routeTypes } from './components.js';
import './component-inspector.css';

export function mountComponentInspector({ host, camera, onFocus }) {
  const panel = document.createElement('section');
  panel.className = 'card component-inspector';
  panel.id = 'componentes';
  panel.innerHTML = `
    <h2>Componentes y conexiones</h2>
    <label class="component-label" for="component-choice">Componente</label>
    <select id="component-choice"></select>
    <div class="component-detail" aria-live="polite">
      <dl>
        <dt>Ubicación</dt><dd id="component-location"></dd>
        <dt>Función</dt><dd id="component-function"></dd>
        <dt>Conexión</dt><dd id="component-connection"></dd>
      </dl>
    </div>
    <button id="component-focus" type="button">Acercar al componente</button>
    <fieldset class="component-routes">
      <legend>Trazados en el modelo</legend>
      ${Object.entries(routeTypes).map(([id, route]) => `<label><input type="checkbox" data-route="${id}" ${id === 'hydraulic' ? 'checked' : ''}><i style="--route:${route.color}" aria-hidden="true"></i>${route.name}</label>`).join('')}
      <label><input type="checkbox" id="component-markers" checked>Marcadores numerados</label>
    </fieldset>
    <p class="note">Montaje conceptual. Las piezas pequeñas se amplían para poder verlas. Los trazados muestran recorridos y funciones.</p>`;
  document.querySelector('.sidebar').prepend(panel);
  const overlay = document.createElement('div');
  overlay.className = 'component-markers';
  overlay.setAttribute('aria-label', 'Ubicación de los componentes');
  host.append(overlay);
  const caption = document.createElement('a');
  caption.href = '#componentes';
  caption.className = 'component-caption';
  host.append(caption);

  const choice = panel.querySelector('select');
  const focus = panel.querySelector('#component-focus');
  const toggleMarkers = panel.querySelector('#component-markers');
  const routeToggles = [...panel.querySelectorAll('[data-route]')];
  const detail = panel.querySelector('.component-detail');
  const position = new THREE.Vector3();
  let equipment;
  let markers = [];
  let selected = 'tank';

  function select(id, shouldFocus = false) {
    if (!equipment?.points.has(id)) return false;
    selected = id;
    choice.value = id;
    const data = (equipment.entries ?? components)[id];
    caption.textContent = `${choice.selectedOptions[0].text} · Ver ficha`;
    detail.querySelectorAll('dd').forEach((field, i) => field.textContent = data[i + 1]);
    markers.forEach(marker => marker.node.setAttribute('aria-pressed', String(marker.id === id)));
    if (shouldFocus) onFocus(equipment.points.get(id), id);
    return true;
  }

  function syncRoutes() {
    if (!equipment) return;
    routeToggles.forEach(input => equipment.routes[input.dataset.route].visible = input.checked);
  }

  choice.addEventListener('change', () => select(choice.value));
  focus.addEventListener('click', () => select(selected, true));
  routeToggles.forEach(input => input.addEventListener('change', syncRoutes));
  toggleMarkers.addEventListener('change', () => overlay.hidden = !toggleMarkers.checked);

  function setEquipment(model) {
    equipment = model;
    choice.replaceChildren();
    overlay.replaceChildren();
    markers = [];
    let count = 0;
    Object.entries(model.entries ?? components).forEach(([id, [name]]) => {
      if (!model.points.has(id)) return;
      count += 1;
      const option = new Option(`${count}. ${name}`, id);
      choice.add(option);
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'component-marker';
      node.textContent = String(count);
      node.title = name;
      node.setAttribute('aria-label', `${count}. ${name}`);
      node.addEventListener('click', () => select(id));
      overlay.append(node);
      markers.push({ id, node, point: model.points.get(id) });
    });
    syncRoutes();
    select(model.points.has(selected) ? selected : 'tank');
  }

  let width = 0, height = 0;
  function resize(w, h) {
    width = w;
    height = h;
  }
  function draw() {
    if (!equipment || !toggleMarkers.checked) return;
    const taken = [];
    const primary = markers.find(marker => marker.id === selected);
    for (const marker of [primary, ...markers.filter(item => item !== primary)]) {
      const visible = marker.point.group.parent.visible;
      position.copy(marker.point.anchor).project(camera);
      const x = (position.x + 1) * width * .5;
      const y = (1 - position.y) * height * .5;
      const inFrame = visible && position.z > -1 && position.z < 1
        && x > 16 && x < width - 16 && y > 67 && y < height - 105;
      const overlap = taken.some(([a, b]) => Math.abs(x - a) < 23 && Math.abs(y - b) < 23);
      marker.node.hidden = !inFrame || overlap;
      if (marker.node.hidden) continue;
      marker.node.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
      taken.push([x, y]);
    }
  }
  return { select, setEquipment, draw, resize };
}
