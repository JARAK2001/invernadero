import * as THREE from 'three';

export const routeTypes = {
  hydraulic: { name: 'Agua', color: '#137dba' },
  power: { name: 'Alimentación CC', color: '#c76519' },
  signal: { name: 'Señales', color: '#8047b4' },
};

// Each entry also names the connections shown in the model, in reading order.
export const components = {
  tank: ['Tanque', 'Fuera del extremo de servicio, en el suelo.', 'Almacena el agua de riego y permite revisar fácilmente la reserva disponible.', 'Tanque → bomba por la salida inferior.', 'Abastece todo el circuito de goteo en suelo; trabaja junto con el flotador interno para impedir que el sistema intente regar sin agua.'],
  level: ['Flotador de nivel', 'En la pared del tanque, a la altura del nivel mínimo.', 'Avisa al controlador cuando falta agua para que detenga el riego a tiempo.', 'Flotador → entrada digital del ESP32.', 'Protege la bomba contra daños por marcha en vacío y alerta al usuario cuando hay que rellenar el tanque.'],
  pump: ['Bomba', 'Sobre una base, junto al tanque y antes del filtro.', 'Impulsa el agua con presión constante hacia las líneas de goteo.', 'Tanque → bomba → filtro.', 'Solo se enciende cuando el ESP32 detecta mediante las sondas que el sustrato de las macetas o camas realmente necesita humedad.'],
  filter: ['Filtro de riego', 'En el tramo de servicio entre la bomba y la entrada al invernadero.', 'Retiene partículas que podrían obstruir los orificios finos de los goteros.', 'Bomba → filtro → colector.', 'Asegura que todas las macetas sigan recibiendo la misma dosis de agua semana tras semana sin taponamientos.'],
  manifold: ['Colector de riego', 'En el extremo de servicio, antes de las líneas de cultivo.', 'Reparte el caudal principal hacia las dos hileras laterales (con válvulas por zona en escala grande).', 'Filtro → colector → líneas de goteo.', 'Equilibra el flujo entre ambos costados del invernadero y permite cerrar una hilera si está en cosecha o mantenimiento.'],
  emitter: ['Goteros', 'Sobre el sustrato, a lo largo de las macetas o camas.', 'Entregan agua gota a gota directamente sobre la zona de raíces.', 'Línea de goteo → goteros → sustrato.', 'Ahorran agua frente al riego manual y mantienen secas las hojas para reducir hongos en el cultivo.'],
  cabinet: ['Gabinete de control', 'En un soporte exterior cerca del acceso, elevado sobre el suelo.', 'Aloja y protege el ESP32, la distribución eléctrica y la etapa de potencia.', 'Sensores + alimentación → gabinete → actuadores.', 'Mantiene la electrónica resguardada fuera del ambiente húmedo del invernadero dejando visible su organización interna.'],
  esp: ['Controlador ESP32', 'En la parte superior izquierda del gabinete.', 'Lee sensores ambientales y de suelo para decidir cuándo activar el riego.', 'SHT40 + sondas + flotador → ESP32 → etapa de potencia.', 'Compara la humedad medida en las macetas con un umbral calibrado y activa riegos cortos sin desperdiciar agua.'],
  supply: ['Distribución de CC', 'En la parte inferior del gabinete.', 'Recibe la corriente continua externa y la reparte al controlador y actuadores.', 'Fuente externa → distribución de CC → ESP32 y etapa de potencia.', 'Estabiliza la energía eléctrica para que el encendido del motor de la bomba no afecte las lecturas de los sensores.'],
  driver: ['Etapa de potencia', 'Dentro del gabinete, a la derecha del ESP32.', 'Conmuta la energía eléctrica de la bomba y del extractor siguiendo órdenes del ESP32.', 'Señal del ESP32 + alimentación de CC → actuadores.', 'Sirve de puente seguro entre la señal lógica débil del microcontrolador y el consumo real del motor de riego.'],
  sht: ['Sensor de aire SHT40', 'Dentro del invernadero, a la altura del follaje, bajo un protector ventilado.', 'Mide en tiempo real la temperatura y humedad relativa del aire interior.', 'SHT40 ↔ ESP32 por I²C.', 'Permite relacionar el clima del invernadero en Pescador con la velocidad a la que se seca el sustrato.'],
  moisture: ['Sondas de sustrato', 'Una sonda por hilera, insertada en una maceta o cama representativa.', 'Miden cuánta humedad queda disponible alrededor de las raíces.', 'Cada sonda analógica → entrada ADC del ESP32.', 'Cierran el lazo de aprendizaje: tras cada riego permiten observar cómo sube la humedad y cuánto tarda el cultivo en consumirla.'],
  fan: ['Extractor', 'En el extremo opuesto a la entrada, por encima de las camas.', 'Extrae aire caliente mientras entra aire fresco por las aberturas laterales.', 'Etapa de potencia → extractor.', 'Se activa cuando el sensor SHT40 registra temperaturas altas en el invernadero completo.'],
};

