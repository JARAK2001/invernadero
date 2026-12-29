import * as THREE from 'three';
import { locateComponents, routeTypes } from './components.js';

const entries = {
  tank: ['Botella de agua', 'Fuera de la bandeja, junto a la minibomba.', 'Una botella de aproximadamente 750 mL hace de depósito para ensayar el riego de dos macetas.', 'La manguera de succión entra por la tapa y baja hacia el fondo.'],
  pump: ['Minibomba peristáltica', 'En un soporte bajo junto a la botella, fuera de la bandeja.', 'Desplaza agua por una manguera flexible. La dosis se puede medir en un vaso antes de sembrar.', 'Botella → minibomba → conector en T. La etapa de potencia activa el motor de CC.'],
  manifold: ['Conector en T', 'Entre las dos macetas, dentro de la bandeja.', 'Divide la manguera de salida en dos ramales cortos.', 'Salida de la bomba → T → un gotero por maceta.'],
  emitter: ['Dos goteros', 'Uno sobre el sustrato de cada maceta.', 'Permiten comparar cuánta agua recibe cada maceta en un ciclo corto.', 'Conector en T → goteros. Mide la entrega de ambos ramales antes de automatizar.'],
  cabinet: ['Caja para la electrónica', 'Al extremo opuesto de la botella, elevada y fuera de la bandeja.', 'Agrupa el controlador y la etapa de potencia. La maqueta muestra la caja abierta para inspeccionar su interior.', 'La sonda entra por un lado y el cable de la bomba sale hacia el otro extremo.'],
  esp: ['ESP32', 'Dentro de la caja, junto al módulo que acciona la bomba.', 'Lee la sonda y puede ejecutar riegos cortos con una pausa entre pruebas.', 'Sonda → entrada analógica. Salida de control del ESP32 → etapa de potencia.'],
  supply: ['Entrada de alimentación CC', 'En el borde de la caja exterior.', 'Recibe la alimentación del conjunto. La fuente se elige según la placa y el motor que se monten.', 'Alimentación → ESP32 y etapa de potencia, a través de las ramas correspondientes.'],
  driver: ['Etapa de potencia', 'Dentro de la caja, al lado del ESP32.', 'Conmuta la alimentación de la bomba al recibir la orden del ESP32.', 'Señal del ESP32 + alimentación CC → motor de la minibomba.'],
  moisture: ['Sonda de humedad', 'En una de las macetas, al lado de la planta y separada del gotero.', 'Mide el cambio de humedad tras cada riego. Debe calibrarse para el sustrato elegido.', 'Salida analógica de la sonda → ESP32.'],
};

