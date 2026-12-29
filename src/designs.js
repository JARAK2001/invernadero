import * as THREE from 'three';
import { installComponents } from './components.js';
import { installMiniComponents } from './mini-components.js';
import { cultivationSystems } from './cultivation-data.js';
import { installCultivationSystem } from './cultivation-systems.js';

export const designs = {
  gable: { name: 'Guadua a dos aguas', description: 'Dos faldones se encuentran en la cumbrera. Parte de la idea original de aprovechar la guadua disponible en casa.', frame: '#bba16a', heights: [1.5, 2.8], profile: [[-1, 0], [0, 1], [1, 0]] },
  shed: { name: 'Techo a un agua', description: 'Un solo faldón conduce la lluvia hacia un costado, donde se puede colocar una canaleta.', frame: '#637e59', heights: [1.55, 2.65], profile: [[-1, 1], [1, 0]] },
  tunnel: { name: 'Túnel de arcos', description: 'Arcos redondeados sostienen una cubierta continua. Se puede estudiar el uso de cortinas laterales enrollables.', frame: '#7c9ca2', heights: [1.45, 2.65], profile: Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * i / 12;
    return [-Math.cos(angle), Math.sin(angle)];
  }) },
  aFrame: { name: 'Triangular tipo A', description: 'Los faldones inclinados dejan más altura en el centro. Las plantas bajas aprovechan los bordes.', frame: '#987553', heights: [1.65, 2.9], profile: [[-1, 0], [0, 1], [1, 0]] },
  sawtooth: { name: 'Diente de sierra', description: 'El escalón superior deja una salida alta para el aire. La entrada de aire se ubica más abajo.', frame: '#657b73', heights: [1.6, 3.0], profile: [[-1, 0], [.12, 1], [.12, .49], [1, .13]], ventSegment: 1 },
};

export function modelSize(size, style, system = 'pyramid') {
  const full = size === 'full';
  const minH = cultivationSystems[system]?.minHeights?.[size] ?? 0;
  if (size === 'mini') {
    const baseH = Math.round(designs[style].heights[0] * 30) / 100;
    return { length: .60, width: .40, height: Math.max(baseH, minH) };
  }
  return {
    length: full ? 6 : 2,
    width: full ? 3 : 1,
    height: Math.max(designs[style].heights[Number(full)], minH),
  };
}

