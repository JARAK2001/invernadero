import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';
import { mountPlanner } from './planner.js';
import { createDesign, designs, modelSize } from './designs.js';
import { mountComponentInspector } from './component-inspector.js';
import { mountViewNavigation } from './view-navigation.js';
import './designs.css';

document.querySelector('#app').innerHTML = `
<header><div class="brand"><span>♧</span> raíz.</div><nav aria-label="Secciones"><a href="#modelo">Modelo 3D</a><a href="#materiales">Materiales y tareas</a></nav><div class="location">Pescador, Caldono · <b>Cauca, Colombia</b></div></header>
<main><section class="intro"><div><div class="eyebrow">Un pequeño espacio para cultivar ideas</div><h1>Tu invernadero, antes de construirlo.</h1><p>Explora la estructura, descubre sus componentes y dale forma a tu primer cultivo.</p></div><span class="badge">Diseño conceptual · v0.1</span></section>
<section class="workspace"><div class="viewer" id="viewer"><div class="loading" id="loading">Preparando tu invernadero…</div><div class="viewer-top"><div><strong>Invernadero de guadua</strong><small>8 plantas · riego por goteo · ESP32</small></div><span class="pill">Modelo a escala · metros</span></div><div class="help">Arrastra para girar · Rueda para acercar · Pulsa un componente</div><div class="toolbar" role="group" aria-label="Vistas del modelo"><button class="on" data-view="perspective">Perspectiva</button><button data-view="top">Superior</button><button data-view="front">Frontal</button><button id="reset" aria-label="Restablecer vista">↺</button></div><div class="compass" title="Orientación ilustrativa">N</div></div>
<aside class="sidebar"><section class="card"><h2>Un espacio a tu medida <span>ESCALA 1:1</span></h2><div class="dimensions"><div><b>2,0 <small style="display:inline">m</small></b><small>Largo</small></div><div><b>1,0 <small style="display:inline">m</small></b><small>Ancho</small></div><div><b>1,5 <small style="display:inline">m</small></b><small>Alto</small></div></div><p class="note">Altura propuesta. Acceso a las plantas desde los laterales.</p></section>
<section class="card"><h2>Explora por capas</h2><label class="switch-row">Cubierta transparente<input class="switch" id="cover" type="checkbox" checked></label><label class="switch-row">Plantas y recipientes<input class="switch" id="plants" type="checkbox" checked></label><label class="switch-row">Sistema de riego<input class="switch" id="irrigation" type="checkbox" checked></label><label class="switch-row">Medidas de referencia<input class="switch" id="dimensions" type="checkbox" checked></label><label class="switch-row">Simular riego<input class="switch" id="water" type="checkbox"></label><p class="note">Simulación visual, sin sensores conectados.</p></section>
<section class="card detail" aria-live="polite"><div class="tag" id="detail-tag">Material local</div><h3 id="detail-title">Una estructura con raíces</h3><p id="detail-text">La guadua de tu casa es el punto de partida. El modelo propone postes, travesaños y diagonales para visualizar la forma del invernadero.</p><p class="hint" id="detail-hint">Selecciona una pieza en el modelo para conocer su función.</p></section></aside></section>
<section class="bottom"><div class="feature"><span class="icon">♧</span><div><strong>Guadua como punto de partida</strong><p>Estructura visible y componentes separados.</p></div></div><div class="feature"><span class="icon">♧</span><div><strong>Un primer cultivo pequeño</strong><p>8 lechugas ilustrativas en recipientes con sustrato.</p></div></div><div class="feature"><span class="icon">⌁</span><div><strong>Preparado para aprender</strong><p>Sensores, ESP32 y riego local por etapas.</p></div></div></section>
<section id="materiales" aria-labelledby="planner-title"></section>
<footer><span>RAÍZ · Laboratorio de cultivo en casa</span><span>Diseño orientativo. Uniones, anclajes y diámetros requieren validación antes de construir.</span></footer></main>`;

document.querySelector('.intro').id = 'modelo';
document.querySelector('.workspace').insertAdjacentHTML('beforebegin', `
  <section class="design-panel" aria-label="Variantes del invernadero">
    <div class="design-controls">
      <label>Escala<select id="model-size"><option value="mini">Mini de mesa · 60 × 40 cm</option><option value="prototype" selected>Prototipo · 2 × 1 m</option><option value="full">Invernadero completo · 6 × 3 m</option></select></label>
      <label>Estilo<select id="model-design">${Object.entries(designs).map(([id, design]) => `<option value="${id}">${design.name}</option>`).join('')}</select></label>
    </div>
    <p id="design-description" aria-live="polite"></p>
  </section>`);
