import * as THREE from 'three';
import { locateComponents, routeTypes } from './components.js';
import { cultivationSystems } from './cultivation-data.js';
import { createCropFactory } from './crops-3d.js';

export function installCultivationSystem(systemId, scene, spec) {
  const { layers, root, box, cylinder, mesh, mat, rod } = scene;
  const { size, full, mini, halfLength, halfWidth, base } = spec;
  const { irrigation, electronics, plants } = layers;

  const points = new Map();
  const routes = {};
  const routeColors = {};
  for (const [id, route] of Object.entries(routeTypes)) {
    const group = new THREE.Group();
    group.visible = id === 'hydraulic';
    (id === 'hydraulic' ? irrigation : root).add(group);
    routes[id] = group;
    routeColors[id] = mat(route.color, { roughness: 0.6 });
  }

  const solidShells = [];
  const cutawayShells = [];
  const drips = [];

  const pvcWhite = mat('#f3f5ef', { roughness: 0.42 });
  const pvcInner = mat('#dde4dc', { roughness: 0.55, side: THREE.DoubleSide });
  const pvcCut = mat('#f5f7f2', { roughness: 0.45, side: THREE.DoubleSide });
  const pvcGray = mat('#7c8788', { roughness: 0.5 });
  const dark = mat('#2a3537', { roughness: 0.65 });
  const shell = mat('#5c8172', { roughness: 0.65 });
  const steel = mat('#a6b3b3', { metalness: 0.58, roughness: 0.36 });
  const green = mat('#267355');
  const gold = mat('#ca9e55', { metalness: 0.35, roughness: 0.45 });
  const blue = mat('#237c9b');
  const wood = mat('#946f4c', { roughness: 0.8 });
  const soil = mat('#473729', { roughness: 0.92 });
  const gravel = mat('#c8bca0', { roughness: 0.88 });
  const glass = mat('#8cd3d8', { transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
  const solutionWater = mat('#48b5d6', { transparent: true, opacity: 0.58, depthWrite: false, roughness: 0.2 });
  const dropWater = mat('#53cef5', { emissive: '#2e94be', emissiveIntensity: 0.65 });
  const hoseGreen = mat('#2a8c6a', { roughness: 0.5 });

  const k = mini ? 0.42 : full ? 1.45 : 1;
  const pipeR = mini ? 0.0038 : full ? 0.016 : 0.010;
  const cableR = mini ? 0.0018 : full ? 0.008 : 0.0048;
  const dropGeo = new THREE.SphereGeometry(mini ? 0.0042 : full ? 0.016 : 0.010, 7, 6);
  const crops = createCropFactory({ mesh, mat, cylinder });

  function part(id, position, parent, scale = 1) {
    const group = new THREE.Group();
    group.position.set(...position);
    if (scale !== 1) group.scale.setScalar(scale);
    parent.add(group);
    if (!points.has(id)) points.set(id, { group, anchor: new THREE.Vector3() });
    return {
      box: (dims, pos, material) => box(dims, pos, material, group, id),
      cyl: (rt, rb, h, pos, material) => cylinder(rt, rb, h, pos, material, group, id),
      ring: (r, t, pos, material) => mesh(new THREE.TorusGeometry(r, t, 8, 20), material, group, pos, id),
      mesh: (geo, material, pos) => mesh(geo, material, group, pos, id),
      group,
    };
  }

  function pipe(type, path, radius = type === 'hydraulic' ? pipeR : cableR) {
    for (let i = 1; i < path.length; i++) {
      const a = new THREE.Vector3(...path[i - 1]);
      const b = new THREE.Vector3(...path[i]);
      if (a.distanceToSquared(b) > 1e-10) {
        const seg = rod(path[i - 1], path[i], radius, routeColors[type], routes[type], null);
        seg.castShadow = false;
      }
    }
  }

  function addDrop([x, y, z], fall, phaseOffset = 0) {
    const drop = mesh(dropGeo, dropWater, irrigation, [x, y, z]);
    drop.visible = false;
    drop.userData = { startY: y, fall, phase: (drips.length * 0.17 + phaseOffset) % 1 };
    drips.push(drop);
    return drop;
  }

  function buildControlAndAir({ pumpPos, floatPos, sensorPositions = [], ambientPos }) {
    const cx = halfLength + (mini ? 0.075 : 0.15);
    const cy = mini ? base + 0.115 : full ? 1.25 : 0.79;
    const cz = -halfWidth * (mini ? 0.48 : 0.87);
    const ck = mini ? 0.4 : full ? 1.45 : 1;

    const cabinet = part('cabinet', [cx, cy, cz], electronics, 1);
    rod([cx, base, cz], [cx, cy, cz], 0.02 * ck, steel, electronics, 'cabinet');
    cabinet.box([0.32 * ck, 0.30 * ck, 0.042 * ck], [0, 0, -0.052 * ck], dark);
    for (const x of [-0.162, 0.162]) cabinet.box([0.018 * ck, 0.31 * ck, 0.125 * ck], [x * ck, 0, 0], pvcWhite);
    for (const y of [-0.145, 0.145]) cabinet.box([0.32 * ck, 0.018 * ck, 0.125 * ck], [0, y * ck, 0], pvcWhite);
    cabinet.box([0.145 * ck, 0.28 * ck, 0.01 * ck], [0.24 * ck, 0, 0.06 * ck], glass);

    const mod = (id, dx, dy) => part(id, [cx + dx * ck, cy + dy * ck, cz + 0.014 * ck], electronics, ck);
    const esp = mod('esp', -0.086, 0.034);
    esp.box([0.074, 0.094, 0.008], [0, 0, 0], green);
    esp.box([0.040, 0.044, 0.012], [0, 0.009, 0.009], steel);
    esp.box([0.032, 0.013, 0.004], [0, 0.035, 0.006], gold);

    const driver = mod('driver', 0.086, 0.036);
    driver.box([0.098, 0.076, 0.01], [0, 0, 0], blue);
    for (const x of [-0.025, 0.025]) driver.box([0.035, 0.034, 0.018], [x, 0.008, 0.013], dark);

    const supply = mod('supply', 0, -0.086);
    supply.box([0.215, 0.05, 0.032], [0, 0, 0], steel);
    for (let i = 0; i < 6; i++) supply.box([0.01, 0.028, 0.016], [-0.062 + i * 0.025, 0, 0.015], dark);

    if (ambientPos) {
      const [ax, ay, az] = ambientPos;
      const sht = part('sht', [ax, ay, az], electronics, mini ? 0.55 : 1);
      rod([ax, base, az], [ax, ay, az], mini ? 0.006 : 0.013, steel, electronics, 'sht');
      sht.cyl(0.02, 0.02, 0.075, [0, 0, 0], green);
      for (let i = 0; i < 5; i++) {
        sht.cyl(i === 4 ? 0.052 : 0.044, i === 4 ? 0.052 : 0.044, 0.011, [0, -0.035 + i * 0.018, 0], pvcWhite);
      }
    }

    if (full) {
      const fan = part('fan', [-halfLength + 0.015, 1.68, 0], electronics, 1.8);
      fan.box([0.055, 0.22, 0.22], [0, 0, 0], dark);
      fan.ring(0.091, 0.007, [0.034, 0, 0], steel).rotation.y = Math.PI / 2;
      for (const angle of [0, Math.PI / 3, 2 * Math.PI / 3]) {
        fan.box([0.015, 0.028, 0.162], [0.038, 0, 0], shell).rotation.x = angle;
      }
    }

    const signalZ = -halfWidth + (mini ? 0.018 : 0.04);
    const powerZ = -halfWidth - (mini ? 0.032 : 0.085);
    const cabBottom = [cx, cy - 0.16 * ck, cz + 0.01 * ck];
    const sigBusY = mini ? base + 0.022 : 0.21;
    const powBusY = mini ? base + 0.014 : 0.11;

    pipe('power', [[cx + 0.22 * ck, powBusY, powerZ], [cx, powBusY, powerZ], cabBottom]);
    if (pumpPos) {
      pipe('power', [cabBottom, [cx, powBusY, powerZ], [pumpPos[0], powBusY, powerZ], [pumpPos[0], powBusY, pumpPos[2]], pumpPos]);
    }
    if (full) {
      pipe('power', [[-halfLength, powBusY, powerZ], [-halfLength, 1.68, powerZ], [-halfLength, 1.68, 0]]);
    }
    if (floatPos) {
      pipe('signal', [cabBottom, [cx - 0.06 * ck, sigBusY, signalZ], [floatPos[0], sigBusY, signalZ], [floatPos[0], floatPos[1], floatPos[2]]]);
    }
    if (ambientPos) {
      pipe('signal', [[ambientPos[0], sigBusY, signalZ], [ambientPos[0], sigBusY, ambientPos[2]], ambientPos]);
    }
    for (const pos of sensorPositions) {
      pipe('signal', [[cx - 0.06 * ck, sigBusY, signalZ], [pos[0], sigBusY, signalZ], [pos[0], sigBusY, pos[2]], pos]);
    }

    return { ck };
  }

  // ============================================================================
  // 1. TORRE VERTICAL HIDROPÓNICA / AEROPÓNICA DE PVC 6"
  // ============================================================================
  if (systemId === 'tower') {
    const bucketR = mini ? 0.068 : full ? 0.165 : 0.152;
    const bucketH = mini ? 0.105 : full ? 0.33 : 0.30;
    const colR = mini ? 0.033 : full ? 0.086 : 0.080;
    const colH = mini ? 0.29 : full ? 1.32 : 1.12;
    const riserR = mini ? 0.0045 : 0.011;

    const towerCoords = mini
      ? [[0, 0, true]]
      : full
        ? [-2.1, -1.05, 0, 1.05, 2.1].flatMap((x, idx) => [[x, -0.92, idx === 2], [x, 0.92, idx === 2]])
        : [[-0.62, 0, false], [0, 0, true], [0.62, 0, false]];

    let mainPumpPos = null;
    let mainFloatPos = null;
    const solutionProbes = [];

    // Interconnecting bottom balance pipe for multi-tower setups
    if (!mini) {
      const balanceY = base + 0.055;
      if (full) {
        for (const z of [-0.92, 0.92]) {
          rod([-2.1, balanceY, z], [2.1, balanceY, z], 0.018, pvcGray, irrigation, 'filter');
          pipe('hydraulic', [[-2.1, balanceY, z], [2.1, balanceY, z]], 0.014);
        }
        rod([0, balanceY, -0.92], [0, balanceY, 0.92], 0.018, pvcGray, irrigation, 'filter');
        pipe('hydraulic', [[0, balanceY, -0.92], [0, balanceY, 0.92]], 0.014);
      } else {
        rod([-0.62, balanceY, 0], [0.62, balanceY, 0], 0.016, pvcGray, irrigation, 'filter');
        pipe('hydraulic', [[-0.62, balanceY, 0], [0.62, balanceY, 0]], 0.012);
      }
      const strainer = part('filter', [mini ? 0 : -0.31, balanceY, full ? 0.92 : 0], irrigation, 1);
      strainer.cyl(0.028, 0.028, 0.075, [0, 0, 0], blue).rotation.z = Math.PI / 2;
      strainer.ring(0.029, 0.005, [-0.03, 0, 0], gold).rotation.y = Math.PI / 2;
      strainer.ring(0.029, 0.005, [0.03, 0, 0], gold).rotation.y = Math.PI / 2;
    }

    towerCoords.forEach(([tx, tz, featured], tIdx) => {
      const bucketCenterY = base + bucketH / 2;
      const colBottomY = base + bucketH;
      const colCenterY = colBottomY + colH / 2;
      const colTopY = colBottomY + colH;

      // Reservoir bucket
      const tankGroup = featured
        ? part('tank', [tx, bucketCenterY, tz], irrigation, 1).group
        : (() => { const g = new THREE.Group(); g.position.set(tx, bucketCenterY, tz); irrigation.add(g); return g; })();

      if (featured) {
        const closedBucket = cylinder(bucketR, bucketR * 0.91, bucketH, [0, 0, 0], shell, tankGroup, 'tank');
        solidShells.push(closedBucket);

        const openBucketGeo = new THREE.CylinderGeometry(bucketR, bucketR * 0.91, bucketH, 28, 1, true, Math.PI * 0.35, Math.PI * 1.3);
        const openBucket = mesh(openBucketGeo, mat('#5c8172', { side: THREE.DoubleSide, roughness: 0.65 }), tankGroup, [0, 0, 0], 'tank');
        const glassWindowGeo = new THREE.CylinderGeometry(bucketR * 0.99, bucketR * 0.90, bucketH * 0.92, 18, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
        const glassWindow = mesh(glassWindowGeo, glass, tankGroup, [0, 0, 0], 'tank');
        const innerWater = cylinder(bucketR * 0.92, bucketR * 0.87, bucketH * 0.68, [0, -bucketH * 0.13, 0], solutionWater, tankGroup, 'tank');
        cutawayShells.push(openBucket, glassWindow, innerWater);
      } else {
        cylinder(bucketR, bucketR * 0.91, bucketH, [0, 0, 0], shell, tankGroup, 'tank');
      }
      // Bucket lid & handle rim
      cylinder(bucketR * 1.04, bucketR * 1.04, mini ? 0.014 : 0.028, [0, bucketH / 2 - 0.01, 0], dark, tankGroup, 'tank');

      // Submerged pump inside featured tower (and subtle riser feed in all towers)
      const pumpY = base + (mini ? 0.024 : 0.052);
      if (featured && !mainPumpPos) {
        const pump = part('pump', [tx, pumpY, tz], irrigation, 1);
        pump.box([mini ? 0.036 : 0.078, mini ? 0.028 : 0.062, mini ? 0.028 : 0.058], [0, 0, 0], dark);
        pump.box([mini ? 0.012 : 0.024, mini ? 0.022 : 0.048, mini ? 0.024 : 0.048], [mini ? -0.022 : -0.045, 0, 0], blue);
        pump.cyl(riserR * 1.35, riserR * 1.35, mini ? 0.018 : 0.032, [0, mini ? 0.02 : 0.04, 0], gold);
        mainPumpPos = [tx, pumpY, tz + bucketR * 0.6];

        // Float switch & solution probe on featured reservoir
        const floatPos = [tx - bucketR * 0.72, base + bucketH * 0.52, tz + bucketR * 0.45];
        const fl = part('level', floatPos, electronics, mini ? 0.55 : 1);
        fl.cyl(0.02, 0.02, 0.036, [0, 0, 0], pvcWhite);
        fl.cyl(0.008, 0.008, 0.045, [0, 0.03, 0], gold);
        mainFloatPos = floatPos;

        const solPos = [tx + bucketR * 0.68, base + bucketH * 0.62, tz + bucketR * 0.45];
        const sol = part('solutionSensor', solPos, electronics, mini ? 0.55 : 1);
        sol.cyl(0.012, 0.012, 0.11, [0, -0.03, 0], dark);
        sol.cyl(0.016, 0.016, 0.028, [0, 0.032, 0], blue);
        solutionProbes.push(solPos);

        if (mini) {
          const miniFilter = part('filter', [tx - 0.018, pumpY, tz], irrigation, 1);
          miniFilter.cyl(0.01, 0.01, 0.022, [0, 0, 0], blue).rotation.z = Math.PI / 2;
        }
      }

      // Central 1/2" PVC riser pipe inside every tower
      const riserTopY = colTopY - (mini ? 0.022 : 0.045);
      if (featured) {
        const riser = part('riser', [tx, (pumpY + riserTopY) / 2, tz], irrigation, 1);
        riser.cyl(riserR, riserR, riserTopY - pumpY, [0, 0, 0], blue);
      } else {
        cylinder(riserR, riserR, riserTopY - pumpY, [tx, (pumpY + riserTopY) / 2, tz], blue, irrigation, 'riser');
      }
      pipe('hydraulic', [[tx, pumpY, tz], [tx, riserTopY, tz]], riserR * 0.85);

      // Top shower rain diffuser plate under top cap
      if (featured) {
        const diff = part('diffuser', [tx, riserTopY, tz], irrigation, 1);
        diff.cyl(colR * 0.84, colR * 0.84, mini ? 0.010 : 0.020, [0, 0, 0], blue);
        diff.ring(colR * 0.65, mini ? 0.002 : 0.004, [0, -0.008, 0], steel).rotation.x = Math.PI / 2;
      } else {
        cylinder(colR * 0.82, colR * 0.82, mini ? 0.01 : 0.018, [tx, riserTopY, tz], blue, irrigation, 'diffuser');
      }

      // 6" PVC Column Shell (Solid vs Cutaway!)
      const colParent = featured
        ? part('column', [tx, colCenterY, tz], layers.structure, 1).group
        : (() => { const g = new THREE.Group(); g.position.set(tx, colCenterY, tz); layers.structure.add(g); return g; })();

      if (featured) {
        const fullCol = cylinder(colR, colR, colH, [0, 0, 0], pvcWhite, colParent, 'column');
        solidShells.push(fullCol);

        const cutColGeo = new THREE.CylinderGeometry(colR, colR, colH, 30, 1, true, Math.PI * 0.34, Math.PI * 1.32);
        const cutColOuter = mesh(cutColGeo, pvcCut, colParent, [0, 0, 0], 'column');
        const cutColInnerGeo = new THREE.CylinderGeometry(colR * 0.94, colR * 0.94, colH, 30, 1, true, Math.PI * 0.34, Math.PI * 1.32);
        const cutColInner = mesh(cutColInnerGeo, pvcInner, colParent, [0, 0, 0], 'column');
        cutawayShells.push(cutColOuter, cutColInner);
      } else {
        cylinder(colR, colR, colH, [0, 0, 0], pvcWhite, colParent, 'column');
      }

      // Removable top PVC end-cap
      cylinder(colR * 1.07, colR * 1.07, mini ? 0.016 : 0.034, [0, colH / 2 + (mini ? 0.004 : 0.01), 0], pvcWhite, colParent, 'column');

      // 45° Angled Pockets, Plants, Hanging Roots & Internal Cascade Drops!
      const levels = mini ? 4 : 6;
      const perRing = mini ? 3 : 5;
      const pocketR = mini ? 0.013 : 0.029;
      const pocketLen = mini ? 0.034 : 0.078;

      for (let lv = 0; lv < levels; lv++) {
        const py = colBottomY + colH * (0.13 + lv * (0.76 / Math.max(1, levels - 1)));
        for (let p = 0; p < perRing; p++) {
          const angle = (p / perRing) * Math.PI * 2 + (lv % 2) * (Math.PI / perRing);
          const inFrontWindow = featured && Math.cos(angle - Math.PI / 2) < -0.99; // keep all except direct front center blocking
          const sinA = Math.sin(angle);
          const cosA = Math.cos(angle);
          // Skip pockets directly in the open front cutaway window so the cutaway stays unobstructed!
          const frontFacing = featured && cosA > 0.56;

          const dirX = sinA;
          const dirZ = cosA;
          const pocketX = tx + dirX * (colR + pocketLen * 0.24);
          const pocketZ = tz + dirZ * (colR + pocketLen * 0.24);

          const outwardTilt = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(dirX * 0.72, 0.70, dirZ * 0.72).normalize(),
          );

          const pocketMesh = cylinder(pocketR, pocketR * 0.82, pocketLen, [pocketX, py, pocketZ], pvcWhite, layers.structure, 'column');
          pocketMesh.quaternion.copy(outwardTilt);

          const cupPos = [tx + dirX * (colR + pocketLen * 0.48), py + pocketLen * 0.24, tz + dirZ * (colR + pocketLen * 0.48)];
          const plantGroup = crops.addMixedCrop(
            plants,
            lv * perRing + p + tIdx,
            cupPos,
            mini ? 0.028 : 0.062,
            { hangDir: [dirX, 0, dirZ], tilt: outwardTilt },
          );

          if (frontFacing) {
            solidShells.push(pocketMesh, plantGroup);
          } else if (featured) {
            // Add hanging fibrous roots inside the cutaway chamber!
            const rootParent = lv === 3 && !points.has('roots')
              ? part('roots', [tx + dirX * (colR * 0.58), py - 0.01, tz + dirZ * (colR * 0.58)], plants, 1).group
              : plants;
            const rootPos = rootParent === plants
              ? [tx + dirX * (colR * 0.58), py - 0.01, tz + dirZ * (colR * 0.58)]
              : [0, 0, 0];
            const rootBundle = crops.addHangingRoots(rootParent, rootPos, mini ? 0.055 : 0.135, mini ? 0.014 : 0.032, 'roots');
            cutawayShells.push(rootBundle);
          }
        }
      }

      // Internal cascade rain droplets from top diffuser down into bucket
      const streamCount = featured ? (mini ? 6 : 12) : 4;
      for (let s = 0; s < streamCount; s++) {
        const sa = (s / streamCount) * Math.PI * 2;
        const sr = colR * (s % 2 === 0 ? 0.48 : 0.26);
        addDrop(
          [tx + Math.sin(sa) * sr, riserTopY - 0.02, tz + Math.cos(sa) * sr],
          riserTopY - (base + bucketH * 0.5),
          s * 0.13 + tIdx * 0.21,
        );
      }
    });

    buildControlAndAir({
      pumpPos: mainPumpPos,
      floatPos: mainFloatPos,
      sensorPositions: solutionProbes,
      ambientPos: [mini ? -0.14 : -0.32, mini ? base + 0.24 : full ? 0.95 : 0.78, mini ? -0.10 : full ? -0.35 : -0.28],
    });
  }

  // ============================================================================
  // 2. SISTEMA PIRAMIDAL EN "A" (NFT / CASCADA EN ZIGZAG POR GRAVEDAD)
  // ============================================================================
  if (systemId === 'pyramid') {
    const modules = mini
      ? [{ cx: 0, cz: 0, len: 0.44, halfSpan: 0.14, apexH: 0.33, tiers: 2 }]
      : full
        ? [-1.42, 1.32].flatMap(cx => [-0.96, 0.96].map(cz => ({
          cx, cz, len: 2.38, halfSpan: 0.46, apexH: 1.36, tiers: 4,
        })))
        : [{ cx: 0, cz: 0, len: 1.62, halfSpan: 0.39, apexH: 1.06, tiers: 3 }];

    const tubeR = mini ? 0.017 : full ? 0.046 : 0.042;
    let mainPumpPos = null;
    let mainFloatPos = null;
    const solutionProbes = [];

    modules.forEach((m, mIdx) => {
      const featured = mIdx === 0;
      const trestleXs = mini
        ? [m.cx - m.len * 0.38, m.cx + m.len * 0.38]
        : [m.cx - m.len * 0.42, m.cx, m.cx + m.len * 0.42];

      // 1. Triangular A-frame Trestles
      const frameParent = featured
        ? part('aframe', [m.cx, base, m.cz], layers.structure, 1).group
        : layers.structure;
      const toLocal = ([x, y, z]) => frameParent === layers.structure ? [x, y, z] : [x - m.cx, y - base, z - m.cz];
      const legR = mini ? 0.007 : 0.021;

      for (const tx of trestleXs) {
        const apex = toLocal([tx, base + m.apexH, m.cz]);
        const leftFoot = toLocal([tx, base, m.cz - m.halfSpan]);
        const rightFoot = toLocal([tx, base, m.cz + m.halfSpan]);
        rod(leftFoot, apex, legR, wood, frameParent, 'aframe');
        rod(rightFoot, apex, legR, wood, frameParent, 'aframe');
        const tieY = base + m.apexH * 0.22;
        const tieSpan = m.halfSpan * 0.78;
        rod(toLocal([tx, tieY, m.cz - tieSpan]), toLocal([tx, tieY, m.cz + tieSpan]), legR * 0.8, wood, frameParent, 'aframe');
      }
      // Ridge beam connecting trestle apexes
      rod(
        toLocal([trestleXs[0] - 0.04, base + m.apexH, m.cz]),
        toLocal([trestleXs.at(-1) + 0.04, base + m.apexH, m.cz]),
        legR * 0.85, wood, frameParent, 'aframe',
      );

      // 2. Lower Covered Nutrient Reservoir underneath the A-frame!
      if (featured) {
        const tankL = mini ? 0.26 : full ? 1.15 : 0.88;
        const tankH = mini ? 0.072 : full ? 0.28 : 0.22;
        const tankW = mini ? 0.14 : full ? 0.44 : 0.34;
        const tankPos = [m.cx, base + tankH / 2, m.cz];
        const tank = part('tank', tankPos, irrigation, 1);

        const solidBox = tank.box([tankL, tankH, tankW], [0, 0, 0], pvcWhite);
        solidShells.push(solidBox);

        // Cutaway tank box showing nutrient solution & submerged pump
        const backWall = tank.box([tankL, tankH, 0.016], [0, 0, -tankW / 2 + 0.008], pvcWhite);
        const bottomWall = tank.box([tankL, 0.016, tankW], [0, -tankH / 2 + 0.008, 0], pvcWhite);
        const leftWall = tank.box([0.016, tankH, tankW], [-tankL / 2 + 0.008, 0, 0], pvcWhite);
        const rightWall = tank.box([0.016, tankH, tankW], [tankL / 2 - 0.008, 0, 0], pvcWhite);
        const frontGlass = tank.box([tankL - 0.02, tankH * 0.86, 0.01], [0, -0.005, tankW / 2 - 0.005], glass);
        const waterFill = tank.box([tankL - 0.036, tankH * 0.62, tankW - 0.032], [0, -tankH * 0.14, 0], solutionWater);
        cutawayShells.push(backWall, bottomWall, leftWall, rightWall, frontGlass, waterFill);

        // Opaque lid with return port
        tank.box([tankL * 1.03, mini ? 0.01 : 0.022, tankW * 1.04], [0, tankH / 2 + 0.006, 0], pvcGray);

        // Submerged recirculation pump
        const pumpPos = [m.cx - tankL * 0.30, base + (mini ? 0.026 : 0.055), m.cz];
        const pump = part('pump', pumpPos, irrigation, 1);
        pump.box([mini ? 0.04 : 0.095, mini ? 0.028 : 0.066, mini ? 0.03 : 0.068], [0, 0, 0], dark);
        pump.cyl(mini ? 0.008 : 0.018, mini ? 0.008 : 0.018, mini ? 0.02 : 0.04, [0, mini ? 0.02 : 0.045, 0], blue);
        mainPumpPos = pumpPos;

        // Inline mesh filter on vertical supply hose
        const filterX = m.cx - m.len * 0.48;
        const filterY = base + m.apexH * 0.52;
        const filter = part('filter', [filterX, filterY, m.cz], irrigation, mini ? 0.48 : 1);
        filter.cyl(0.026, 0.026, 0.085, [0, 0, 0], dark);
        filter.cyl(0.019, 0.019, 0.04, [0.032, 0, 0], blue).rotation.z = Math.PI / 2;
        filter.ring(0.027, 0.005, [0, 0.032, 0], gold).rotation.x = Math.PI / 2;

        pipe('hydraulic', [pumpPos, [pumpPos[0], base + tankH + 0.05, m.cz], [filterX, base + tankH + 0.05, m.cz], [filterX, base + m.apexH + 0.04, m.cz]]);

        // Float switch & solution sensor
        mainFloatPos = [m.cx + tankL * 0.15, base + tankH * 0.52, m.cz + tankW * 0.35];
        const fl = part('level', mainFloatPos, electronics, mini ? 0.5 : 1);
        fl.cyl(0.022, 0.022, 0.038, [0, 0, 0], pvcWhite);
        fl.cyl(0.009, 0.009, 0.04, [0, 0.028, 0], gold);

        const solPos = [m.cx, base + tankH * 0.65, m.cz + tankW * 0.35];
        const sol = part('solutionSensor', solPos, electronics, mini ? 0.5 : 1);
        sol.cyl(0.012, 0.012, 0.12, [0, -0.035, 0], dark);
        sol.cyl(0.017, 0.017, 0.028, [0, 0.035, 0], green);
        solutionProbes.push(solPos);
      }

      // 3. Top "T" Splitter Manifold at the crest
      const inletX = m.cx - m.len * 0.48;
      const topTeeY = base + m.apexH + (mini ? 0.018 : 0.04);
      const topTierSpan = m.halfSpan * 0.30;
      const teeParent = featured
        ? part('manifold', [inletX, topTeeY, m.cz], irrigation, 1).group
        : (() => { const g = new THREE.Group(); g.position.set(inletX, topTeeY, m.cz); irrigation.add(g); return g; })();

      cylinder(pipeR * 1.4, pipeR * 1.4, topTierSpan * 2, [0, 0, 0], pvcGray, teeParent, 'manifold').rotation.x = Math.PI / 2;
      for (const side of [-1, 1]) {
        // Mini regulation valves on each branch
        box([mini ? 0.014 : 0.036, mini ? 0.008 : 0.016, mini ? 0.008 : 0.018],
          [0, mini ? 0.01 : 0.022, side * topTierSpan * 0.55], blue, teeParent, 'manifold');
      }
      if (!featured && mainPumpPos) {
        pipe('hydraulic', [[mainPumpPos[0], base + 0.32, m.cz], [inletX, base + 0.32, m.cz], [inletX, topTeeY, m.cz]]);
      }

      // 4. Stepped Horizontal Channels on Both Faces + Zigzag Gravity Cascade!
      const slopeDrop = mini ? 0.008 : 0.026;
      for (const side of [-1, 1]) {
        const tierEnds = [];
        for (let t = 0; t < m.tiers; t++) {
          // t = 0 is TOP level, t = m.tiers - 1 is LOWEST level
          const frac = (t + 0.75) / (m.tiers + 0.45);
          const midY = base + m.apexH * (1 - frac * 0.74);
          const tz = m.cz + side * (m.halfSpan * (0.28 + frac * 0.68));
          // Zigzag slope: even tiers flow -x -> +x; odd tiers flow +x -> -x!
          const forward = t % 2 === 0;
          const startX = m.cx - m.len / 2;
          const endX = m.cx + m.len / 2;
          const yLeft = forward ? midY + slopeDrop / 2 : midY - slopeDrop / 2;
          const yRight = forward ? midY - slopeDrop / 2 : midY + slopeDrop / 2;

          const a = [startX, yLeft, tz];
          const b = [endX, yRight, tz];
          tierEnds.push({ a, b, midY, tz, forward });

          const isCutawayChannel = featured && side === 1 && t === 1;
          const chanParent = featured && side === 1 && t === 0 && !points.has('channels')
            ? part('channels', [m.cx, midY, tz], layers.structure, 1).group
            : layers.structure;
          const cPos = p => chanParent === layers.structure ? p : [p[0] - m.cx, p[1] - midY, p[2] - tz];

          if (isCutawayChannel) {
            const fullTube = rod(cPos(a), cPos(b), tubeR, pvcWhite, chanParent, 'channels');
            solidShells.push(fullTube);

            // Half-open trough + blue NFT water film stream inside!
            const openTubeGeo = new THREE.CylinderGeometry(tubeR, tubeR, m.len, 22, 1, true, Math.PI * 0.45, Math.PI * 1.25);
            const openTube = mesh(openTubeGeo, pvcCut, chanParent, cPos([m.cx, midY, tz]), 'channels');
            openTube.rotation.z = Math.PI / 2;
            const nftFilm = box([m.len * 0.96, tubeR * 0.34, tubeR * 1.25], cPos([m.cx, midY - tubeR * 0.56, tz]), solutionWater, chanParent, 'channels');
            cutawayShells.push(openTube, nftFilm);
          } else {
            rod(cPos(a), cPos(b), tubeR, pvcWhite, chanParent, 'channels');
          }

          // Grey PVC reducer end caps
          for (const endPt of [a, b]) {
            const cap = cylinder(tubeR * 1.09, tubeR * 1.09, mini ? 0.014 : 0.036, cPos(endPt), pvcGray, chanParent, 'channels');
            cap.rotation.z = Math.PI / 2;
          }

          // Planting holes, net cups, hanging roots (in cutaway), and lush sun-lit crops!
          const plantCount = mini ? 4 : full ? 9 : 10;
          for (let p = 0; p < plantCount; p++) {
            const u = (p + 0.5) / plantCount;
            const px = THREE.MathUtils.lerp(startX + tubeR * 1.3, endX - tubeR * 1.3, u);
            const py = THREE.MathUtils.lerp(yLeft, yRight, u) + tubeR * 0.88;
            crops.addNetCup(plants, [px, py, tz], mini ? 0.42 : 0.9, 'channels');
            crops.addMixedCrop(plants, t * 7 + p + (side > 0 ? 1 : 0), [px, py + (mini ? 0.004 : 0.01), tz],
              mini ? 0.028 : 0.062, { hangDir: [0, 0, side], preferStrawberry: t === m.tiers - 1 });
            if (isCutawayChannel) {
              const rootBundle = crops.addHangingRoots(plants, [px, py - tubeR * 0.35, tz], tubeR * 1.35, tubeR * 0.6, 'channels');
              cutawayShells.push(rootBundle);
            }
          }
        }

        // Top inlet feed from top "T" splitter into Tier 0 start
        const topInlet = [m.cx - m.len / 2, tierEnds[0].a[1] + tubeR * 0.5, tierEnds[0].tz];
        pipe('hydraulic', [[inletX, topTeeY, m.cz], [inletX, topTeeY, tierEnds[0].tz], topInlet]);
        addDrop([topInlet[0] + 0.02, topInlet[1], topInlet[2]], tubeR * 1.3, side > 0 ? 0.2 : 0.7);

        // Zigzag downspouts connecting Tier t -> Tier t + 1 at alternating ends!
        for (let t = 0; t < m.tiers - 1; t++) {
          const upper = tierEnds[t];
          const lower = tierEnds[t + 1];
          const atRightEnd = upper.forward;
          const outPt = atRightEnd ? upper.b : upper.a;
          const inPt = atRightEnd ? lower.b : lower.a;
          const extX = outPt[0] + (atRightEnd ? 1 : -1) * (mini ? 0.016 : 0.038);

          const zigParent = featured && side === 1 && t === 0 && !points.has('zigzag')
            ? part('zigzag', [(outPt[0] + inPt[0]) / 2, (outPt[1] + inPt[1]) / 2, (outPt[2] + inPt[2]) / 2], irrigation, 1).group
            : irrigation;
          const zLocal = p => zigParent === irrigation
            ? p
            : [p[0] - zigParent.position.x, p[1] - zigParent.position.y, p[2] - zigParent.position.z];

          const elbowTop = [extX, outPt[1], outPt[2]];
          const elbowBot = [extX, inPt[1] + tubeR * 0.35, inPt[2]];
          rod(zLocal(outPt), zLocal(elbowTop), pipeR * 1.35, pvcGray, zigParent, 'zigzag');
          rod(zLocal(elbowTop), zLocal(elbowBot), pipeR * 1.35, pvcGray, zigParent, 'zigzag');
          rod(zLocal(elbowBot), zLocal([inPt[0], inPt[1] + tubeR * 0.35, inPt[2]]), pipeR * 1.35, pvcGray, zigParent, 'zigzag');

          pipe('hydraulic', [outPt, elbowTop, elbowBot, inPt]);
          addDrop(elbowTop, Math.max(0.04, outPt[1] - inPt[1]), t * 0.31 + (side > 0 ? 0 : 0.5));
        }

        // Lowest tier gravity return back to the lower reservoir tank!
        const lowest = tierEnds.at(-1);
        const exitPt = lowest.forward ? lowest.b : lowest.a;
        const retX = exitPt[0] + (lowest.forward ? 1 : -1) * (mini ? 0.018 : 0.04);
        const tankTopY = base + (mini ? 0.072 : full ? 0.28 : 0.22);
        const retTarget = [m.cx + (lowest.forward ? 0.22 : -0.22) * (mini ? 0.4 : 1), tankTopY, m.cz];

        const retParent = featured && side === 1 && !points.has('returnPipe')
          ? part('returnPipe', [retX, (exitPt[1] + tankTopY) / 2, (exitPt[2] + m.cz) / 2], irrigation, 1).group
          : irrigation;
        const rLocal = p => retParent === irrigation
          ? p
          : [p[0] - retParent.position.x, p[1] - retParent.position.y, p[2] - retParent.position.z];

        const corner1 = [retX, exitPt[1], exitPt[2]];
        const corner2 = [retX, tankTopY + (mini ? 0.015 : 0.035), m.cz + side * (mini ? 0.03 : 0.08)];
        rod(rLocal(exitPt), rLocal(corner1), pipeR * 1.3, pvcGray, retParent, 'returnPipe');
        rod(rLocal(corner1), rLocal(corner2), pipeR * 1.3, pvcGray, retParent, 'returnPipe');
        rod(rLocal(corner2), rLocal(retTarget), pipeR * 1.3, pvcGray, retParent, 'returnPipe');
        pipe('hydraulic', [exitPt, corner1, corner2, retTarget]);
        addDrop(corner1, Math.max(0.04, exitPt[1] - tankTopY), 0.42);
      }
    });

    buildControlAndAir({
      pumpPos: mainPumpPos,
      floatPos: mainFloatPos,
      sensorPositions: solutionProbes,
      ambientPos: [mini ? 0.16 : 0.35, mini ? base + 0.27 : full ? 1.05 : 0.86, 0],
    });
  }

  // ============================================================================
  // 3. CANALETAS HORIZONTALES / TUBOS PVC 4" APILADOS EN PARED O MARCO
  // ============================================================================
  if (systemId === 'wall') {
    const tubeR = mini ? 0.020 : full ? 0.056 : 0.052;
    const banks = mini
      ? [{ cx: 0, z: -halfWidth * 0.58, faceDir: 1, len: 0.46, tiers: 3, y0: base + 0.095, dy: 0.095 }]
      : full
        ? [-1.42, 1.32].flatMap(cx => [
          { cx, z: -halfWidth + 0.22, faceDir: 1, len: 2.42, tiers: 5, y0: base + 0.28, dy: 0.28 },
          { cx, z: halfWidth - 0.22, faceDir: -1, len: 2.42, tiers: 5, y0: base + 0.28, dy: 0.28 },
        ])
        : [
          { cx: 0, z: -halfWidth + 0.12, faceDir: 1, len: 1.62, tiers: 4, y0: base + 0.24, dy: 0.26 },
          { cx: 0, z: halfWidth - 0.12, faceDir: -1, len: 1.62, tiers: 4, y0: base + 0.24, dy: 0.26 },
        ];

    // Exterior service tank, float, pressure pump & inline irrigation filter
    const tankR = mini ? 0.042 : full ? 0.35 : 0.19;
    const tankH = mini ? 0.15 : full ? 0.92 : 0.46;
    const tankX = -halfLength - (mini ? 0.105 : full ? 0.95 : 0.65);
    const tankZ = -halfWidth * 0.48;
    const tank = part('tank', [tankX, base + tankH / 2, tankZ], irrigation, 1);
    tank.cyl(tankR, tankR, tankH, [0, 0, 0], shell);
    tank.cyl(tankR * 1.03, tankR * 1.03, mini ? 0.014 : 0.035, [0, tankH / 2 - 0.012, 0], dark);

    const floatPos = [tankX, base + tankH * 0.38, tankZ + tankR * 0.96];
    const fl = part('level', floatPos, electronics, mini ? 0.5 : 1);
    fl.cyl(0.024, 0.024, 0.04, [0, 0, 0], pvcWhite).rotation.x = Math.PI / 2;
    fl.cyl(0.014, 0.014, 0.036, [0, 0, -0.02], gold).rotation.x = Math.PI / 2;

    const lineY = base + (mini ? 0.038 : 0.12);
    const pumpX = -halfLength - (mini ? 0.075 : full ? 0.42 : 0.32);
    const pumpZ = tankZ + (mini ? 0.11 : full ? 0.45 : 0.24);
    const pump = part('pump', [pumpX, lineY, pumpZ], irrigation, k);
    pump.box([0.16, 0.02, 0.12], [0, -0.06, 0], steel);
    pump.cyl(0.044, 0.044, 0.11, [0, 0, 0], dark).rotation.z = Math.PI / 2;
    pump.cyl(0.052, 0.052, 0.04, [0.056, 0, 0], blue).rotation.z = Math.PI / 2;

    const filterX = -halfLength - (mini ? 0.03 : 0.11);
    const filter = part('filter', [filterX, lineY, pumpZ], irrigation, k);
    filter.cyl(0.03, 0.03, 0.085, [0, 0, 0], dark).rotation.z = Math.PI / 2;
    filter.cyl(0.02, 0.02, 0.044, [0, -0.035, 0], blue);

    const headerX = -halfLength + (mini ? 0.05 : 0.12);
    pipe('hydraulic', [[tankX + tankR, lineY, tankZ], [pumpX - 0.06 * k, lineY, tankZ], [pumpX - 0.06 * k, lineY, pumpZ], [pumpX, lineY, pumpZ]]);
    pipe('hydraulic', [[pumpX, lineY, pumpZ], [filterX, lineY, pumpZ], [headerX, lineY, pumpZ], [headerX, lineY, 0]]);

    const moistureProbes = [];

    banks.forEach((b, bIdx) => {
      const featured = bIdx === 0;
      const postZ = b.z - b.faceDir * (tubeR + (mini ? 0.008 : 0.02));
      const topPostY = b.y0 + (b.tiers - 1) * b.dy + tubeR * 1.4;
      const postXs = [b.cx - b.len * 0.42, b.cx, b.cx + b.len * 0.42];

      // 1. Vertical Support Frame & Metallic Pipe Strap Clamps
      const frameParent = featured
        ? part('wallFrame', [b.cx, base, postZ], layers.structure, 1).group
        : layers.structure;
      const fLocal = p => frameParent === layers.structure
        ? p
        : [p[0] - b.cx, p[1] - base, p[2] - postZ];

      for (const px of postXs) {
        rod(fLocal([px, base, postZ]), fLocal([px, topPostY, postZ]), mini ? 0.007 : 0.022, wood, frameParent, 'wallFrame');
      }
      rod(fLocal([postXs[0], topPostY, postZ]), fLocal([postXs.at(-1), topPostY, postZ]), mini ? 0.006 : 0.018, wood, frameParent, 'wallFrame');

      // 2. Vertical Riser Manifold with Per-Level Mini Regulation Valves
      const riserX = b.cx - b.len / 2 - (mini ? 0.022 : 0.055);
      const topTierY = b.y0 + (b.tiers - 1) * b.dy + tubeR * 1.15;
      const manParent = featured
        ? part('manifold', [riserX, (lineY + topTierY) / 2, b.z], irrigation, 1).group
        : irrigation;
      const mLocal = p => manParent === irrigation
        ? p
        : [p[0] - riserX, p[1] - (lineY + topTierY) / 2, p[2] - b.z];

      rod(mLocal([riserX, lineY, b.z]), mLocal([riserX, topTierY, b.z]), pipeR * 1.25, pvcGray, manParent, 'manifold');
      pipe('hydraulic', [[headerX, lineY, 0], [headerX, lineY, b.z], [riserX, lineY, b.z], [riserX, topTierY, b.z]]);

      // 3. Stepped Vertical Drain Collector at the exit end (+x)
      const drainX = b.cx + b.len / 2 + (mini ? 0.024 : 0.055);
      const topDrainY = b.y0 + (b.tiers - 1) * b.dy - 0.01;
      const drainParent = featured
        ? part('drainLine', [drainX, (base + topDrainY) / 2, b.z], irrigation, 1).group
        : irrigation;
      const dLocal = p => drainParent === irrigation
        ? p
        : [p[0] - drainX, p[1] - (base + topDrainY) / 2, p[2] - b.z];

      rod(dLocal([drainX, base + 0.03, b.z]), dLocal([drainX, topDrainY, b.z]), pipeR * 1.45, pvcGray, drainParent, 'drainLine');
      // Small collector Sump/Gutter box at bottom of drain pipe
      cylinder(mini ? 0.018 : 0.048, mini ? 0.015 : 0.042, mini ? 0.032 : 0.075,
        dLocal([drainX, base + (mini ? 0.018 : 0.04), b.z]), shell, drainParent, 'drainLine');

      // 4. Stacked Horizontal 4" PVC Pipes + Substrate + Strawberries + Drip Lines!
      for (let t = 0; t < b.tiers; t++) {
        const ty = b.y0 + t * b.dy;
        const slope = mini ? 0.005 : 0.014;
        const startPt = [b.cx - b.len / 2, ty + slope / 2, b.z];
        const endPt = [b.cx + b.len / 2, ty - slope / 2, b.z];

        const isCutawayTube = featured && t === 1;
        const tubeParent = featured && t === 2 && !points.has('wallTubes')
          ? part('wallTubes', [b.cx, ty, b.z], layers.structure, 1).group
          : layers.structure;
        const tLocal = p => tubeParent === layers.structure
          ? p
          : [p[0] - b.cx, p[1] - ty, p[2] - b.z];

        if (isCutawayTube) {
          const closedPipe = rod(tLocal(startPt), tLocal(endPt), tubeR, pvcWhite, tubeParent, 'wallTubes');
          solidShells.push(closedPipe);

          const openGeo = new THREE.CylinderGeometry(tubeR, tubeR, b.len, 24, 1, true,
            b.faceDir > 0 ? Math.PI * 0.42 : -Math.PI * 0.58, Math.PI * 1.25);
          const openPipe = mesh(openGeo, pvcCut, tubeParent, tLocal([b.cx, ty, b.z]), 'wallTubes');
          openPipe.rotation.z = Math.PI / 2;
          const gravelLayer = box([b.len * 0.96, tubeR * 0.28, tubeR * 1.35], tLocal([b.cx, ty - tubeR * 0.58, b.z]), gravel, tubeParent, 'wallTubes');
          const soilLayer = box([b.len * 0.96, tubeR * 0.72, tubeR * 1.65], tLocal([b.cx, ty - tubeR * 0.08, b.z]), soil, tubeParent, 'wallTubes');
          cutawayShells.push(openPipe, gravelLayer, soilLayer);
        } else {
          rod(tLocal(startPt), tLocal(endPt), tubeR, pvcWhite, tubeParent, 'wallTubes');
          // Top dark substrate strip visible along the open planting trough
          box([b.len * 0.88, tubeR * 0.26, tubeR * 1.05], tLocal([b.cx, ty + tubeR * 0.78, b.z]), soil, tubeParent, 'wallTubes');
        }

        // End caps + Metallic U-strap clamps around each 4" tube onto the posts
        for (const endP of [startPt, endPt]) {
          const cap = cylinder(tubeR * 1.07, tubeR * 1.07, mini ? 0.012 : 0.03, tLocal(endP), pvcWhite, tubeParent, 'wallTubes');
          cap.rotation.z = Math.PI / 2;
        }
        for (const px of postXs) {
          const clamp = mesh(new THREE.TorusGeometry(tubeR * 1.05, mini ? 0.0022 : 0.0055, 7, 20), steel, frameParent, fLocal([px, ty, b.z]), 'wallFrame');
          clamp.rotation.y = Math.PI / 2;
        }

        // Per-floor mini shutoff valve + horizontal micro-drip line
        const dripY = ty + tubeR * 1.15;
        box([mini ? 0.012 : 0.03, mini ? 0.008 : 0.016, mini ? 0.008 : 0.016],
          mLocal([riserX + (mini ? 0.008 : 0.02), dripY, b.z]), blue, manParent, 'manifold');
        pipe('hydraulic', [[riserX, dripY, b.z], [b.cx + b.len / 2 - 0.04, dripY, b.z]], pipeR * 0.65);

        // Drain elbow connecting tube exit into vertical drain collector
        rod(dLocal(endPt), dLocal([drainX, endPt[1], b.z]), pipeR * 1.1, pvcGray, drainParent, 'drainLine');
        addDrop([drainX, endPt[1] - 0.01, b.z], b.dy * 0.85, t * 0.25);

        // Strawberries (hanging red berries over the white 4" pipes!) & herbs + drippers
        const plantCount = mini ? 3 : full ? 10 : 5;
        for (let p = 0; p < plantCount; p++) {
          const u = (p + 0.5) / plantCount;
          const px = THREE.MathUtils.lerp(startPt[0] + tubeR * 1.4, endPt[0] - tubeR * 1.4, u);
          const py = THREE.MathUtils.lerp(startPt[1], endPt[1], u) + tubeR * 0.92;

          crops.addMixedCrop(plants, p + t * 3, [px, py, b.z], mini ? 0.028 : 0.064, {
            hangDir: [0, 0, b.faceDir],
            preferStrawberry: true,
          });

          // Individual dripper above each planting pocket
          const emParent = featured && t === b.tiers - 1 && p === 1 && !points.has('emitter')
            ? part('emitter', [px, dripY, b.z], irrigation, 1).group
            : irrigation;
          const ePos = emParent === irrigation ? [px, dripY, b.z] : [0, 0, 0];
          cylinder(mini ? 0.006 : 0.013, mini ? 0.006 : 0.013, mini ? 0.01 : 0.022, ePos, dark, emParent, 'emitter');
          cylinder(mini ? 0.003 : 0.008, mini ? 0.003 : 0.008, mini ? 0.007 : 0.012,
            [ePos[0], ePos[1] - (mini ? 0.007 : 0.014), ePos[2]], blue, emParent, 'emitter');
          addDrop([px, dripY - (mini ? 0.01 : 0.02), b.z], tubeR * 0.45, (p * 0.19 + t * 0.27) % 1);
        }

        // Moisture probes on featured wall: 1 in TOP tier (sunniest) and 1 in BOTTOM tier!
        if (featured && (t === 0 || t === b.tiers - 1)) {
          const probePos = [b.cx - b.len * 0.18, ty + tubeR * 1.08, b.z + b.faceDir * (tubeR * 0.25)];
          const pr = part('moisture', probePos, electronics, mini ? 0.55 : 1);
          pr.box([0.018, 0.085, 0.006], [0, -0.02, 0], dark);
          pr.box([0.028, 0.03, 0.014], [0, 0.026, 0], green);
          moistureProbes.push(probePos);
        }
      }
    });

    buildControlAndAir({
      pumpPos: [pumpX, lineY + 0.03 * k, pumpZ],
      floatPos,
      sensorPositions: moistureProbes,
      ambientPos: [0, mini ? base + 0.25 : full ? 0.95 : 0.72, 0],
    });
  }

  function setCutaway(enabled) {
    for (const m of solidShells) m.visible = !enabled;
    for (const m of cutawayShells) m.visible = enabled;
  }

  // Start with cutaway disabled unless toggled by main UI
  setCutaway(false);

  function locate() {
    locateComponents(root, points, mini ? 0.022 : full ? 0.07 : 0.042);
    const ck = mini ? 0.4 : full ? 1.45 : 1;
    points.get('esp')?.anchor.add(new THREE.Vector3(-0.12 * ck, 0.06 * ck, 0));
    points.get('driver')?.anchor.add(new THREE.Vector3(0.12 * ck, 0.08 * ck, 0));
    points.get('supply')?.anchor.add(new THREE.Vector3(0.12 * ck, -0.11 * ck, 0));
  }
  locate();

  const entries = cultivationSystems[systemId].entries;
  return {
    equipment: { points, routes, entries, locate },
    drips,
    setCutaway,
    hasCutaway: solidShells.length > 0 || cutawayShells.length > 0,
  };
}
