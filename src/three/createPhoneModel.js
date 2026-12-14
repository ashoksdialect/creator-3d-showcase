import * as THREE from 'three';

function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Normalizes ShapeGeometry UVs cleanly to [0..1] across the screen plane
 * so the 1024x2218 canvas maps pixel-accurately onto the rounded OLED glass.
 */
function normalizeScreenUVs(geometry, width, height) {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + width / 2) / width;
    uv[i * 2 + 1] = (y + height / 2) / height;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function createPhoneModel(screenTexture) {
  const root = new THREE.Group();
  const phoneGroup = new THREE.Group();
  root.add(phoneGroup);

  const phoneW = 1.48;
  const phoneH = 3.06;
  const depth = 0.14;
  const cornerR = 0.22;

  // Materials
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x26242a,
    metalness: 0.92,
    roughness: 0.24,
  });

  const backGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x121116,
    metalness: 0.15,
    roughness: 0.36,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });

  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x070709,
    metalness: 0.2,
    roughness: 0.18,
  });

  // Main extruded titanium chassis
  const bodyShape = createRoundedRectShape(phoneW, phoneH, cornerR);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  bodyGeo.translate(0, 0, -depth / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, titaniumMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  phoneGroup.add(bodyMesh);

  // Subtle front black bezel border
  const bezelShape = createRoundedRectShape(phoneW - 0.04, phoneH - 0.04, cornerR - 0.02);
  const bezelGeo = new THREE.ShapeGeometry(bezelShape, 24);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.z = depth / 2 + 0.026;
  phoneGroup.add(bezelMesh);

  // Active OLED screen plane
  const screenW = phoneW - 0.11;
  const screenH = phoneH - 0.11;
  const screenShape = createRoundedRectShape(screenW, screenH, cornerR - 0.055);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 28);
  normalizeScreenUVs(screenGeo, screenW, screenH);

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
    toneMapped: false,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = depth / 2 + 0.029;
  screenMesh.name = 'phone-oled-screen';
  phoneGroup.add(screenMesh);

  // Physical protective glass layer for subtle studio specular streaks
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.045,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
    depthWrite: false,
  });
  const glassMesh = new THREE.Mesh(screenGeo, glassMat);
  glassMesh.position.z = depth / 2 + 0.032;
  phoneGroup.add(glassMesh);

  // Machined side buttons
  const btnGeoLeft = new THREE.BoxGeometry(0.022, 0.24, 0.042);
  [-0.1, 0.22].forEach((by) => {
    const vol = new THREE.Mesh(btnGeoLeft, titaniumMat);
    vol.position.set(-phoneW / 2 - 0.028, by + 0.35, 0);
    phoneGroup.add(vol);
  });
  const actionBtn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.042), titaniumMat);
  actionBtn.position.set(-phoneW / 2 - 0.028, 0.86, 0);
  phoneGroup.add(actionBtn);

  const powerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.042), titaniumMat);
  powerBtn.position.set(phoneW / 2 + 0.028, 0.44, 0);
  phoneGroup.add(powerBtn);

  // Rear matte ceramic plate + triple-lens camera island
  const backShape = createRoundedRectShape(phoneW - 0.04, phoneH - 0.04, cornerR - 0.02);
  const backGeo = new THREE.ShapeGeometry(backShape, 20);
  backGeo.rotateY(Math.PI);
  const backMesh = new THREE.Mesh(backGeo, backGlassMat);
  backMesh.position.z = -depth / 2 - 0.026;
  phoneGroup.add(backMesh);

  const islandGroup = new THREE.Group();
  islandGroup.position.set(0.28, 0.94, -depth / 2 - 0.036);
  phoneGroup.add(islandGroup);

  const islandShape = createRoundedRectShape(0.68, 0.72, 0.14);
  const islandGeo = new THREE.ExtrudeGeometry(islandShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  islandGeo.rotateY(Math.PI);
  const islandMesh = new THREE.Mesh(islandGeo, backGlassMat);
  islandGroup.add(islandMesh);

  const lensRingGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.04, 32);
  lensRingGeo.rotateX(Math.PI / 2);
  const lensCoreGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.044, 28);
  lensCoreGeo.rotateX(Math.PI / 2);
  const lensCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1024,
    metalness: 0.3,
    roughness: 0.05,
    clearcoat: 1.0,
  });

  const lensOffsets = [
    [0.16, 0.17],
    [0.16, -0.17],
    [-0.15, 0.0],
  ];
  lensOffsets.forEach(([lx, ly]) => {
    const ring = new THREE.Mesh(lensRingGeo, titaniumMat);
    ring.position.set(lx, ly, -0.04);
    islandGroup.add(ring);

    const core = new THREE.Mesh(lensCoreGeo, lensCoreMat);
    core.position.set(lx, ly, -0.043);
    islandGroup.add(core);
  });

  // 3D Touch Cursor + Shockwave Rig anchored in screen space
  const tapRig = new THREE.Group();
  phoneGroup.add(tapRig);

  const orbGeo = new THREE.SphereGeometry(0.068, 32, 32);
  const orbMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe0ee,
    emissive: 0xe85d9e,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.65,
    thickness: 0.3,
    transparent: true,
    opacity: 0.92,
  });
  const touchOrb = new THREE.Mesh(orbGeo, orbMat);
  tapRig.add(touchOrb);

  const haloGeo = new THREE.RingGeometry(0.095, 0.118, 48);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf4c27a,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const touchHalo = new THREE.Mesh(haloGeo, haloMat);
  touchHalo.position.z = -0.01;
  tapRig.add(touchHalo);

  // Expanding 3D shockwave ring on the glass surface
  const waveGeo = new THREE.RingGeometry(0.11, 0.145, 56);
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0xe85d9e,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const shockwave = new THREE.Mesh(waveGeo, waveMat);
  shockwave.position.z = depth / 2 + 0.045;
  phoneGroup.add(shockwave);

  return {
    root,
    phoneGroup,
    screenMesh,
    glassMesh,
    screenSize: { width: screenW, height: screenH, surfaceZ: depth / 2 + 0.032 },
    tapRig,
    touchOrb,
    touchHalo,
    shockwave,
  };
}
