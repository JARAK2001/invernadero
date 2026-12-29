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
  pyramid: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4L3 23h22L14 4z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="14" r="2" fill="currentColor"/><circle cx="20" cy="14" r="2" fill="currentColor"/><circle cx="5.5" cy="19" r="2" fill="currentColor"/><circle cx="22.5" cy="19" r="2" fill="currentColor"/></svg>`,
  tower: `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="11" y="3" width="6" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 8L8 6m3 6L8 10m3 6l-3-2M17 8l3-2m-3 6l3-2m-3 6l3-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="8.5" y="20" width="11" height="5.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  wall: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 4v20M22 4v20" stroke="currentColor" stroke-width="1.8" opacity=".45"/><rect x="4" y="6" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="12.2" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="18.4" width="20" height="3.6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  pots: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 17h7l-1.2 6H6.2L5 17zm11 0h7l-1.2 6h-4.6L16 17z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 17v-4m0 0c-2-2-3-1-3-3 2 0 3 1 3 3zm0 0c2-2 3-1 3-3-2 0-3 1-3 3zm11 4v-4m0 0c-2-2-3-1-3-3 2 0 3 1 3 3zm0 0c2-2 3-1 3-3-2 0-3 1-3 3z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
};

const navIcons = {
  lab: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9l8-4.5M12 12v9m0-9L4 7.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
  guide: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22.5v-17zm16 0A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5v-17z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
  compare: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M7 16V9m5 7V5m5 11v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  materials: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

document.querySelector('#app').innerHTML = `
<div class="app-shell" id="app-shell">
  <aside class="app-sidebar" aria-label="Navegación principal">
    <div class="sidebar-brand-row">
      <div class="brand"><span>♧</span><div class="brand-text"><b>raíz.</b><small>Laboratorio de cultivo</small></div></div>
      <button type="button" class="sidebar-collapse-btn" id="sidebar-toggle" title="Contraer o expandir barra lateral" aria-label="Contraer o expandir barra lateral">«</button>
    </div>

    <div class="sidebar-group">
      <span class="sidebar-label">Apartados</span>
      <nav class="sidebar-nav" aria-label="Secciones de aprendizaje">
        <button type="button" class="nav-item active" data-nav="lab" title="Laboratorio 3D">
          <span class="nav-icon">${navIcons.lab}</span>
          <span class="nav-text">Laboratorio 3D</span>
        </button>
        <button type="button" class="nav-item" data-nav="guide" title="Guía del sistema">
          <span class="nav-icon">${navIcons.guide}</span>
          <span class="nav-text">Guía del sistema</span>
        </button>
        <button type="button" class="nav-item" data-nav="compare" title="Comparar sistemas">
          <span class="nav-icon">${navIcons.compare}</span>
          <span class="nav-text">Comparar sistemas</span>
        </button>
        <button type="button" class="nav-item" data-nav="materials" title="Materiales y tareas">
          <span class="nav-icon">${navIcons.materials}</span>
          <span class="nav-text">Materiales y tareas</span>
        </button>
      </nav>
    </div>

    <div class="sidebar-group sidebar-systems">
      <span class="sidebar-label">Sistema de cultivo</span>
      <div class="sidebar-system-list" role="radiogroup" aria-label="Sistema de cultivo activo">
        ${systemOrder.map(id => {
          const sys = cultivationSystems[id];
          return `<button type="button" class="sys-item" role="radio" data-system="${id}" aria-checked="false" title="${sys.name}">
            <span class="sys-icon">${systemIcons[id]}</span>
            <span class="sys-info">
              <strong>${sys.shortName}</strong>
              <small data-cap-for="${id}">${sys.capacities.prototype.plants} plantas</small>
            </span>
          </button>`;
        }).join('')}
      </div>
    </div>

    <div class="sidebar-footer">
      <span>Pescador, Caldono</span>
      <b>Cauca, Colombia</b>
    </div>
  </aside>

  <div class="app-stage">
    <!-- APARTADO 1: LABORATORIO 3D CON VENTANAS MINIMIZABLES -->
    <section class="stage-view active" id="view-lab" aria-label="Laboratorio 3D del invernadero">
      <div class="viewer" id="viewer">
        <div class="loading" id="loading">Preparando tu invernadero…</div>

        <div class="viewer-info-pill">
          <strong id="viewer-title">Invernadero de guadua</strong>
          <small id="viewer-subtitle"></small>
        </div>

        <!-- Barra superior de ventanas minimizables -->
        <div class="window-dock" role="toolbar" aria-label="Ventanas del invernadero">
          <button type="button" class="dock-btn" data-dock="config" aria-expanded="false" title="Mostrar u ocultar ventana de estructura y medidas">
            <span>⚙</span> <b>Estructura y escala</b>
          </button>
          <button type="button" class="dock-btn" data-dock="layers" aria-expanded="false" title="Mostrar u ocultar ventana de capas y riego">
            <span>◫</span> <b>Capas y riego</b>
          </button>
          <button type="button" class="dock-btn" data-dock="piece" id="dock-piece" aria-expanded="false" title="Mostrar u ocultar ficha del componente seleccionado">
            <span>🔎</span> <b id="dock-piece-label">Ficha de pieza</b>
          </button>
          <button type="button" class="dock-clear" id="minimize-all" title="Minimizar todas las ventanas para despejar el modelo 3D" aria-label="Minimizar todas las ventanas">⊟</button>
        </div>

        <!-- Contenedor lateral de ventanas flotantes minimizables -->
        <div class="floating-windows" id="floating-windows">
          <!-- Ventana 1: Estructura, escala y medidas -->
          <section class="float-window" id="window-config" data-window="config" hidden>
            <header class="float-header">
              <div class="float-title-group">
                <div>
                  <strong>Estructura y escala</strong>
                  <small id="viewer-pill">Modelo a escala · metros</small>
                </div>
              </div>
              <button type="button" class="win-minimize" data-minimize="config" title="Minimizar ventana" aria-label="Minimizar estructura y escala">—</button>
            </header>
            <div class="float-body">
              <div class="float-fields">
                <label>Escala del invernadero
                  <select id="model-size">
                    <option value="mini">Mini de mesa · 60 × 40 cm</option>
                    <option value="prototype" selected>Prototipo · 2 × 1 m</option>
                    <option value="full">Invernadero completo · 6 × 3 m</option>
                  </select>
                </label>
                <label>Cubierta / estructura
                  <select id="model-design">${Object.entries(designs).map(([id, design]) => `<option value="${id}">${design.name}</option>`).join('')}</select>
                </label>
              </div>
              <div class="dimensions compact-dims">
                <div><b>2,0 <small style="display:inline">m</small></b><small>Largo</small></div>
                <div><b>1,0 <small style="display:inline">m</small></b><small>Ancho</small></div>
                <div><b>1,5 <small style="display:inline">m</small></b><small>Alto</small></div>
              </div>
              <div class="yield-metrics">
                <div><span id="metric-plants">60 plantas</span><small>Capacidad</small></div>
                <div><span id="metric-water">85 – 90 %</span><small>Ahorro hídrico</small></div>
              </div>
              <p class="note" id="dimensions-note"></p>
            </div>
          </section>

          <!-- Ventana 2: Capas, corte didáctico y simulación de riego -->
          <section class="float-window" id="window-layers" data-window="layers" hidden>
            <header class="float-header">
              <div class="float-title-group">
                <div>
                  <strong>Capas y simulación</strong>
                  <small>Inspecciona el interior y el flujo</small>
                </div>
              </div>
              <button type="button" class="win-minimize" data-minimize="layers" title="Minimizar ventana" aria-label="Minimizar capas y simulación">—</button>
            </header>
            <div class="float-body">
              <label class="switch-row compact" id="cutaway-row"><span><b>Corte didáctico</b> (ver interior)</span><input class="switch" id="cutaway" type="checkbox"></label>
              <label class="switch-row compact"><span><b>Simular riego</b> (flujo de agua)</span><input class="switch" id="water" type="checkbox"></label>
              <label class="switch-row compact">Cubierta transparente<input class="switch" id="cover" type="checkbox" checked></label>
              <label class="switch-row compact">Plantas y raíces<input class="switch" id="plants" type="checkbox" checked></label>
              <label class="switch-row compact">Tuberías y equipos de riego<input class="switch" id="irrigation" type="checkbox" checked></label>
              <label class="switch-row compact">Medidas de referencia<input class="switch" id="dimensions" type="checkbox" checked></label>
              <div id="routes-slot"></div>
            </div>
          </section>
          <!-- Ventana 3 (Ficha de pieza #N) se monta aquí desde component-inspector.js -->
        </div>

        <!-- Aviso ligero cuando se pulsa una parte general no numerada (techo, estructura, puerta) -->
        <div class="structure-toast" id="structure-toast" hidden aria-live="polite">
          <div>
            <span id="toast-tag">Estructura</span>
            <strong id="toast-title"></strong>
            <p id="toast-text"></p>
          </div>
          <button type="button" id="toast-close" aria-label="Cerrar nota">×</button>
        </div>

        <div class="compass" title="Orientación ilustrativa">N</div>
        <div class="help">Arrastra para girar · Rueda para acercar · Pulsa un número para ver su función</div>
        <div class="toolbar" role="group" aria-label="Vistas de cámara">
          <button class="on" data-view="perspective">Perspectiva</button>
          <button data-view="top">Superior</button>
          <button data-view="front">Frontal</button>
          <button id="reset" aria-label="Restablecer vista">↺</button>
        </div>
      </div>
    </section>

    <!-- APARTADO 2: GUÍA DEL SISTEMA -->
    <section class="stage-view" id="view-guide" hidden aria-labelledby="guide-title"></section>

    <!-- APARTADO 3: COMPARATIVA DE SISTEMAS -->
    <section class="stage-view" id="view-compare" hidden aria-labelledby="compare-title"></section>

    <!-- APARTADO 4: MATERIALES Y TAREAS -->
    <section class="stage-view" id="view-materials" hidden aria-labelledby="planner-title">
      <div class="section-page" id="materiales"></div>
    </section>
  </div>
</div>`;

const appShell = document.querySelector('#app-shell');
const sidebarToggle = document.querySelector('#sidebar-toggle');
const planner = mountPlanner(document.querySelector('#materiales'));

const host = document.querySelector('#viewer');
const windowsContainer = document.querySelector('#floating-windows');
const routesSlot = document.querySelector('#routes-slot');
const toast = document.querySelector('#structure-toast');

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
let currentView = 'lab';

let watering = false;
let cutaway = false;
let active = null;
let transition = null;

const formatMeters = value => value.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const waterToggle = document.querySelector('#water');
const cutawayToggle = document.querySelector('#cutaway');
const cutawayRow = document.querySelector('#cutaway-row');

// Window Management (Minimizable Floating Panels)
const dockButtons = new Map([...document.querySelectorAll('[data-dock]')].map(btn => [btn.dataset.dock, btn]));

function closeOtherWindows(exceptId) {
  for (const id of ['config', 'layers', 'piece']) {
    if (id === exceptId) continue;
    if (id === 'piece') {
      if (inspector?.isOpen) inspector.setOpen(false);
    } else {
      const w = document.querySelector(`[data-window="${id}"]`);
      const d = dockButtons.get(id);
      if (w && !w.hidden) {
        w.hidden = true;
        d?.classList.remove('active');
        d?.setAttribute('aria-expanded', 'false');
      }
    }
  }
}

function setWindowOpen(winId, open) {
  if (open) closeOtherWindows(winId);
  if (winId === 'piece') {
    inspector.setOpen(open);
    return;
  }
  const win = document.querySelector(`[data-window="${winId}"]`);
  const dock = dockButtons.get(winId);
  if (!win || !dock) return;
  win.hidden = !open;
  dock.classList.toggle('active', open);
  dock.setAttribute('aria-expanded', String(open));
}

const inspector = mountComponentInspector({
  host,
  windowsContainer,
  routesContainer: routesSlot,
  camera,
  onFocus: focusComponent,
  getSystemName: () => cultivationSystems[currentSystem].shortName,
  onOpenChange: (isOpen, label) => {
    if (isOpen) closeOtherWindows('piece');
    const dock = dockButtons.get('piece');
    document.querySelector('#dock-piece-label').textContent = label;
    dock.classList.toggle('active', isOpen);
    dock.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) toast.hidden = true;
  },
});