export function createDesign(size, style, system = 'pyramid') {
  const { length, width, height } = modelSize(size, style, system);
  const full = size === 'full';
  const mini = size === 'mini';
  const design = designs[style];
  const systemSpec = cultivationSystems[system] ?? cultivationSystems.pots;
  const base = mini ? .025 : .07;
  const halfLength = length / 2;
  const halfWidth = width / 2;
  const rawEave = mini
    ? ({ aFrame: .14, tunnel: .23 }[style] ?? .32)
    : style === 'aFrame' ? (full ? .65 : .44) : style === 'tunnel' ? (full ? 1.22 : .67) : (full ? 1.9 : 1.15);
  const minWallEave = system === 'wall' ? (mini ? .34 : full ? 1.65 : 1.18) : 0;
  const eave = Math.min(height - (mini ? .09 : .28), Math.max(rawEave, minWallEave));
  const roof = design.profile.map(([span, rise]) => [span * halfWidth, base + eave + rise * (height - eave)]);
  const root = new THREE.Group();
  const layers = Object.fromEntries(['structure', 'cover', 'plants', 'irrigation', 'dimensions', 'electronics'].map(name => [name, new THREE.Group()]));
  root.add(...Object.values(layers));
  const pickable = [], drips = [];
  const materials = new Set(), geometries = new Set(), textures = new Set();
  const mat = (color, extra = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .78, ...extra });
    materials.add(material);
    return material;
  };
  const frame = mat(design.frame);
  const bambooNode = style === 'gable' ? mat('#a58b4d') : null;
  const edges = mat('#739d8b');
  const film = mat('#b9dfd5', { transparent: true, opacity: .29, depthWrite: false, side: THREE.DoubleSide });
  const wall = mat('#c8e5db', { transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  const wood = mat('#9b7653');
  const ground = mat('#b7b9a4');
  const gravel = mat('#dbceae');
  const soil = mat('#48392b');
  const pot = mat('#b26d53');
  const leaves = ['#577e3b', '#739c4c', '#3e723b'].map(color => mat(color));
  const water = mat('#53cef5', { emissive: '#2e94be', emissiveIntensity: .6 });
  const radius = mini ? .009 : full ? .045 : .025;
  const leafGeo = new THREE.SphereGeometry(1, 10, 7);
  const dropGeo = new THREE.SphereGeometry(mini ? .004 : full ? .019 : .01, 7, 6);

  function mesh(geometry, material, parent, point = null, key = null) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, material);
    if (point) object.position.set(...point);
    object.castShadow = !material.transparent;
    object.receiveShadow = true;
    parent.add(object);
    if (key) {
      object.userData.key = key;
      pickable.push(object);
    }
    return object;
  }
  const box = (dims, point, material, parent, key) => mesh(new THREE.BoxGeometry(...dims), material, parent, point, key);
  const cylinder = (rt, rb, h, point, material, parent, key) => mesh(new THREE.CylinderGeometry(rt, rb, h, 24), material, parent, point, key);

  function rod(a, b, thickness = radius, material = frame, parent = layers.structure, key = 'structure') {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const object = mesh(new THREE.CylinderGeometry(thickness, thickness, axis.length(), 8), material, parent, null, key);
    object.position.copy(start).lerp(end, .5);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    if (bambooNode && material === frame && key === 'structure') {
      for (let distance = mini ? .06 : .12; distance < axis.length() - (mini ? .025 : .07); distance += mini ? .10 : .22) {
        const collar = cylinder(thickness * 1.07, thickness * 1.07, mini ? .004 : .009, null, bambooNode, parent, key);
        collar.position.copy(start).lerp(end, distance / axis.length());
        collar.quaternion.copy(object.quaternion);
      }
    }
    return object;
  }

  function panel(points, material, key = 'cover') {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    return mesh(geometry, material, layers.cover, null, key);
  }
  const at = (x, [z, y]) => [x, y, z];
  const sections = full ? 6 : 2;
  for (let i = 0; i <= sections; i++) {
    const x = -halfLength + i * length / sections;
    [roof[0], roof.at(-1)].forEach(point => {
      rod([x, base, point[0]], at(x, point));
      box([radius * 4, mini ? .028 : .1, radius * 4], [x, mini ? .027 : .055, point[0]], ground, layers.structure, 'structure');
    });
    roof.slice(1).forEach((point, index) => rod(at(x, roof[index]), at(x, point)));
  }
  roof.forEach((point, index) => {
    if (style !== 'tunnel' || index % 3 === 0) rod(at(-halfLength, point), at(halfLength, point), radius * .8);
  });
  roof.slice(1).forEach((point, i) => {
    if (i === design.ventSegment) return;
    const coverOffset = mini ? .005 : .014;
    const first = [roof[i][0], roof[i][1] + coverOffset];
    const last = [point[0], point[1] + coverOffset];
    panel([at(-halfLength, first), at(halfLength, first), at(halfLength, last), at(-halfLength, last)], film);
  });
  for (const z of [-halfWidth, halfWidth]) {
    const railY = base + (mini ? .036 : .10);
    rod([-halfLength, railY, z], [halfLength, railY, z]);
    for (const end of [-1, 1]) {
      rod([end * halfLength, base + (mini ? .042 : .12), z],
        [end * (halfLength - (mini ? .12 : full ? .83 : .36)), base + (mini ? .115 : full ? .60 : .31), z], radius * .64);
    }
  }
  if (style === 'shed') {
    const [z, y] = roof.at(-1);
    const lip = mini ? .016 : .045;
    rod(at(-halfLength, [z + lip, y - lip]), at(halfLength, [z + lip, y - lip]), radius * .85, edges, layers.cover, 'cover');
  }
  if (mini) {
    const tray = mat('#55766c');
    box([length + .026, .026, width + .026], [0, .012, 0], tray, root);
    for (const z of [-halfWidth - .009, halfWidth + .009]) {
      box([length + .026, .037, .012], [0, .03, z], tray, root);
    }
    for (const x of [-halfLength - .009, halfLength + .009]) {
      box([.012, .037, width + .026], [x, .03, 0], tray, root);
    }
    const [z, y] = roof[0];
    panel([[-halfLength, base + .09, z], [halfLength, base + .09, z], [halfLength, y, z], [-halfLength, y, z]], wall);
  } else {
    box([length + .22, .11, width + .22], [0, 0, 0], ground, root);
    box([length + .06, .028, width + .06], [0, .057, 0], gravel, root);
  }

  if (full) {
    const doorWidth = .90;
    const doorHeight = 1.95;
    for (const z of [-doorWidth / 2, doorWidth / 2]) {
      rod([halfLength, base, z], [halfLength, base + doorHeight, z], radius, frame, layers.structure, 'door');
    }
    rod([halfLength, base + doorHeight, -doorWidth / 2], [halfLength, base + doorHeight, doorWidth / 2], radius, frame, layers.structure, 'door');
    const hinge = -doorWidth / 2;
    const bottom = [halfLength, base + .04, hinge];
    const top = [halfLength, base + doorHeight - .04, hinge];
    const outerBottom = [halfLength + .84, bottom[1], hinge + .035];
    const outerTop = [outerBottom[0], top[1], outerBottom[2]];
    for (const [a, b] of [[bottom, outerBottom], [outerBottom, outerTop], [outerTop, top]]) {
      rod(a, b, radius * .65, frame, layers.structure, 'door');
    }
    panel([bottom, outerBottom, outerTop, top], wall, 'door');
    for (const side of [-1, 1]) {
      const point = side < 0 ? roof[0] : roof.at(-1);
      const z = point[0];
      const skirt = Math.min(point[1] - .19, 1.52);
      rod([-halfLength, base + .08, z], [halfLength, base + .08, z]);
      panel([[-halfLength, base, z], [halfLength, base, z], [halfLength, skirt, z], [-halfLength, skirt, z]], wall);
      rod([-halfLength, skirt, z], [halfLength, skirt, z], radius * .58, edges, layers.cover, 'ventilation');
      const inner = side * doorWidth / 2;
      panel([[halfLength, base, inner], [halfLength, base, z], [halfLength, skirt, z], [halfLength, skirt, inner]], wall);
      panel([[-halfLength, base, 0], [-halfLength, base, z], [-halfLength, skirt, z], [-halfLength, skirt, 0]], wall);
    }
    box([length - .1, .03, .90], [0, base + .014, 0], mat('#a89779'), root);
    for (const z of [-.24, .24]) {
      rod([-halfLength, base, z], [-halfLength, 1.90, z], radius * .7, frame);
    }
    rod([-halfLength, 1.41, -.24], [-halfLength, 1.41, .24], radius * .7, frame);
  }

  let equipment;
  let setCutaway = () => {};
  let hasCutaway = false;

  if (system === 'pots') {
    const installEquipment = mini ? installMiniComponents : installComponents;
    equipment = installEquipment({ layers, root, box, cylinder, mesh, mat, rod }, { full, halfLength, halfWidth, base });

    function addPlant(x, y, z, spread) {
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4;
        const leaf = mesh(leafGeo, leaves[i % leaves.length], layers.plants,
          [x + .48 * spread * Math.cos(angle), y + .026 + i % 3 * .012, z + .48 * spread * Math.sin(angle)], 'plants');
        leaf.scale.set(spread * .58, mini ? .010 : .021, spread);
        leaf.rotation.set(Math.cos(angle) * .42, angle, Math.sin(angle) * .42);
      }
    }

    function addEmitter(x, y, z) {
      equipment.addEmitter(x, y, z);
      const offset = mini ? .015 : .025;
      const drop = mesh(dropGeo, water, layers.irrigation, [x, y - offset, z]);
      drop.visible = false;
      drop.userData = { startY: y - offset, fall: mini ? .025 : .10, phase: (drips.length * .19) % 1 };
      drips.push(drop);
    }
    for (const side of [-1, 1]) {
      const z = side * width * (mini ? .305 : .325);
      const lineY = mini ? base + .149 : full ? .52 : .39;
      const end = mini ? 0 : halfLength - (full ? .30 : .24);
      equipment.connectRow(z, lineY, end);
      if (mini) {
        cylinder(.066, .046, .103, [0, base + .054, z], pot, layers.plants, 'plants');
        cylinder(.061, .061, .007, [0, base + .104, z], soil, layers.plants, 'plants');
        const rim = mesh(new THREE.TorusGeometry(.064, .004, 7, 24), pot, layers.plants, [0, base + .106, z], 'plants');
        rim.rotation.x = Math.PI / 2;
        addPlant(0, base + .111, z - .018, .036);
        addEmitter(0, lineY, z + .018);
        rod([0, lineY, z], [0, lineY, z + .018], .0034, mat('#137dba'), equipment.routes.hydraulic, null);
      } else if (full) {
        for (const x of [-1.46, 1.32]) {
          const zz = side * .975;
          box([2.55, .26, 1.0], [x, .20, zz], wood, layers.plants, 'plants');
          box([2.46, .039, .9], [x, .34, zz], soil, layers.plants, 'plants');
          for (let i = 0; i < 5; i++) {
            const plantX = x - .95 + i * .475;
            for (const offset of [-.22, .22]) addPlant(plantX, .38, zz + offset, .13);
            addEmitter(plantX, lineY, z);
          }
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const x = -.675 + i * .45;
          cylinder(.145, .108, .23, [x, .195, z], pot, layers.plants, 'plants');
          cylinder(.132, .132, .015, [x, .31, z], soil, layers.plants, 'plants');
          addPlant(x, .33, z, .069);
          addEmitter(x, lineY, z);
        }
      }
    }
    equipment.locate();
  } else {
    const built = installCultivationSystem(
      system,
      { layers, root, box, cylinder, mesh, mat, rod },
      { size, full, mini, halfLength, halfWidth, base },
    );
    equipment = built.equipment;
    drips.push(...built.drips);
    setCutaway = built.setCutaway;
    hasCutaway = built.hasCutaway;
  }

  function dimension(a, b, value) {
    rod(a, b, mini ? .002 : full ? .007 : .004, edges, layers.dimensions, null);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fbfdf8';
    ctx.beginPath();
    ctx.roundRect(0, 0, 256, 96, 18);
    ctx.fill();
    ctx.fillStyle = '#294f3d';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mini ? `${Math.round(value * 100)} cm` : value.toLocaleString('es-CO') + ' m', 128, 49);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.add(texture);
    const material = new THREE.SpriteMaterial({ map: texture, depthTest: false, toneMapped: false });
    materials.add(material);
    const label = new THREE.Sprite(material);
    label.position.set(...a).lerp(new THREE.Vector3(...b), .5);
    label.position.y += mini ? .023 : .08;
    label.scale.set(mini ? .11 : full ? .64 : .31, mini ? .041 : full ? .24 : .116, 1);
    layers.dimensions.add(label);
  }
  const gap = mini ? .09 : .32;
  dimension([-halfLength, base, halfWidth + gap], [halfLength, base, halfWidth + gap], length);
  dimension([halfLength + gap, base, -halfWidth], [halfLength + gap, base, halfWidth], width);
  dimension([-halfLength - gap * .56, base, halfWidth], [-halfLength - gap * .56, base + height, halfWidth], height);

  const capInfo = systemSpec.capacities[size];
  const details = {
    structure: ['Estructura', design.name, design.description, 'Medidas y uniones orientativas.'],
    cover: ['Cubierta', 'Techo y cerramientos', design.description, 'Oculta esta capa para explorar el interior con facilidad.'],
    plants: ['Cultivo · ' + systemSpec.shortName, capInfo.summary, capInfo.detail, 'Pulsa los marcadores numerados para estudiar el sistema de riego paso a paso.'],
    door: ['Acceso', 'Entrada en el extremo', 'El vano conecta con el pasillo central de 0,90 m.', 'La puerta se representa abierta para ver el interior.'],
    ventilation: ['Ventilación', 'Entradas de aire y extracción', 'Las aberturas laterales y el extractor en el extremo ilustran formas de renovar el aire.', 'La ventilación se dimensionará con mediciones del lugar.'],
  };
  function dispose() {
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
  }
  return { root, layers, pickable, drips, details, dispose, equipment, setCutaway, hasCutaway };
}
