import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';
import { mountPlanner } from './planner.js';
import { createDesign, designs, modelSize } from './designs.js';
import { cultivationSystems, systemOrder } from './cultivation-data.js';
import { mountComponentInspector } from './component-inspector.js';
import { mountViewNavigation } from './view-navigation.js';
import { mountLearningGuide } from './learning-guide.js';
import './designs.css';

const systemIcons = {
  pyramid: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4L3 23h22L14 4z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="14" r="2" fill="currentColor"/><circle cx="20" cy="14" r="2" fill="currentColor"/><circle cx="5.5" cy="19" r="2" fill="currentColor"/><circle cx="22.5" cy="19" r="2" fill="currentColor"/><rect x="9" y="21" width="10" height="4" rx="1" fill="currentColor" opacity=".35"/></svg>`,
  tower: `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="11" y="3" width="6" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 8L8 6m3 6L8 10m3 6l-3-2M17 8l3-2m-3 6l3-2m-3 6l3-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="8.5" y="20" width="11" height="5.5" rx="1.5" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.6"/></svg>`,
  wall: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 4v20M22 4v20" stroke="currentColor" stroke-width="1.8" opacity=".45"/><rect x="4" y="6" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="12.2" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="18.4" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  pots: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 17h7l-1.2 6H6.2L5 17zm11 0h7l-1.2 6h-4.6L16 17z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 17v-4m0 0c-2-2-3-1-3-3 2 0 3 1 3 3zm0 0c2-2 3-1 3-3-2 0-3 1-3 3zm11 4v-4m0 0c-2-2-3-1-3-3 2 0 3 1 3 3zm0 0c2-2 3-1 3-3-2 0-3 1-3 3z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
};