dockButtons.forEach((btn, winId) => {
  btn.addEventListener('click', () => {
    const currentlyOpen = winId === 'piece'
      ? inspector.isOpen
      : !document.querySelector(`[data-window="${winId}"]`).hidden;
    setWindowOpen(winId, !currentlyOpen);
  });
});

windowsContainer.addEventListener('click', e => {
  const minBtn = e.target.closest('[data-minimize]');
  if (minBtn) setWindowOpen(minBtn.dataset.minimize, false);
});

document.querySelector('#minimize-all').addEventListener('click', () => {
  ['config', 'layers', 'piece'].forEach(id => setWindowOpen(id, false));
  toast.hidden = true;
});

document.querySelector('#toast-close').addEventListener('click', () => { toast.hidden = true; });

// App Sidebar & Section View Router
function switchView(viewId) {
  currentView = viewId;
  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === viewId);
  });
  document.querySelectorAll('.stage-view').forEach(sec => {
    const match = sec.id === `view-${viewId}`;
    sec.hidden = !match;
    sec.classList.toggle('active', match);
  });
  if (viewId === 'lab') {
    requestAnimationFrame(resize);
  } else {
    document.querySelector('.app-stage').scrollTo({ top: 0, behavior: 'instant' });
  }
}

document.querySelectorAll('[data-nav]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.nav));
});