export function locateComponents(root, points, markerGap) {
  root.updateMatrixWorld(true);
  for (const point of points.values()) {
    const bounds = new THREE.Box3().setFromObject(point.group);
    bounds.getCenter(point.center = new THREE.Vector3());
    point.anchor.copy(point.center);
    point.anchor.y = bounds.max.y + markerGap;
    point.radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
  }
}

export function installComponents(scene, spec) {
  const { layers, root, box, cylinder, mesh, mat, rod } = scene;
  const { full, halfLength, halfWidth, base } = spec;
  const irrigation = layers.irrigation;
  const electronics = layers.electronics;
  const points = new Map();
  const routes = {};
  const colors = {};
  for (const [id, route] of Object.entries(routeTypes)) {
    const group = new THREE.Group();
    group.visible = id === 'hydraulic';
    (id === 'hydraulic' ? irrigation : root).add(group);
    routes[id] = group;
    colors[id] = mat(route.color, { roughness: .65 });
  }

  const shell = mat('#628677');
  const white = mat('#eff0e3');
  const dark = mat('#2a3537');
  const steel = mat('#a4b1b1', { metalness: .55, roughness: .4 });
  const green = mat('#287358');
  const gold = mat('#ca9e55');
  const blue = mat('#287e9b');
  const glass = mat('#8cd3d8', { transparent: true, opacity: .20, depthWrite: false });
  const k = full ? 1.48 : 1;
  const tubeRadius = full ? .017 : .010;
  const tensor = new THREE.Vector3();

  function part(id, position, parent, size = k) {
    const group = new THREE.Group();
    group.position.set(...position);
    group.scale.setScalar(size);
    parent.add(group);
    if (!points.has(id)) points.set(id, { group, anchor: new THREE.Vector3() });
    return {
      box: (dims, pos, material) => box(dims, pos, material, group, id),
      cyl: (r, h, pos, material) => cylinder(r, r, h, pos, material, group, id),
      ring: (r, t, pos, material) => mesh(new THREE.TorusGeometry(r, t, 8, 20), material, group, pos, id),
      group,
    };
  }

  function pipe(type, path, width = tubeRadius) {
    for (let i = 1; i < path.length; i++) {
      tensor.set(...path[i]).sub(new THREE.Vector3(...path[i - 1]));
      if (tensor.lengthSq() > 1e-10) {
        const section = rod(path[i - 1], path[i], width, colors[type], routes[type], null);
        section.castShadow = false;
      }
    }
  }

  const tankX = -halfLength - (full ? 1.0 : .69);
  const tankZ = -halfWidth * .49;
  const tankHeight = full ? .95 : .46;
  const radius = full ? .37 : .19;
  const tank = part('tank', [tankX, tankHeight / 2, tankZ], irrigation, 1);
  tank.cyl(radius, tankHeight, [0, 0, 0], shell);
  tank.cyl(radius * 1.01, .038, [0, tankHeight / 2 - .018, 0], dark);
  tank.cyl(radius * .36, .033, [0, tankHeight / 2 + .018, 0], steel);
  for (const y of [-.32, -.08, .28]) {
    tank.ring(radius, .012, [0, tankHeight * y, 0], shell).rotation.x = Math.PI / 2;
  }
  tank.cyl(radius * .94, .04, [0, -tankHeight / 2 + .03, 0], dark);

  const lineY = full ? .17 : .14;
  const floatPos = [tankX, tankHeight * .33, tankZ + radius * .96];
  const float = part('level', floatPos, electronics);
  float.cyl(.032, .045, [0, 0, .017], white).rotation.x = Math.PI / 2;
  float.cyl(.022, .045, [0, 0, -.023], gold).rotation.x = Math.PI / 2;
  float.box([.014, .021, .032], [0, 0, .048], dark);

  const pumpX = -halfLength - (full ? .43 : .34);
  const pumpZ = tankZ + (full ? .48 : .25);
  const pump = part('pump', [pumpX, lineY, pumpZ], irrigation);
  pump.box([.175, .02, .135], [0, -.067, 0], steel);
  pump.cyl(.045, .114, [0, 0, 0], dark).rotation.z = Math.PI / 2;
  pump.cyl(.054, .043, [.059, 0, 0], blue).rotation.z = Math.PI / 2;
  pump.cyl(.021, .042, [.095, 0, 0], gold).rotation.z = Math.PI / 2;
  pump.cyl(.018, .034, [-.071, 0, 0], gold).rotation.z = Math.PI / 2;
  for (const x of [-.05, -.031, -.012, .007, .026]) pump.ring(.043, .003, [x, 0, 0], steel).rotation.y = Math.PI / 2;
  pump.box([.04, .018, .04], [-.022, .045, 0], dark);

  const filterX = -halfLength - .11;
  const filterZ = pumpZ;
  const filter = part('filter', [filterX, lineY, filterZ], irrigation);
  filter.cyl(.032, .088, [0, 0, 0], dark).rotation.z = Math.PI / 2;
  filter.cyl(.021, .044, [0, -.036, 0], blue);
  filter.cyl(.024, .014, [0, -.061, 0], steel);
  for (const x of [-.039, .039]) filter.ring(.031, .006, [x, 0, 0], gold).rotation.y = Math.PI / 2;

  const mainX = -halfLength + .12;
  const rowZ = halfWidth * .65;
  pipe('hydraulic', [[tankX + radius, lineY, tankZ], [pumpX - .115 * k, lineY, tankZ], [pumpX - .115 * k, lineY, pumpZ], [pumpX - .079 * k, lineY, pumpZ]]);
  pipe('hydraulic', [[pumpX + .10 * k, lineY, pumpZ], [filterX - .05 * k, lineY, filterZ]]);
  pipe('hydraulic', [[filterX + .05 * k, lineY, filterZ], [mainX, lineY, filterZ], [mainX, lineY, 0]]);
  const manifold = part('manifold', [mainX, lineY, 0], irrigation);
  manifold.cyl(.027, .10, [0, 0, 0], gold).rotation.x = Math.PI / 2;
  for (const z of [-rowZ, rowZ]) {
    pipe('hydraulic', [[mainX, lineY, 0], [mainX, lineY, z]]);
    if (full) {
      const valve = part('manifold', [mainX, lineY, z], irrigation);
      valve.cyl(.035, .09, [0, 0, 0], steel).rotation.x = Math.PI / 2;
      valve.box([.074, .019, .027], [0, .068, 0], blue);
      valve.cyl(.015, .05, [0, .04, 0], gold);
    }
  }

  const cabinetPosition = [halfLength + .15, full ? 1.25 : .79, -halfWidth * .87];
  const cabinet = part('cabinet', cabinetPosition, electronics, 1);
  const [cx, cy, cz] = cabinetPosition;
  rod([cx, base, cz], cabinetPosition, .021 * k, steel, electronics, 'cabinet');
  cabinet.box([.32 * k, .30 * k, .045], [0, 0, -.055], dark);
  for (const x of [-.164, .164]) cabinet.box([.018, .31, .128].map(n => n * k), [x * k, 0, 0], white);
  for (const y of [-.145, .145]) cabinet.box([.32, .018, .128].map(n => n * k), [0, y * k, 0], white);
  for (const x of [-.105, .07, .13]) cabinet.cyl(.012 * k, .025 * k, [x * k, -.16 * k, .012 * k], dark);
  // Opening reveals the internal modules and leaves their front faces selectable.
  cabinet.box([.148 * k, .284 * k, .012], [.245 * k, 0, .061 * k], glass);
  const module = (id, dx, dy) => part(id, [cx + dx * k, cy + dy * k, cz + .014 * k], electronics);
  const esp = module('esp', -.087, .033);
  esp.box([.074, .094, .008], [0, 0, 0], green);
  esp.box([.040, .044, .012], [0, .009, .009], steel);
  esp.box([.033, .014, .004], [0, .035, .006], gold);
  esp.box([.02, .013, .014], [0, -.044, .008], steel);
  for (const x of [-.032, .032]) for (let i = 0; i < 7; i++) esp.box([.004, .004, .009], [x, -.029 + i * .009, .008], gold);
  const driver = module('driver', .087, .037);
  driver.box([.099, .077, .01], [0, 0, 0], blue);
  for (const x of [-.026, .026]) {
    driver.box([.036, .035, .019], [x, .008, .013], dark);
    driver.box([.028, .012, .017], [x, -.022, .01], green);
    driver.cyl(.004, .006, [x, -.019, .024], steel).rotation.x = Math.PI / 2;
  }
  const supply = module('supply', 0, -.086);
  supply.box([.218, .052, .034], [0, 0, 0], steel);
  for (let i = 0; i < 8; i++) supply.box([.009, .031, .017], [-.073 + i * .021, 0, .015], dark);

  const sensorRow = full ? -.75 : -.24;
  const ambientY = full ? .70 : .61;
  const ambient = part('sht', [0, ambientY, sensorRow], electronics);
  rod([0, base, sensorRow], [0, ambientY, sensorRow], .014, steel, electronics, 'sht');
  ambient.cyl(.021, .078, [0, 0, 0], green);
  for (let i = 0; i < 5; i++) ambient.cyl(i === 4 ? .054 : .046, .012, [0, -.036 + i * .018, 0], white);

  const probes = [];
  for (const sign of [1, -1]) {
    const probePos = [-halfLength + (full ? .77 : .365), full ? .39 : .34, sign * (rowZ - .075)];
    probes.push(probePos);
    const probe = part('moisture', probePos, electronics);
    probe.box([.021, .105, .007], [0, -.026, 0], dark);
    probe.box([.033, .035, .016], [0, .031, 0], green);
    probe.box([.021, .016, .014], [0, .055, 0], steel);
  }

  if (full) {
    const fan = part('fan', [-halfLength + .015, 1.64, 0], electronics, 1.8);
    fan.box([.055, .22, .22], [0, 0, 0], dark);
    fan.ring(.091, .007, [.034, 0, 0], steel).rotation.y = Math.PI / 2;
    for (const angle of [0, Math.PI / 3, 2 * Math.PI / 3]) {
      fan.box([.015, .028, .162], [.038, 0, 0], shell).rotation.x = angle;
    }
    fan.cyl(.029, .038, [.052, 0, 0], steel).rotation.z = Math.PI / 2;
    for (const y of [-.079, -.052, -.026, 0, .026, .052, .079]) {
      const length = 2 * Math.sqrt(.087 ** 2 - y ** 2);
      fan.box([.009, .004, length], [.070, y, 0], dark);
    }
  }

  // The diagram uses representative cable runs. Logic and load branches leave the cabinet separately.
  const signalZ = -halfWidth + .035;
  const powerZ = -halfWidth - .09;
  const espOut = [cx - .119 * k, cy + .017 * k, cz + .026 * k];
  const espPower = [cx - .075 * k, cy - .012 * k, cz + .026 * k];
  const driverIn = [cx + .047 * k, cy + .016 * k, cz + .026 * k];
  const driverOut = [cx + .112 * k, cy + .010 * k, cz + .026 * k];
  const supplyOut = [cx, cy - .09 * k, cz + .034 * k];
  const signalEntry = [cx - .105 * k, cy - .176 * k, cz + .012 * k];
  const loadEntry = [cx + .13 * k, cy - .176 * k, cz + .012 * k];
  const supplyEntry = [cx + .07 * k, cy - .176 * k, cz + .012 * k];
  const signalBus = [signalEntry[0], .24, signalZ];
  const powerBus = [cx + .08, .115, powerZ];
  const cableRadius = full ? .009 : .005;
  const panelRadius = full ? .004 : .003;
  pipe('signal', [espOut, [cx - .137 * k, cy + .017 * k, espOut[2]], [cx - .137 * k, cy + .111 * k, espOut[2]],
    [driverIn[0], cy + .111 * k, driverIn[2]], driverIn], panelRadius);
  pipe('power', [supplyOut, [driverOut[0], cy - .057 * k, driverOut[2]], driverOut], panelRadius);
  pipe('power', [supplyOut, [espPower[0], cy - .057 * k, espPower[2]], espPower], panelRadius);
  pipe('power', [[cx + .33, .09, powerZ], [supplyEntry[0], .09, powerZ], supplyEntry, supplyOut], cableRadius);
  pipe('power', [driverOut, loadEntry], panelRadius);
  pipe('power', [loadEntry, powerBus, [pumpX, .115, powerZ], [pumpX, lineY + .035, pumpZ]], cableRadius);
  if (full) pipe('power', [[-halfLength, .115, powerZ], [-halfLength, 1.64, powerZ], [-halfLength, 1.64, 0]], cableRadius);
  pipe('signal', [espOut, [cx - .137 * k, espOut[1], espOut[2]], [cx - .137 * k, cy - .12 * k, espOut[2]], signalEntry], panelRadius);
  pipe('signal', [signalEntry, signalBus, [tankX, .24, signalZ], floatPos], cableRadius);
  pipe('signal', [[0, .24, signalZ], [0, .24, sensorRow], [0, ambientY, sensorRow]], cableRadius);
  for (const [x, y, z] of probes) {
    pipe('signal', [[x, .24, signalZ], [x, .24, z], [x, y + .055 * k, z]], cableRadius);
  }

  function connectRow(z, y, end) {
    pipe('hydraulic', [[mainX, lineY, z], [mainX, y, z], [end, y, z]]);
    const cap = part('manifold', [end, y, z], irrigation);
    cap.cyl(.015, .025, [0, 0, 0], gold).rotation.z = Math.PI / 2;
  }
  function addEmitter(x, y, z) {
    const emitter = part('emitter', [x, y, z], irrigation);
    emitter.cyl(.020, .029, [0, 0, 0], dark);
    emitter.cyl(.014, .014, [0, -.019, 0], blue);
    emitter.ring(.019, .003, [0, .011, 0], steel).rotation.x = Math.PI / 2;
  }
  function locate() {
    locateComponents(root, points, full ? .07 : .04);
    // Tiny modules sit next to one another inside the cabinet. Offset their callouts.
    points.get('esp').anchor.add(new THREE.Vector3(-.12 * k, .06 * k, 0));
    points.get('driver').anchor.add(new THREE.Vector3(.12 * k, .08 * k, 0));
    points.get('supply').anchor.add(new THREE.Vector3(.12 * k, -.11 * k, 0));
  }
  return { points, routes, connectRow, addEmitter, locate };
}