document.querySelector('#app').innerHTML = `
<header>
  <div class="brand"><span>♧</span> raíz.</div>
  <nav aria-label="Secciones">
    <a href="#modelo">Modelo 3D</a>
    <a href="#guia-cultivos">Guía de cultivos</a>
    <a href="#componentes">Riego y electrónica</a>
    <a href="#materiales">Materiales y tareas</a>
  </nav>
  <div class="location">Pescador, Caldono · <b>Cauca, Colombia</b></div>
</header>
<main>
  <section class="intro" id="modelo">
    <div>
      <div class="eyebrow">Laboratorio interactivo de agricultura en espacios pequeños</div>
      <h1>Explora formas de cultivar dentro de tu invernadero.</h1>
      <p>Modelado 3D detallado de sistemas verticales en PVC, pirámides en "A", canaletas escalonadas y sus circuitos completos de riego y control.</p>
    </div>
    <span class="badge">Plataforma de aprendizaje · v0.2</span>
  </section>

  <section class="design-panel" aria-label="Configuración del sistema de cultivo y del invernadero">
    <div class="system-selector-head">
      <strong>1. Elige el sistema de cultivo interior</strong>
      <a href="#guia-cultivos">Comparar cómo funciona cada uno ↓</a>
    </div>
    <div class="system-cards" role="radiogroup" aria-label="Sistema de cultivo">
      ${systemOrder.map(id => {
        const sys = cultivationSystems[id];
        return `<button type="button" class="system-card" role="radio" data-system="${id}" aria-checked="false">
          <div class="system-card-top">
            <span class="system-icon">${systemIcons[id]}</span>
            <span class="system-cap" data-cap-for="${id}">${sys.capacities.prototype.plants} plantas</span>
          </div>
          <strong>${sys.shortName}</strong>
          <small>${sys.badge}</small>
        </button>`;
      }).join('')}
    </div>
    <div class="design-controls-bar">
      <div class="design-controls">
        <label>2. Escala del invernadero
          <select id="model-size">
            <option value="mini">Mini de mesa · 60 × 40 cm</option>
            <option value="prototype" selected>Prototipo · 2 × 1 m</option>
            <option value="full">Invernadero completo · 6 × 3 m</option>
          </select>
        </label>
        <label>3. Estructura y cubierta
          <select id="model-design">${Object.entries(designs).map(([id, design]) => `<option value="${id}">${design.name}</option>`).join('')}</select>
        </label>
      </div>
      <p id="design-description" aria-live="polite"></p>
    </div>
  </section>

  <section class="workspace">
    <div class="viewer" id="viewer">
      <div class="loading" id="loading">Preparando tu invernadero…</div>
      <div class="viewer-top">
        <div><strong id="viewer-title">Invernadero de guadua</strong><small id="viewer-subtitle"></small></div>
        <span class="pill" id="viewer-pill">Modelo a escala · metros</span>
      </div>
      <div class="help">Arrastra para girar · Rueda para acercar · Pulsa un componente</div>
      <div class="toolbar" role="group" aria-label="Vistas del modelo">
        <button class="on" data-view="perspective">Perspectiva</button>
        <button data-view="top">Superior</button>
        <button data-view="front">Frontal</button>
        <button id="reset" aria-label="Restablecer vista">↺</button>
      </div>
      <div class="compass" title="Orientación ilustrativa">N</div>
    </div>

    <aside class="sidebar">
      <section class="card">
        <h2>Espacio y capacidad <span>ESCALA 1:1</span></h2>
        <div class="dimensions">
          <div><b>2,0 <small style="display:inline">m</small></b><small>Largo</small></div>
          <div><b>1,0 <small style="display:inline">m</small></b><small>Ancho</small></div>
          <div><b>1,5 <small style="display:inline">m</small></b><small>Alto</small></div>
        </div>
        <div class="yield-metrics">
          <div><span id="metric-plants">60 plantas</span><small>Capacidad estimada</small></div>
          <div><span id="metric-water">85 – 90 %</span><small>Ahorro de agua</small></div>
        </div>
        <p class="note" id="dimensions-note">Altura adaptada al sistema interior.</p>
      </section>

      <section class="card">
        <h2>Explora por capas</h2>
        <label class="switch-row">Cubierta transparente<input class="switch" id="cover" type="checkbox" checked></label>
        <label class="switch-row">Plantas y raíces<input class="switch" id="plants" type="checkbox" checked></label>
        <label class="switch-row">Sistema de riego<input class="switch" id="irrigation" type="checkbox" checked></label>
        <label class="switch-row" id="cutaway-row">Corte didáctico (interior)<input class="switch" id="cutaway" type="checkbox"></label>
        <label class="switch-row">Medidas de referencia<input class="switch" id="dimensions" type="checkbox" checked></label>
        <label class="switch-row">Simular riego<input class="switch" id="water" type="checkbox"></label>
        <p class="note">Activa «Corte didáctico» y «Simular riego» para ver circular el agua por dentro de tubos y tanques.</p>
      </section>

      <section class="card detail" aria-live="polite">
        <div class="tag" id="detail-tag">Sistema activo</div>
        <h3 id="detail-title">Una estructura con raíces</h3>
        <p id="detail-text"></p>
        <p class="hint" id="detail-hint">Selecciona cualquier pieza o marcador numerado en el visor 3D.</p>
      </section>
    </aside>
  </section>

  <section class="bottom">
    <div class="feature"><span class="icon">△</span><div><strong id="feat-1-title">Aprovechamiento vertical</strong><p id="feat-1-text">Multiplica las plantas por metro cuadrado cuidando la luz solar.</p></div></div>
    <div class="feature"><span class="icon">💧</span><div><strong id="feat-2-title">Anatomía del riego</strong><p id="feat-2-text">Cascada en zigzag, lluvia interna en PVC o goteo escalonado.</p></div></div>
    <div class="feature"><span class="icon">⌁</span><div><strong id="feat-3-title">Control con ESP32</strong><p id="feat-3-text">Sensores de nivel, ambiente y solución adaptados a cada cultivo.</p></div></div>
  </section>

  <section id="guia-cultivos" aria-labelledby="guide-title"></section>
  <section id="materiales" aria-labelledby="planner-title"></section>
  <footer>
    <span>RAÍZ · Laboratorio de cultivo y aprendizaje en invernadero</span>
    <span>Diseño didáctico orientativo. Pendientes, caudales, cargas de peso y uniones deben validarse al construir.</span>
  </footer>
</main>`;

const planner = mountPlanner(document.querySelector('#materiales'));

