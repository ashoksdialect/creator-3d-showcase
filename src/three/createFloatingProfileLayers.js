import * as THREE from 'three';
import { CREATOR } from '../data/creator.js';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function makeRoundedPlaneGeometry(width, height, radius) {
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

  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + width / 2) / width;
    uv[i * 2 + 1] = (pos.getY(i) + height / 2) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function makeGlassBadgeTexture(drawFn, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createFollowerPillMesh() {
  const tex = makeGlassBadgeTexture((ctx, w, h) => {
    roundRect(ctx, 6, 6, w - 12, h - 12, 42);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, 'rgba(20, 18, 26, 0.94)');
    bg.addColorStop(1, 'rgba(34, 22, 34, 0.94)');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.strokeStyle = 'rgba(244, 194, 122, 0.48)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Live pulse dot
    ctx.fillStyle = '#53e3a6';
    ctx.beginPath();
    ctx.arc(54, 62, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(`@${CREATOR.handle.toUpperCase()} · LIVE AUDIENCE`, 80, 70);

    ctx.fillStyle = '#f4c27a';
    ctx.font = '700 84px "Cormorant Garamond", serif';
    ctx.fillText(CREATOR.stats.followersDisplay, 46, 170);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px "Instrument Sans", sans-serif';
    ctx.fillText('Followers', 265, 162);

    // Growth chip
    roundRect(ctx, 456, 118, 250, 62, 31);
    ctx.fillStyle = 'rgba(232, 93, 158, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 93, 158, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ff98c8';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${CREATOR.stats.engagementRate} ENG RATE`, 581, 158);
  }, 760, 230);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(makeRoundedPlaneGeometry(1.52, 0.46, 0.085), mat);
  return mesh;
}

function createReachPillMesh() {
  const tex = makeGlassBadgeTexture((ctx, w, h) => {
    roundRect(ctx, 6, 6, w - 12, h - 12, 38);
    ctx.fillStyle = 'rgba(17, 17, 23, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('30-DAY CAMPAIGN REACH', 42, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 72px "Cormorant Garamond", serif';
    ctx.fillText(CREATOR.stats.monthlyReach, 42, 146);

    ctx.fillStyle = '#f4c27a';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(`${CREATOR.stats.avgReelPlays} AVG REEL`, 255, 138);
  }, 640, 195);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(makeRoundedPlaneGeometry(1.28, 0.39, 0.075), mat);
  return mesh;
}

function createPostCard(post, index, textureLoader) {
  const group = new THREE.Group();
  const cardW = 0.78;
  const cardH = 1.04;

  // Backing dark glass frame
  const frameGeo = makeRoundedPlaneGeometry(cardW + 0.045, cardH + 0.22, 0.06);
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x141319,
    metalness: 0.25,
    roughness: 0.2,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.position.y = -0.08;
  group.add(frameMesh);

  // Editorial image plane
  const photoGeo = makeRoundedPlaneGeometry(cardW, cardH, 0.045);
  const photoTex = textureLoader.load(post.image);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  photoTex.anisotropy = 8;

  const photoMat = new THREE.MeshBasicMaterial({
    map: photoTex,
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const photoMesh = new THREE.Mesh(photoGeo, photoMat);
  photoMesh.position.z = 0.008;
  photoMesh.userData = { postIndex: index, post };
  group.add(photoMesh);

  // Bottom caption / metrics strip
  const labelTex = makeGlassBadgeTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 26px "Instrument Sans", sans-serif';
    ctx.fillText(post.brand, 18, 38);

    ctx.fillStyle = '#f4c27a';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(`♥ ${post.likes}   ▶ ${post.reach}`, 18, 76);
  }, 520, 102);

  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTex,
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(cardW, 0.15), labelMat);
  labelMesh.position.set(0, -cardH / 2 - 0.09, 0.01);
  group.add(labelMesh);

  // Curated spatial layout slots fanning cleanly around the phone without overlapping pills or phone header
  const targets = [
    { pos: new THREE.Vector3(-1.72, 0.28, 0.38), rot: new THREE.Euler(0.04, 0.26, -0.04) },
    { pos: new THREE.Vector3(1.72, 0.28, 0.42), rot: new THREE.Euler(0.04, -0.26, 0.04) },
    { pos: new THREE.Vector3(-1.62, -0.92, 0.52), rot: new THREE.Euler(-0.05, 0.22, 0.03) },
    { pos: new THREE.Vector3(1.62, -0.92, 0.48), rot: new THREE.Euler(-0.05, -0.22, -0.03) },
    { pos: new THREE.Vector3(0.0, -1.42, 0.66), rot: new THREE.Euler(-0.14, 0.0, 0.0) },
  ];

  // Start positions match the 3x2 grid inside the phone screen
  const col = index % 3;
  const row = Math.floor(index / 3);
  const startPos = new THREE.Vector3((col - 1) * 0.42, -0.35 - row * 0.52, 0.11);

  return {
    group,
    frameMat,
    photoMat,
    labelMat,
    photoMesh,
    startPos,
    targetPos: targets[index].pos,
    targetRot: targets[index].rot,
    hoverAmount: 0,
  };
}

export function createFloatingProfileLayers() {
  const group = new THREE.Group();
  const textureLoader = new THREE.TextureLoader();

  const followerPill = createFollowerPillMesh();
  group.add(followerPill);

  const reachPill = createReachPillMesh();
  group.add(reachPill);

  const cards = CREATOR.posts.slice(0, 5).map((post, idx) => {
    const card = createPostCard(post, idx, textureLoader);
    group.add(card.group);
    return card;
  });

  const interactiveMeshes = cards.map((c) => c.photoMesh);

  function update(explodeProgress, time, hoveredPostIndex = -1) {
    const t = Math.max(0, Math.min(1, explodeProgress));
    const ease = 1 - Math.pow(1 - t, 3);

    // Follower pill pops forward cleanly at upper-right (below top navbar)
    followerPill.material.opacity = Math.min(1, ease * 1.35);
    followerPill.position.set(
      0.35 + 1.28 * ease,
      0.72 + 0.36 * ease + Math.sin(time * 1.4) * 0.025,
      0.12 + 0.52 * ease
    );
    followerPill.rotation.set(0.04 * ease, -0.22 * ease, 0.01 * ease);
    const pillScale = 0.52 + 0.44 * ease;
    followerPill.scale.setScalar(pillScale);

    // Reach pill floats cleanly at upper-left (mirroring follower pill, above post cards)
    reachPill.material.opacity = Math.min(1, ease * 1.35);
    reachPill.position.set(
      -0.35 - 1.28 * ease,
      0.72 + 0.36 * ease + Math.cos(time * 1.2) * 0.025,
      0.12 + 0.48 * ease
    );
    reachPill.rotation.set(0.04 * ease, 0.22 * ease, -0.01 * ease);
    reachPill.scale.setScalar(0.52 + 0.44 * ease);

    // 5 editorial cards emerge from the screen grid into 3D space
    cards.forEach((card, i) => {
      const stagger = Math.max(0, Math.min(1, (t - i * 0.05) / 0.72));
      const cEase = 1 - Math.pow(1 - stagger, 3);

      const isHovered = hoveredPostIndex === i;
      card.hoverAmount += ((isHovered ? 1 : 0) - card.hoverAmount) * 0.14;

      const floatY = Math.sin(time * 1.3 + i * 1.1) * 0.032 * cEase;
      card.group.position.lerpVectors(card.startPos, card.targetPos, cEase);
      card.group.position.y += floatY + card.hoverAmount * 0.06;
      card.group.position.z += card.hoverAmount * 0.16;

      card.group.rotation.set(
        card.targetRot.x * cEase,
        card.targetRot.y * cEase,
        card.targetRot.z * cEase
      );

      const sc = (0.36 + 0.64 * cEase) * (1 + card.hoverAmount * 0.06);
      card.group.scale.setScalar(sc);

      const op = Math.min(1, cEase * 1.4);
      card.frameMat.opacity = op * 0.92;
      card.photoMat.opacity = op;
      card.labelMat.opacity = op;
    });
  }

  return {
    group,
    interactiveMeshes,
    update,
  };
}
