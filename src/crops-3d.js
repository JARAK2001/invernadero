import * as THREE from 'three';

export function createCropFactory({ mesh, mat, cylinder }) {
  const greenLeaves = ['#4f7d36', '#6d9b44', '#3b6f37'].map(c => mat(c));
  const purpleLeaves = ['#6e324b', '#86425c', '#53673c'].map(c => mat(c));
  const herbLeaves = ['#357a3e', '#4c934c'].map(c => mat(c));
  const strawLeaves = ['#3c7634', '#538d41'].map(c => mat(c));
  const berryRed = mat('#d42c2c', { roughness: 0.42 });
  const berryUnripe = mat('#dce89c', { roughness: 0.55 });
  const flowerWhite = mat('#fcfcf7', { roughness: 0.5 });
  const flowerCenter = mat('#eab93b', { roughness: 0.5 });
  const stemMat = mat('#5b843f');
  const rootMat = mat('#e7dec5', { roughness: 0.85 });
  const cupMat = mat('#2f3b36', { roughness: 0.7 });
  const spongeMat = mat('#8d6e4c', { roughness: 0.9 });

  const sphereGeo = new THREE.SphereGeometry(1, 9, 7);
  const coneGeo = new THREE.ConeGeometry(1, 1.8, 8);
  const stemGeo = new THREE.CylinderGeometry(0.12, 0.16, 1, 6);

  function addNetCup(parent, [x, y, z], scale = 1, key = 'plants') {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    cylinder(0.028 * scale, 0.021 * scale, 0.042 * scale, [0, -0.018 * scale, 0], cupMat, group, key);
    cylinder(0.025 * scale, 0.025 * scale, 0.012 * scale, [0, -0.001 * scale, 0], spongeMat, group, key);
    const rim = mesh(new THREE.TorusGeometry(0.028 * scale, 0.003 * scale, 6, 16), cupMat, group, [0, 0.003 * scale, 0], key);
    rim.rotation.x = Math.PI / 2;
    return group;
  }

  function addLettuce(parent, [x, y, z], spread = 0.065, purple = false, key = 'plants', tilt = null) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    if (tilt) group.quaternion.copy(tilt);
    parent.add(group);
    const palette = purple ? purpleLeaves : greenLeaves;
    for (let i = 0; i < 10; i++) {
      const ring = i < 6 ? 0 : 1;
      const angle = i * 2.35;
      const dist = spread * (ring ? 0.28 : 0.5);
      const leaf = mesh(sphereGeo, palette[i % palette.length], group,
        [dist * Math.cos(angle), spread * (0.24 + ring * 0.22), dist * Math.sin(angle)], key);
      leaf.scale.set(spread * 0.56, spread * 0.22, spread * 0.92);
      leaf.rotation.set(Math.cos(angle) * (ring ? 0.65 : 0.38), angle, Math.sin(angle) * (ring ? 0.65 : 0.38));
    }
    return group;
  }

  function addStrawberry(parent, [x, y, z], spread = 0.065, hangDir = [0, 0, 1], key = 'plants', tilt = null) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    if (tilt) group.quaternion.copy(tilt);
    parent.add(group);

    for (let i = 0; i < 7; i++) {
      const angle = i * 0.9 + 0.2;
      const leaf = mesh(sphereGeo, strawLeaves[i % 2], group,
        [0.44 * spread * Math.cos(angle), spread * 0.35 + (i % 2) * 0.008, 0.44 * spread * Math.sin(angle)], key);
      leaf.scale.set(spread * 0.48, spread * 0.14, spread * 0.78);
      leaf.rotation.set(Math.cos(angle) * 0.45, angle, Math.sin(angle) * 0.45);
    }

    // Hanging strawberry fruits and blossom towards hangDir
    const dir = new THREE.Vector3(...hangDir).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const berries = [
      { offset: 0.78, lateral: -0.26, drop: -0.45, size: 0.22, mat: berryRed },
      { offset: 0.92, lateral: 0.18, drop: -0.58, size: 0.25, mat: berryRed },
      { offset: 0.68, lateral: 0.36, drop: -0.32, size: 0.16, mat: berryUnripe },
    ];
    for (const b of berries) {
      const bx = (dir.x * b.offset + side.x * b.lateral) * spread;
      const bz = (dir.z * b.offset + side.z * b.lateral) * spread;
      const by = b.drop * spread;
      const stem = mesh(stemGeo, stemMat, group, [bx * 0.55, by * 0.35 + spread * 0.12, bz * 0.55], key);
      stem.scale.set(spread * 0.09, spread * 0.75, spread * 0.09);
      stem.rotation.x = dir.z * 0.55;
      stem.rotation.z = -dir.x * 0.55;

      const berry = mesh(coneGeo, b.mat, group, [bx, by, bz], key);
      berry.scale.set(spread * b.size, spread * b.size * 0.85, spread * b.size);
      berry.rotation.x = Math.PI;
    }

    // Small white strawberry blossom
    const fx = (dir.x * 0.55 - side.x * 0.35) * spread;
    const fz = (dir.z * 0.55 - side.z * 0.35) * spread;
    const fy = spread * 0.38;
    const blossom = mesh(sphereGeo, flowerWhite, group, [fx, fy, fz], key);
    blossom.scale.set(spread * 0.19, spread * 0.06, spread * 0.19);
    const center = mesh(sphereGeo, flowerCenter, group, [fx, fy + spread * 0.04, fz], key);
    center.scale.set(spread * 0.08, spread * 0.06, spread * 0.08);
    return group;
  }

  function addHerb(parent, [x, y, z], spread = 0.06, key = 'plants', tilt = null) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    if (tilt) group.quaternion.copy(tilt);
    parent.add(group);
    for (let s = 0; s < 3; s++) {
      const a = s * 2.1;
      const sx = Math.cos(a) * spread * 0.18;
      const sz = Math.sin(a) * spread * 0.18;
      const stem = mesh(stemGeo, stemMat, group, [sx, spread * 0.45, sz], key);
      stem.scale.set(spread * 0.12, spread * 0.9, spread * 0.12);
      for (let tier = 0; tier < 3; tier++) {
        const ly = spread * (0.28 + tier * 0.28);
        const lAngle = a + tier * 1.4;
        for (const sign of [-1, 1]) {
          const leaf = mesh(sphereGeo, herbLeaves[(tier + s) % 2], group,
            [sx + sign * Math.cos(lAngle) * spread * 0.28, ly, sz + sign * Math.sin(lAngle) * spread * 0.28], key);
          leaf.scale.set(spread * 0.34, spread * 0.1, spread * 0.22);
          leaf.rotation.set(0.25 * sign, lAngle, -0.2 * sign);
        }
      }
    }
    return group;
  }

  function addMixedCrop(parent, index, pos, spread, opts = {}) {
    const { hangDir = [0, 0, 1], key = 'plants', tilt = null, preferStrawberry = false } = opts;
    const mod = index % 4;
    if (preferStrawberry ? mod !== 2 : mod === 1) {
      return addStrawberry(parent, pos, spread * 1.05, hangDir, key, tilt);
    }
    if (mod === 2) return addLettuce(parent, pos, spread, true, key, tilt);
    if (mod === 3) return addHerb(parent, pos, spread * 0.95, key, tilt);
    return addLettuce(parent, pos, spread, false, key, tilt);
  }

  function addHangingRoots(parent, [x, y, z], length = 0.14, width = 0.024, key = 'roots') {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25;
      const rx = Math.cos(a) * width * 0.45;
      const rz = Math.sin(a) * width * 0.45;
      const h = length * (0.72 + (i % 3) * 0.14);
      const strand = mesh(stemGeo, rootMat, group, [rx, -h * 0.5, rz], key);
      strand.scale.set(width * 0.26, h, width * 0.26);
      strand.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
    }
    return group;
  }

  return { addNetCup, addLettuce, addStrawberry, addHerb, addMixedCrop, addHangingRoots };
}