sidebarToggle.addEventListener('click', () => {
  const collapsed = appShell.classList.toggle('sidebar-collapsed');
  sidebarToggle.textContent = collapsed ? '»' : '«';
  setTimeout(resize, 210);
});

// Layer & Simulation Switches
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
}

const guide = mountLearningGuide({
  guideSection: document.querySelector('#view-guide'),
  compareSection: document.querySelector('#view-compare'),
  onOpenLab: () => switchView('lab'),
  onSelectSystem: (sysId, { targetView } = {}) => {
    setSystem(sysId);
    if (targetView) switchView(targetView);
  },
  onInspectComponent: compId => {
    switchView('lab');
    requestAnimationFrame(() => {
      resize();
      inspector.select(compId, true, true);
    });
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

function showStructureToast([tag, title, text]) {
  document.querySelector('#toast-tag').textContent = tag;
  document.querySelector('#toast-title').textContent = title;
  document.querySelector('#toast-text').textContent = text;
  toast.hidden = false;
}

function updateSidebarSystems(size) {
  document.querySelectorAll('[data-system]').forEach(item => {
    const id = item.dataset.system;
    const isSelected = id === currentSystem;
    item.classList.toggle('selected', isSelected);
    item.setAttribute('aria-checked', String(isSelected));
    const capNode = item.querySelector(`[data-cap-for="${id}"]`);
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
  toast.hidden = true;

  cutawayToggle.disabled = !active.hasCutaway;
  cutawayRow.classList.toggle('disabled', !active.hasCutaway);
  active.setCutaway(active.hasCutaway && cutaway);

  inspector.setEquipment(active.equipment);
  layerNames.forEach(name => active.layers[name].visible = document.getElementById(name).checked);
  active.drips.forEach(drop => drop.visible = watering);

  updateSidebarSystems(size);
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

document.querySelectorAll('[data-system]').forEach(item => {
  item.addEventListener('click', () => setSystem(item.dataset.system));
});
sizeSelect.addEventListener('change', () => selectDesign());
designSelect.addEventListener('change', () => selectDesign());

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
  if (!inspector.select(key, false, true) && active.details[key]) {
    showStructureToast(active.details[key]);
  }
});

function resize() {
  const { width, height } = host.getBoundingClientRect();
  if (!width || !height) return;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  inspector.resize(width, height);
}
new ResizeObserver(resize).observe(host);
resize();

renderer.setAnimationLoop(time => {
  if (currentView !== 'lab') return;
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