const host = document.querySelector('#viewer');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); }
catch { document.querySelector('#loading').innerHTML = 'No se pudo iniciar WebGL. Abre esta página en un navegador con aceleración gráfica.'; throw new Error('WebGL no disponible'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor('#eaf0e8');
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
host.prepend(renderer.domElement);
renderer.domElement.setAttribute('role', 'img');
document.querySelector('#loading').remove();

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#eaf0e8', 9, 19);
const camera = new THREE.PerspectiveCamera(38, 1, .05, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = .07;
controls.minDistance = 1.5;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI / 2 - .025;
controls.target.set(0, .58, 0);
camera.position.set(3.7, 2.9, 3.8);

scene.add(new THREE.HemisphereLight('#ffffff', '#7b8e63', 2.3));
const sun = new THREE.DirectionalLight('#fff4d7', 3.2);
sun.position.set(-3, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -4;
sun.shadow.camera.right = 4;
sun.shadow.camera.top = 4;
sun.shadow.camera.bottom = -4;
sun.shadow.normalBias = .025;
scene.add(sun);
const fill = new THREE.DirectionalLight('#e7f3ff', 1);
fill.position.set(4, 2, -3);
scene.add(fill);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: '#eaf0e8', roughness: .8 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.055;
ground.receiveShadow = true;
scene.add(ground);

const params = new URLSearchParams(location.search);
const sizeSelect = document.querySelector('#model-size');
const designSelect = document.querySelector('#model-design');
if (['mini', 'prototype', 'full'].includes(params.get('escala'))) sizeSelect.value = params.get('escala');
let currentSystem = systemOrder.includes(params.get('sistema')) ? params.get('sistema') : 'pyramid';

let watering = false;
let cutaway = false;
let active = null;
let transition = null;

const formatMeters = value => value.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const waterToggle = document.querySelector('#water');
const cutawayToggle = document.querySelector('#cutaway');
const cutawayRow = document.querySelector('#cutaway-row');

waterToggle.addEventListener('change', () => {
  watering = waterToggle.checked;
  if (watering) {
    document.querySelector('#irrigation').checked = true;
    active.layers.irrigation.visible = true;
  }
  for (const d of active.drips) d.visible = watering;
});

cutawayToggle.addEventListener('change', () => {
  cutaway = cutawayToggle.checked;
  active?.setCutaway(cutaway);
});

const layerNames = ['cover', 'plants', 'irrigation', 'dimensions'];
for (const name of layerNames) {
  document.querySelector('#' + name).addEventListener('change', e => {
    active.layers[name].visible = e.target.checked;
    if (name === 'irrigation' && !e.target.checked) {
      waterToggle.checked = false;
      watering = false;
      active.drips.forEach(d => d.visible = false);
    }
  });
}

const inspector = mountComponentInspector({ host, camera, onFocus: focusComponent });
const navigation = mountViewNavigation({
  host,
  camera,
  controls,
  size: () => modelSize(sizeSelect.value, designSelect.value, currentSystem),
  onModeChange: mode => {
    transition = null;
    if (mode === 'walk') clearViewSelection();
  },
  onOverview: () => setView('perspective', true),
});

const internalCutawayParts = new Set(['riser', 'diffuser', 'roots']);

function focusComponent(point, id) {
  if (navigation.mode === 'walk') {
    const direction = camera.getWorldDirection(new THREE.Vector3());
    controls.target.copy(camera.position).add(direction);
    navigation.setMode('orbit');
  }
  if (point.group.parent === active.layers.irrigation && !active.layers.irrigation.visible) {
    document.querySelector('#irrigation').checked = true;
    active.layers.irrigation.visible = true;
  }
  if (active.hasCutaway && (internalCutawayParts.has(id) || (id === 'pump' && (currentSystem === 'tower' || currentSystem === 'pyramid')))) {
    cutaway = true;
    cutawayToggle.checked = true;
    active.setCutaway(true);
  }
  const distance = Math.max(sizeSelect.value === 'mini' ? .18 : .31, point.radius * 3.4);
  const target = point.center.clone();
  const direction = new THREE.Vector3(id === 'fan' ? .6 : .36, .45, 1).normalize();
  controls.minDistance = sizeSelect.value === 'mini' ? .09 : .13;
  animateCamera(target.clone().addScaledVector(direction, distance), target);
  clearViewSelection();
  if (matchMedia('(max-width: 760px)').matches) host.scrollIntoView({ block: 'start' });
}

const guide = mountLearningGuide(document.querySelector('#guia-cultivos'), {
  onSelectSystem: (sysId, { scrollTo3d = false } = {}) => {
    setSystem(sysId);
    if (scrollTo3d) document.querySelector('#modelo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  onInspectComponent: compId => {
    document.querySelector('#viewer').scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => inspector.select(compId, true), 180);
  },
});

function clearViewSelection() {
  document.querySelectorAll('[data-view]').forEach(button => {
    button.classList.remove('on');
    button.setAttribute('aria-pressed', 'false');
  });
}

function animateCamera(to, target) {
  transition = { from: camera.position.clone(), to, target, start: performance.now(), targetFrom: controls.target.clone() };
}

function setView(name, immediate = false) {
  if (navigation.mode === 'walk') {
    navigation.setMode('orbit');
    immediate = true;
  }
  const { length, height } = modelSize(sizeSelect.value, designSelect.value, currentSystem);
  const mini = sizeSelect.value === 'mini';
  const scale = mini ? .34 : Math.max(1, length / 2, height / 1.55);
  const positions = { perspective: [3.7, 2.85, 3.8], top: [0, 5, .001], front: [0, 1.55, 4.8] };
  const to = new THREE.Vector3(...positions[name]).multiplyScalar(scale);
  const target = new THREE.Vector3(0, height * .41, 0);
  controls.minDistance = mini ? .22 : 1.3;
  controls.maxDistance = 9.5 * scale;
  if (immediate) {
    transition = null;
    camera.position.copy(to);
    controls.target.copy(target);
    controls.update();
  } else {
    animateCamera(to, target);
  }
  document.querySelectorAll('[data-view]').forEach(button => {
    const selected = button.dataset.view === name;
    button.classList.toggle('on', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function showDetail(data) {
  ['tag', 'title', 'text', 'hint'].forEach((id, i) => {
    document.querySelector('#detail-' + id).textContent = data[i];
  });
}

function updateSystemCards(size) {
  document.querySelectorAll('[data-system]').forEach(card => {
    const id = card.dataset.system;
    const isSelected = id === currentSystem;
    card.classList.toggle('selected', isSelected);
    card.setAttribute('aria-checked', String(isSelected));
    const capNode = card.querySelector(`[data-cap-for="${id}"]`);
    if (capNode) capNode.textContent = `${cultivationSystems[id].capacities[size].plants} plantas`;
  });
}

function selectDesign({ systemChanged = false } = {}) {
  const style = designSelect.value;
  const size = sizeSelect.value;
  const full = size === 'full';
  const mini = size === 'mini';
  const sys = cultivationSystems[currentSystem];
  const cap = sys.capacities[size];
  const spec = modelSize(size, style, currentSystem);

  if (systemChanged && currentSystem === 'tower') {
    cutaway = true;
    cutawayToggle.checked = true;
  }

  const model = createDesign(size, style, currentSystem);
  if (active) {
    scene.remove(active.root);
    active.dispose();
  }
  active = model;
  scene.add(active.root);

  cutawayToggle.disabled = !active.hasCutaway;
  cutawayRow.classList.toggle('disabled', !active.hasCutaway);
  active.setCutaway(active.hasCutaway && cutaway);

  inspector.setEquipment(active.equipment);
  layerNames.forEach(name => active.layers[name].visible = document.getElementById(name).checked);
  active.drips.forEach(drop => drop.visible = watering);

  updateSystemCards(size);
  guide.render(currentSystem, size);

  document.querySelector('#viewer-title').textContent = `${sys.shortName} · ${designs[style].name}`;
  document.querySelector('#viewer-subtitle').textContent = cap.subtitle;
  document.querySelector('#viewer-pill').textContent = mini ? 'Maqueta en centímetros' : 'Modelo a escala · metros';
  renderer.domElement.setAttribute('aria-label', `Modelo 3D: ${sys.name} en invernadero ${designs[style].name}`);

  document.querySelector('.dimensions').querySelectorAll('b').forEach((element, i) => {
    const value = [spec.length, spec.width, spec.height][i];
    element.firstChild.textContent = (mini ? Math.round(value * 100) : formatMeters(value)) + ' ';
    element.querySelector('small').textContent = mini ? 'cm' : 'm';
  });
  document.querySelector('#metric-plants').textContent = `${cap.plants} plantas`;
  document.querySelector('#metric-water').textContent = sys.waterSaving.split(' (')[0];
  document.querySelector('#dimensions-note').textContent = cap.detail;
  document.querySelector('#design-description').textContent = `${sys.description} Cubierta: ${designs[style].description}`;

  document.querySelector('#feat-1-title').textContent = sys.shortName;
  document.querySelector('#feat-1-text').textContent = cap.summary;
  document.querySelector('#feat-2-title').textContent = `Riego · ${sys.waterSaving}`;
  document.querySelector('#feat-2-text').textContent = sys.education.irrigationSteps[3]?.title.replace(/^\d+\.\s*/, '') ?? 'Entrega localizada a las raíces.';
  document.querySelector('#feat-3-title').textContent = `Exposición · ${sys.sunExposure.split(' ')[0]}`;
  document.querySelector('#feat-3-text').textContent = `Tolerancia sin red eléctrica: ${sys.powerTolerance.toLowerCase()}.`;

  showDetail([
    sys.badge,
    sys.name,
    cap.detail,
    active.hasCutaway
      ? 'Usa «Corte didáctico» y «Simular riego» para inspeccionar el flujo de agua y las raíces por dentro.'
      : 'Selecciona cualquier pieza del modelo 3D para consultar su función.',
  ]);

  const range = mini ? 2 : full ? 10 : 4.5;
  Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range });
  sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = full ? 24 : 9;
  scene.fog.far = full ? 48 : 19;

  if (navigation.mode === 'walk') navigation.enterWalk();
  else setView(document.querySelector('[data-view].on')?.dataset.view ?? 'perspective', true);
}

function setSystem(nextId) {
  if (!cultivationSystems[nextId]) return;
  const changed = nextId !== currentSystem;
  currentSystem = nextId;
  selectDesign({ systemChanged: changed });
}

document.querySelectorAll('[data-system]').forEach(card => {
  card.addEventListener('click', () => setSystem(card.dataset.system));
});
sizeSelect.addEventListener('change', () => selectDesign());
designSelect.addEventListener('change', () => selectDesign());

// Initialize default view and load matching materials preset if localStorage was untouched
if (!localStorage.getItem('raiz-project-planner-v1')) {
  planner.loadPreset(currentSystem, false);
}
selectDesign({ systemChanged: true });

document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
document.querySelector('#reset').addEventListener('click', () => setView('perspective'));
controls.addEventListener('start', () => { transition = null; });

const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
let down;
renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', event => {
  if (!down || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(active.pickable).filter(hit => hit.object.visible && hit.object.parent?.visible !== false);
  const frontComponent = hits.find(hit => active.equipment.points.has(hit.object.userData.key)
    && hit.distance <= (hits.find(other => !other.object.material.transparent)?.distance ?? Infinity) + .015);
  const hit = frontComponent ?? hits[0];
  if (!hit) return;
  const key = hit.object.userData.key;
  if (!inspector.select(key) && active.details[key]) showDetail(active.details[key]);
});

function resize() {
  const { width, height } = host.getBoundingClientRect();
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  inspector.resize(width, height);
}
new ResizeObserver(resize).observe(host);
resize();

renderer.setAnimationLoop(time => {
  if (transition) {
    const progress = THREE.MathUtils.clamp((time - transition.start) / 650, 0, 1);
    const eased = 1 - (1 - progress) ** 3;
    camera.position.lerpVectors(transition.from, transition.to, eased);
    controls.target.lerpVectors(transition.targetFrom, transition.target, eased);
    if (progress === 1) transition = null;
  }
  if (watering) {
    for (const drop of active.drips) {
      const { startY, phase, fall } = drop.userData;
      drop.position.y = startY - ((time / 900 + phase) % 1) * fall;
    }
  }
  navigation.update(time);
  if (navigation.mode !== 'walk') controls.update();
  renderer.render(scene, camera);
  inspector.draw();
});
