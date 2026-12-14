import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PhoneScreenRenderer } from './phoneScreenCanvas.js';
import { createPhoneModel } from './createPhoneModel.js';
import { createFloatingProfileLayers } from './createFloatingProfileLayers.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export class StageScene {
  constructor(container, { onTapIg, onSelectPost, onHoverHint } = {}) {
    this.container = container;
    this.onTapIg = onTapIg;
    this.onSelectPost = onSelectPost;
    this.onHoverHint = onHoverHint;

    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    this.pointer = new THREE.Vector2(0, 0);
    this.targetPointer = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-99, -99);

    this.inspectMode = false;
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.dragVelocity = { x: 0, y: 0 };
    this.lastMouse = { x: 0, y: 0 };

    this.hoveredPostIndex = -1;
    this.hoveredIg = false;
    this.clock = new THREE.Clock();
    this.rafId = null;

    this._initRenderer();
    this._initScene();
    this._bindEvents();
    this._animate();
  }

  _initRenderer() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    this.camera.position.set(0, 0.05, 5.2);
  }

  _initScene() {
    this.scene = new THREE.Scene();

    // Softbox studio environment reflections for titanium frame & OLED glass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Editorial studio lighting
    const ambient = new THREE.AmbientLight(0xfff4ea, 0.35);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffcb9a, 2.2);
    keyLight.position.set(3.5, 4.2, 4.5);
    this.scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xe85d9e, 5.5, 16, Math.PI / 4, 0.6);
    rimLight.position.set(-4.2, 2.2, -2.5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x88a8ff, 0.9);
    fillLight.position.set(-3.2, -1.5, 3.0);
    this.scene.add(fillLight);

    // Dynamic OLED canvas texture
    this.screenRenderer = new PhoneScreenRenderer();
    this.screenTexture = new THREE.CanvasTexture(this.screenRenderer.canvas);
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;
    this.screenTexture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.screenRenderer.onTextureReady = () => {
      this.screenTexture.needsUpdate = true;
    };

    // 3D Phone Assembly
    this.phone = createPhoneModel(this.screenTexture);
    this.scene.add(this.phone.root);

    // Floating Spatial Profile Layers (Exploded 3D UI)
    this.floatingLayers = createFloatingProfileLayers();
    this.phone.phoneGroup.add(this.floatingLayers.group);

    // Subtle ambient bokeh particles in background
    const count = 130;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const c1 = new THREE.Color(0xf4c27a);
    const c2 = new THREE.Color(0xe85d9e);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -1.5 - Math.random() * 6;

      const c = Math.random() > 0.45 ? c1 : c2;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);

    // Subtle glowing floor halo under phone
    const haloGeo = new THREE.RingGeometry(1.05, 1.85, 64);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe85d9e,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
    });
    this.floorHalo = new THREE.Mesh(haloGeo, haloMat);
    this.floorHalo.position.set(0, -1.95, 0);
    this.scene.add(this.floorHalo);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    this._onPointerMove = (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.targetPointer.set(nx, ny);
      this.pointerNDC.set(nx, ny);

      if (this.inspectMode && this.isDragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.dragOffset.y += dx * 0.008;
        this.dragOffset.x += dy * 0.006;
        this.dragVelocity.x = dy * 0.002;
        this.dragVelocity.y = dx * 0.002;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      }
    };

    this._onPointerDown = (e) => {
      if (this.inspectMode) {
        this.isDragging = true;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      }
    };

    this._onPointerUp = () => {
      this.isDragging = false;
    };

    this._onClick = () => {
      if (this.hoveredIg && this.onTapIg) {
        this.onTapIg();
        return;
      }
      if (this.hoveredPostIndex >= 0 && this.onSelectPost) {
        this.onSelectPost(this.hoveredPostIndex);
      }
    };

    const el = this.renderer.domElement;
    window.addEventListener('pointermove', this._onPointerMove);
    el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    el.addEventListener('click', this._onClick);
  }

  setScrollProgress(p) {
    this.targetScrollProgress = clamp01(p);
  }

  setInspectMode(enabled) {
    this.inspectMode = enabled;
    if (!enabled) {
      this.dragOffset = { x: 0, y: 0 };
      this.dragVelocity = { x: 0, y: 0 };
    }
  }

  _updateInteractions() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // Check IG icon hover when on home screen
    this.hoveredIg = false;
    this.hoveredPostIndex = -1;

    if (this.scrollProgress < 0.27) {
      const hits = this.raycaster.intersectObject(this.phone.screenMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        const { x: u, y: v } = hits[0].uv;
        if (this.screenRenderer.isHitOnIgIcon(u, v)) {
          this.hoveredIg = true;
        }
      }
    } else if (this.scrollProgress > 0.44) {
      const cardHits = this.raycaster.intersectObjects(this.floatingLayers.interactiveMeshes, false);
      if (cardHits.length > 0) {
        const idx = cardHits[0].object.userData.postIndex;
        if (typeof idx === 'number') {
          this.hoveredPostIndex = idx;
        }
      }
    }

    const canvasEl = this.renderer.domElement;
    if (this.inspectMode) {
      canvasEl.style.cursor = this.isDragging ? 'grabbing' : 'grab';
    } else if (this.hoveredIg || this.hoveredPostIndex >= 0) {
      canvasEl.style.cursor = 'pointer';
    } else {
      canvasEl.style.cursor = 'default';
    }

    if (this.onHoverHint) {
      if (this.hoveredIg) {
        this.onHoverHint('Click Instagram to open @aria.vance');
      } else if (this.hoveredPostIndex >= 0) {
        this.onHoverHint('Click 3D card to inspect campaign');
      } else {
        this.onHoverHint(null);
      }
    }
  }

  _updateChoreography(time) {
    const p = this.scrollProgress;
    const isNarrow = (this.container.clientWidth || window.innerWidth) < 960;

    // 1. Update dynamic OLED screen texture
    this.screenRenderer.render(time, p);
    this.screenTexture.needsUpdate = true;

    // 2. Touch orb & 3D shockwave animation around IG icon
    const igUV = this.screenRenderer.getIgIconUV();
    const { width: sw, height: sh, surfaceZ } = this.phone.screenSize;
    const igLocalX = (igUV.u - 0.5) * sw;
    const igLocalY = (igUV.v - 0.5) * sh;

    const approach = smoothstep(0.06, 0.19, p);
    const press = smoothstep(0.18, 0.23, p) * (1 - smoothstep(0.24, 0.30, p));
    const fadeOut = 1 - smoothstep(0.24, 0.31, p);

    const hoverBob = Math.sin(time * 3.0) * 0.025 * (1 - press);
    const hoverScale = this.hoveredIg ? 1.18 : 1.0;

    this.phone.tapRig.visible = fadeOut > 0.01;
    this.phone.tapRig.position.set(
      lerp(igLocalX + 0.24, igLocalX, approach),
      lerp(igLocalY - 0.26, igLocalY, approach),
      surfaceZ + 0.14 - press * 0.12 + hoverBob
    );
    this.phone.tapRig.scale.setScalar((0.85 + 0.15 * approach) * hoverScale);
    this.phone.touchOrb.material.opacity = 0.9 * fadeOut;
    this.phone.touchHalo.material.opacity = (0.75 + 0.2 * Math.sin(time * 4)) * fadeOut;
    this.phone.touchHalo.rotation.z = time * 0.8;

    // Expanding 3D glass shockwave on tap
    const waveT = clamp01((p - 0.20) / 0.13);
    this.phone.shockwave.position.x = igLocalX;
    this.phone.shockwave.position.y = igLocalY;
    this.phone.shockwave.scale.setScalar(0.6 + waveT * 4.4);
    this.phone.shockwave.material.opacity = waveT > 0 && waveT < 1 ? (1 - waveT) * 0.85 : 0;

    // 3. Camera & Phone Multi-Act Keyframes
    // Act I (0..0.18): Hero right-offset POV looking at user's phone
    // Act II (0.18..0.34): Tap recoil + zoom dive into Instagram screen
    // Act III (0.34..0.64): Pull back centered for Exploded 3D Profile & Follower Cards
    // Act IV (0.64..1.00): Glide phone left & sculptural showcase turn for Media Kit
    const tDive = smoothstep(0.16, 0.31, p);
    const tExplode = smoothstep(0.33, 0.46, p);
    const tKit = smoothstep(0.66, 0.84, p);

    // Camera Z distance
    let camZ = lerp(isNarrow ? 5.85 : 5.15, isNarrow ? 4.4 : 3.65, tDive);
    camZ = lerp(camZ, isNarrow ? 7.1 : 6.1, tExplode);
    camZ = lerp(camZ, isNarrow ? 5.9 : 4.85, tKit);

    // Phone root position
    let posX = lerp(isNarrow ? 0 : 0.72, 0.0, tDive);
    posX = lerp(posX, 0.0, tExplode);
    posX = lerp(posX, isNarrow ? 0.0 : -1.58, tKit);

    let posY = lerp(isNarrow ? 0.62 : -0.04, isNarrow ? 0.35 : 0.06, tDive);
    posY = lerp(posY, isNarrow ? 0.2 : -0.06, tExplode);
    posY = lerp(posY, isNarrow ? 0.72 : 0.0, tKit);

    // Phone rotation across acts
    const recoilX = Math.sin(clamp01((p - 0.20) / 0.10) * Math.PI) * 0.12;
    let rotY = lerp(isNarrow ? -0.22 : -0.38, 0.04, tDive);
    rotY = lerp(rotY, -0.14, tExplode);
    rotY = lerp(rotY, 0.52 + Math.sin(time * 0.4) * 0.12, tKit);

    let rotX = lerp(-0.14, -0.02, tDive) + recoilX;
    rotX = lerp(rotX, -0.04, tExplode);
    rotX = lerp(rotX, 0.06, tKit);

    let rotZ = lerp(0.05, 0.0, tDive);
    rotZ = lerp(rotZ, -0.02, tExplode);

    // Add gentle floating motion + pointer parallax + optional inspect drag
    const floatY = Math.sin(time * 1.15) * 0.045;
    this.phone.root.position.set(posX, posY + floatY, 0);

    if (!this.inspectMode) {
      this.dragOffset.x *= 0.92;
      this.dragOffset.y *= 0.92;
    } else if (!this.isDragging) {
      this.dragOffset.x += this.dragVelocity.x;
      this.dragOffset.y += this.dragVelocity.y;
      this.dragVelocity.x *= 0.93;
      this.dragVelocity.y *= 0.93;
    }

    this.phone.phoneGroup.rotation.set(
      rotX - this.pointer.y * 0.08 + this.dragOffset.x,
      rotY + this.pointer.x * 0.12 + this.dragOffset.y,
      rotZ
    );

    this.camera.position.set(this.pointer.x * 0.12, 0.04 + this.pointer.y * 0.08, camZ);
    this.camera.lookAt(0, 0, 0);

    // 4. Exploded 3D Profile Layers (Followers Pill + Reach Pill + 5 Post Cards)
    // Peaks at p = 0.46..0.60, then retracts cleanly before Act IV Media Kit enters
    const explodeAmount = smoothstep(0.35, 0.46, p) * (1 - smoothstep(0.61, 0.74, p));
    this.floatingLayers.update(explodeAmount, time, this.hoveredPostIndex);

    // 5. Ambient particles drift
    this.particles.rotation.y = time * 0.025 + this.pointer.x * 0.05;
    this.particles.rotation.x = this.pointer.y * 0.03;
    this.floorHalo.position.x = posX;
    this.floorHalo.material.opacity = 0.06 + explodeAmount * 0.07;
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());

    const time = this.clock.getElapsedTime();
    this.scrollProgress += (this.targetScrollProgress - this.scrollProgress) * 0.085;
    this.pointer.lerp(this.targetPointer, 0.08);

    this._updateInteractions();
    this._updateChoreography(time);

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.dispose();
    if (this.envRT) this.envRT.dispose();
  }
}