export function installMiniComponents({ root, layers, box, cylinder, rod, mesh, mat }, { halfLength, halfWidth, base }) {
  const { irrigation, electronics } = layers;
  const points = new Map();
  const routes = {};
  const colors = {};
  for (const [id, route] of Object.entries(routeTypes)) {
    routes[id] = new THREE.Group();
    (id === 'hydraulic' ? irrigation : root).add(routes[id]);
    colors[id] = mat(route.color);
  }
  const dark = mat('#2d4142');
  const white = mat('#edeee3');
  const metal = mat('#adafa8', { metalness: .45 });
  const brass = mat('#ca9e55');
  const blue = mat('#267989');
  const green = mat('#24734c');
  const bottleGlass = mat('#a1cccd', { transparent: true, opacity: .35, depthWrite: false, roughness: .25 });
  const bottleWater = mat('#67b6c9', { transparent: true, opacity: .68, depthWrite: false });

  function part(id, position, parent) {
    const group = new THREE.Group();
    group.position.set(...position);
    parent.add(group);
    if (!points.has(id)) points.set(id, { group, anchor: new THREE.Vector3() });
    return {
      box: (dimensions, at, material) => box(dimensions, at, material, group, id),
      cyl: (a, b, height, at, material) => cylinder(a, b, height, at, material, group, id),
      ring: (radius, thickness, at, material) => mesh(new THREE.TorusGeometry(radius, thickness, 8, 24), material, group, at, id),
    };
  }

  function connect(type, path) {
    for (let index = 1; index < path.length; index++) {
      rod(path[index - 1], path[index], type === 'hydraulic' ? .0034 : .0018, colors[type], routes[type], null);
    }
  }

  const bottleX = -halfLength - .105;
  const bottleZ = -.09;
  const bottle = part('tank', [bottleX, base, bottleZ], irrigation);
  bottle.cyl(.039, .041, .145, [0, .077, 0], bottleGlass);
  bottle.cyl(.015, .039, .028, [0, .162, 0], bottleGlass);
  bottle.cyl(.015, .015, .023, [0, .182, 0], bottleGlass);
  bottle.cyl(.016, .016, .014, [0, .199, 0], blue);
  bottle.cyl(.037, .038, .104, [0, .057, 0], bottleWater);
  for (const y of [.022, .068, .109, .139]) bottle.ring(.039, .0014, [0, y, 0], blue).rotation.x = Math.PI / 2;

  const pumpX = -halfLength - .084;
  const pumpZ = .045;
  const pumpY = base + .043;
  const pump = part('pump', [pumpX, pumpY, pumpZ], irrigation);
  pump.box([.084, .011, .063], [0, -.036, 0], dark);
  pump.cyl(.022, .022, .053, [0, 0, -.017], metal).rotation.x = Math.PI / 2;
  pump.cyl(.028, .028, .019, [0, 0, .012], blue).rotation.x = Math.PI / 2;
  pump.ring(.019, .002, [0, 0, .024], white);
  pump.cyl(.007, .007, .004, [0, 0, .024], dark).rotation.x = Math.PI / 2;
  for (const x of [-.027, .027]) pump.cyl(.005, .005, .019, [x, 0, .021], brass).rotation.z = Math.PI / 2;

  const splitX = -halfLength + .08;
  const splitY = base + .155;
  const tee = part('manifold', [splitX, splitY, 0], irrigation);
  tee.cyl(.007, .007, .032, [0, 0, 0], dark).rotation.x = Math.PI / 2;
  tee.cyl(.006, .006, .020, [-.008, 0, 0], dark).rotation.z = Math.PI / 2;
  connect('hydraulic', [[bottleX, base + .02, bottleZ], [bottleX, base + .222, bottleZ],
    [pumpX - .058, base + .222, bottleZ], [pumpX - .058, pumpY, pumpZ + .021], [pumpX - .035, pumpY, pumpZ + .021]]);
  connect('hydraulic', [[pumpX + .035, pumpY, pumpZ + .021], [splitX - .035, pumpY, pumpZ + .021],
    [splitX - .035, splitY, pumpZ + .021], [splitX - .035, splitY, 0], [splitX, splitY, 0]]);

  const cabinetX = halfLength + .073;
  const cabinetZ = -.097;
  const cabinetY = base + .113;
  const cabinet = part('cabinet', [cabinetX, cabinetY, cabinetZ], electronics);
  cabinet.box([.126, .088, .025], [0, 0, -.015], white);
  cabinet.box([.126, .010, .040], [0, -.046, -.002], white);
  cabinet.box([.126, .010, .040], [0, .046, -.002], white);
  for (const x of [-.061, .061]) cabinet.box([.010, .088, .040], [x, 0, -.002], white);
  box([.026, .09, .030], [cabinetX, base + .040, cabinetZ], dark, electronics, 'cabinet');

  const espX = cabinetX - .025;
  const esp = part('esp', [espX, cabinetY + .004, cabinetZ], electronics);
  esp.box([.040, .061, .005], [0, 0, .005], green);
  esp.box([.020, .024, .005], [0, .011, .010], metal);
  esp.box([.018, .009, .004], [0, .025, .010], brass);
  esp.box([.014, .008, .008], [0, -.029, .010], metal);
  for (const x of [-.017, .017]) for (let i = 0; i < 5; i++) esp.box([.003, .004, .004], [x, -.016 + i * .008, .010], brass);
  const driverX = cabinetX + .027;
  const driver = part('driver', [driverX, cabinetY + .012, cabinetZ], electronics);
  driver.box([.031, .034, .005], [0, 0, .006], blue);
  driver.box([.016, .016, .008], [0, .003, .011], dark);
  driver.box([.022, .007, .005], [0, -.011, .011], brass);
  const supplyY = cabinetY - .032;
  const supply = part('supply', [driverX, supplyY, cabinetZ], electronics);
  supply.box([.035, .012, .016], [0, 0, .004], dark);
  for (const x of [-.01, .01]) supply.cyl(.003, .003, .009, [x, 0, .013], brass).rotation.x = Math.PI / 2;

  const probeX = .018;
  const probeZ = halfWidth * .61 + .045;
  const probe = part('moisture', [probeX, base + .122, probeZ], electronics);
  probe.box([.013, .066, .004], [0, -.014, 0], dark);
  probe.box([.016, .017, .006], [0, .019, 0], green);
  probe.box([.012, .009, .006], [0, .028, 0], white);

  const backZ = -halfWidth - .031;
  connect('signal', [[probeX, base + .150, probeZ], [probeX, base + .018, probeZ], [probeX, base + .018, backZ],
    [espX, base + .018, backZ], [espX, cabinetY - .025, cabinetZ + .012]]);
  connect('signal', [[espX + .017, cabinetY + .012, cabinetZ + .012], [driverX - .014, cabinetY + .012, cabinetZ + .012]]);
  connect('power', [[cabinetX + .09, base + .023, cabinetZ], [driverX, supplyY, cabinetZ + .014]]);
  connect('power', [[driverX, supplyY, cabinetZ + .014], [espX, cabinetY - .025, cabinetZ + .012]]);
  connect('power', [[driverX, supplyY, cabinetZ + .014], [driverX, cabinetY + .002, cabinetZ + .014]]);
  connect('power', [[driverX + .012, cabinetY + .002, cabinetZ + .014], [cabinetX + .071, base + .031, backZ],
    [pumpX, base + .031, backZ], [pumpX, pumpY, pumpZ - .04]]);

  function connectRow(z, y, end) {
    connect('hydraulic', [[splitX, splitY, 0], [splitX, splitY, z], [splitX, y, z], [end, y, z]]);
  }
  function addEmitter(x, y, z) {
    const emitter = part('emitter', [x, y, z], irrigation);
    emitter.cyl(.009, .011, .013, [0, 0, 0], dark);
    emitter.cyl(.004, .004, .009, [0, -.009, 0], blue);
  }
  function locate() {
    locateComponents(root, points, .02);
    points.get('esp').anchor.x -= .035;
    points.get('driver').anchor.x += .039;
    points.get('supply').anchor.y -= .025;
  }
  return { points, routes, connectRow, addEmitter, locate, entries };
}