mountPlanner(document.querySelector('#materiales'));
document.querySelector('.sidebar .detail').before(Object.assign(document.createElement('details'), {
  className: 'card plan-group',
  id: 'mini-build',
  hidden: true,
  innerHTML: `
    <summary>Qué necesitas para la primera prueba</summary>
    <ul>
      <li class="plan-row">Una bandeja de 60 × 40 cm, dos macetas con drenaje y sustrato.</li>
      <li class="plan-row">Listones delgados o guadua liviana para el marco y película transparente para la cubierta.</li>
      <li class="plan-row">Una botella de unos 750 mL, minibomba peristáltica de CC, manguera, una T y dos goteros.</li>
      <li class="plan-row">Un ESP32, módulo para accionar la bomba, alimentación compatible, una sonda y una caja exterior.</li>
    </ul>
    <p class="note">Empieza con la botella, la bomba y dos vasos. Mide el agua de cada ramal antes de probar con sustrato y automatizar el riego.</p>`,
}));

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
renderer.domElement.setAttribute('aria-label', 'Modelo tridimensional interactivo del invernadero de guadua');
renderer.domElement.setAttribute('role', 'img');
document.querySelector('#loading').remove();
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#eaf0e8', 9, 19);
const camera = new THREE.PerspectiveCamera(38, 1, .05, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .07;
controls.minDistance = 1.5; controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI / 2 - .025;
controls.target.set(0, .58, 0);
camera.position.set(3.7, 2.9, 3.8);
scene.add(new THREE.HemisphereLight('#ffffff', '#7b8e63', 2.3));
const sun = new THREE.DirectionalLight('#fff4d7', 3.2);
sun.position.set(-3, 6, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-4; sun.shadow.camera.right=4; sun.shadow.camera.top=4; sun.shadow.camera.bottom=-4; sun.shadow.normalBias=.025; scene.add(sun);
const fill = new THREE.DirectionalLight('#e7f3ff',1);fill.position.set(4,2,-3);scene.add(fill);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: '#eaf0e8', roughness: .8 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.055;
ground.receiveShadow = true;
scene.add(ground);
let watering = false;
let active;

const sizeSelect = document.querySelector('#model-size');
const designSelect = document.querySelector('#model-design');
const requestedSize = new URLSearchParams(location.search).get('escala');
if (['mini', 'prototype', 'full'].includes(requestedSize)) sizeSelect.value = requestedSize;
const formatMeters = value => value.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const waterToggle=document.querySelector('#water');
waterToggle.addEventListener('change',()=>{watering=waterToggle.checked;if(watering){document.querySelector('#irrigation').checked=true;active.layers.irrigation.visible=true;}for(const d of active.drips)d.visible=watering;});
const layerNames = ['cover', 'plants', 'irrigation', 'dimensions'];
for(const name of layerNames)document.querySelector('#'+name).addEventListener('change',e=>{active.layers[name].visible=e.target.checked;if(name==='irrigation'&&!e.target.checked){waterToggle.checked=false;watering=false;active.drips.forEach(d=>d.visible=false);}});
let transition=null;
const inspector = mountComponentInspector({ host, camera, onFocus: focusComponent });
const navigation = mountViewNavigation({
  host,
  camera,
  controls,
  size: () => modelSize(sizeSelect.value, designSelect.value),
  onModeChange: mode => {
    transition = null;
    if (mode === 'walk') clearViewSelection();
  },
  onOverview: () => setView('perspective', true),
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
  const distance = Math.max(sizeSelect.value === 'mini' ? .17 : .29, point.radius * 3.6);
  const target = point.center.clone();
  const direction = new THREE.Vector3(id === 'fan' ? .6 : .36, .47, 1).normalize();
  controls.minDistance = sizeSelect.value === 'mini' ? .09 : .13;
  animateCamera(target.clone().addScaledVector(direction, distance), target);
  clearViewSelection();
  if (matchMedia('(max-width: 760px)').matches) host.scrollIntoView({ block: 'start' });
}

function setView(name, immediate = false) {
  if (navigation.mode === 'walk') {
    navigation.setMode('orbit');
    immediate = true;
  }
  const { length, height } = modelSize(sizeSelect.value, designSelect.value);
  const mini = sizeSelect.value === 'mini';
  const scale = mini ? .32 : Math.max(1, length / 2, height / 1.5);
  const positions = { perspective: [3.7, 2.9, 3.8], top: [0, 5, .001], front: [0, 1.55, 4.8] };
  const to = new THREE.Vector3(...positions[name]).multiplyScalar(scale);
  const target = new THREE.Vector3(0, height * .39, 0);
  controls.minDistance = mini ? .22 : 1.5;
  controls.maxDistance = 9 * scale;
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

function selectDesign() {
  const style = designSelect.value;
  const size = sizeSelect.value;
  const full = size === 'full';
  const mini = size === 'mini';
  const spec = modelSize(size, style);
  const model = createDesign(size, style);
  if (active) {
    scene.remove(active.root);
    active.dispose();
  }
  active = model;
  scene.add(active.root);
  inspector.setEquipment(active.equipment);
  layerNames.forEach(name => active.layers[name].visible = document.getElementById(name).checked);
  active.drips.forEach(drop => drop.visible = watering);
  document.querySelector('.viewer-top strong').textContent = mini ? 'Mini de mesa · ' + designs[style].name : designs[style].name;
  renderer.domElement.setAttribute('aria-label', 'Modelo tridimensional interactivo: ' + designs[style].name);
  document.querySelector('.viewer-top small').textContent = mini
    ? '2 macetas · botella de 750 mL · minibomba'
    : full ? '4 camas · 2 zonas de riego · pasillo central' : '8 macetas · riego por goteo · ESP32';
  document.querySelector('.viewer-top .pill').textContent = mini ? 'Medidas en centímetros' : 'Modelo a escala · metros';
  document.querySelector('.dimensions').querySelectorAll('b').forEach((element, i) => {
    const value = [spec.length, spec.width, spec.height][i];
    element.firstChild.textContent = (mini ? Math.round(value * 100) : formatMeters(value)) + ' ';
    element.querySelector('small').textContent = mini ? 'cm' : 'm';
  });
  document.querySelector('.dimensions + .note').textContent = mini
    ? 'Medidas de la bandeja y la cubierta. Deja espacio a los lados para el agua y la electrónica.'
    : full ? 'Medidas propuestas. Puerta en el extremo y pasillo central de 0,90 m.' : 'Medidas propuestas. Acceso a las macetas desde fuera.';
  document.querySelector('#mini-build').hidden = !mini;
  document.querySelector('#design-description').textContent = designs[style].description;
  const cropNote = document.querySelector('.feature:nth-child(2)');
  cropNote.querySelector('strong').textContent = mini ? 'Dos macetas para empezar' : full ? 'Cuatro camas de cultivo' : 'Un primer cultivo pequeño';
  cropNote.querySelector('p').textContent = mini
    ? 'Prueba con sustrato y comprueba el goteo antes de sembrar.'
    : full ? 'Dos camas por lado, con un pasillo central.' : '8 lechugas ilustrativas en recipientes con sustrato.';
  showDetail([
    mini ? 'Mini de mesa' : full ? 'Invernadero completo' : 'Prototipo',
    designs[style].name,
    mini ? 'Una bandeja, dos macetas y un circuito de riego corto para montar y probar por etapas.'
      : full ? 'Cuatro camas a ambos lados de un pasillo, con ventilación, tanque y riego en dos zonas.' : designs[style].description,
    'Selecciona una pieza del modelo para conocer su función.',
  ]);
  const range = mini ? 2 : full ? 10 : 4;
  Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range });
  sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = full ? 24 : 9;
  scene.fog.far = full ? 48 : 19;
  if (navigation.mode === 'walk') navigation.enterWalk();
  else setView(document.querySelector('[data-view].on')?.dataset.view ?? 'perspective', true);
}
sizeSelect.addEventListener('change', selectDesign);
designSelect.addEventListener('change', selectDesign);
selectDesign();
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
document.querySelector('#reset').addEventListener('click',()=>setView('perspective'));
controls.addEventListener('start',()=>{transition=null;});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup', event => {
  if (!down || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(active.pickable).filter(hit => hit.object.visible && hit.object.parent.visible);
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

