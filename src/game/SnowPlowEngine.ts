import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createAlpineChalet,
  createClockTower,
  createCocoaPickup,
  createFencePerimeter,
  createMountainRing,
  createPineForest,
  createPlowGarage,
  createPlowTruck,
  createSnowman,
  createStreetLamp,
  type PlowTruckRig,
} from './models';
import {
  buildHudSnapshot,
  createSimulation,
  purchaseShopUpgrade,
  resetShift,
  stepSimulation,
  type SimulationState,
} from './simulation';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  GARAGE_ZONE,
  ICE_PATCHES,
  isPointInsideBuilding,
  isPointOnRoad,
  ROAD_RECTS,
  SNOW_TILE_SIZE,
  STREETLAMP_POSITIONS,
  TOWN_BUILDINGS,
  WORLD_HALF_EXTENT,
} from './townLayout';
import type {
  FloatingEvent,
  GamePhase,
  HudSnapshot,
  InputState,
  UpgradeId,
} from './types';
import { getTruckStats, loadProgress, saveProgress } from './upgrades';

// Pre-allocated scratch math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _color = new THREE.Color();

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFloatingEvent: (event: FloatingEvent) => void;
}

const PARTICLE_POOL_SIZE = 220;
const SNOWFLAKE_COUNT = 150;
const SKID_POOL_SIZE = 160;

export class SnowPlowEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private textures: ProceduralTextureSet;
  private sound: SoundEngine;
  private isSoftwareGl: boolean;

  private sim: SimulationState;
  private truckRig: PlowTruckRig;
  private snowInstanced: THREE.InstancedMesh;
  private snowDirtySet = new Set<number>();

  // Bonus prop meshes keyed by prop id
  private propMeshes = new Map<string, THREE.Group>();
  private chimneyTops: THREE.Vector3[] = [];
  private garagePadMat: THREE.MeshBasicMaterial;

  // Pooled snow-spray & smoke particles (zero GC typed arrays)
  private particleMesh: THREE.InstancedMesh;
  private pActive = new Uint8Array(PARTICLE_POOL_SIZE);
  private pX = new Float32Array(PARTICLE_POOL_SIZE);
  private pY = new Float32Array(PARTICLE_POOL_SIZE);
  private pZ = new Float32Array(PARTICLE_POOL_SIZE);
  private pVx = new Float32Array(PARTICLE_POOL_SIZE);
  private pVy = new Float32Array(PARTICLE_POOL_SIZE);
  private pVz = new Float32Array(PARTICLE_POOL_SIZE);
  private pAge = new Float32Array(PARTICLE_POOL_SIZE);
  private pLife = new Float32Array(PARTICLE_POOL_SIZE);
  private pScale = new Float32Array(PARTICLE_POOL_SIZE);
  private pGravity = new Float32Array(PARTICLE_POOL_SIZE);
  private pCursor = 0;

  // Pooled falling winter snowflakes
  private flakeMesh: THREE.InstancedMesh;
  private fX = new Float32Array(SNOWFLAKE_COUNT);
  private fY = new Float32Array(SNOWFLAKE_COUNT);
  private fZ = new Float32Array(SNOWFLAKE_COUNT);
  private fSpeed = new Float32Array(SNOWFLAKE_COUNT);
  private fPhase = new Float32Array(SNOWFLAKE_COUNT);

  // Pooled drift tire tracks
  private skidMesh: THREE.InstancedMesh;
  private skidCursor = 0;
  private skidTimer = 0;

  // Camera & Juice state
  private frustumSize = 27;
  private camTarget = new THREE.Vector3(0, 0, 0);
  private camOffset = new THREE.Vector3(26, 25, 26);
  private trauma = 0;
  private hitstopTimer = 0;
  private elapsed = 0;
  private smokeTimer = 0;
  private floatingEventId = 1;

  // Input state
  private heldKeys = new Set<string>();
  private touchInput: Partial<InputState> = {};

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private hudThrottleAccum = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, autostart: boolean) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    // Detect software WebGL strictly from GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'game-canvas';
    container.appendChild(this.renderer.domElement);

    // Scene & horizon-matched alpine mist fog
    this.scene = new THREE.Scene();
    const skyMistColor = 0xc2d8ee;
    this.scene.background = new THREE.Color(skyMistColor);
    this.scene.fog = new THREE.FogExp2(skyMistColor, 0.0064);

    // Mandatory studio PBR environment map (on every device)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // True Isometric Orthographic Camera
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.5,
      260
    );

    // Procedural Textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Load saved progress & init simulation
    const saved = loadProgress();
    this.sim = createSimulation({
      shiftNumber: 1,
      coins: saved.coins,
      upgrades: saved.upgrades,
      bestCombo: saved.bestCombo,
      phase: autostart ? 'playing' : 'title',
    });

    // Build Lighting Rig
    this.setupLighting();

    // Build Cozy Mountain Town World
    this.garagePadMat = this.buildEnvironment();

    // Build Hero Snow-Plow Truck
    this.truckRig = createPlowTruck(this.textures, !this.isSoftwareGl);
    this.truckRig.setBladeWidth(getTruckStats(this.sim.upgrades).bladeWidth);
    this.scene.add(this.truckRig.root);

    // Build Instanced Snow Field
    this.snowInstanced = this.buildSnowInstancedMesh();
    this.scene.add(this.snowInstanced);

    // Build Bonus Props (Snowmen & Hot Cocoa)
    this.buildBonusPropMeshes();

    // Build Pooled Particle Systems
    this.particleMesh = this.buildParticlePool();
    this.scene.add(this.particleMesh);

    this.flakeMesh = this.buildSnowflakePool();
    this.scene.add(this.flakeMesh);

    this.skidMesh = this.buildSkidPool();
    this.scene.add(this.skidMesh);

    // Position initial camera & truck
    this.syncTruckVisuals(0);
    if (this.sim.phase === 'playing') {
      this.camTarget.set(this.sim.truck.x, 0.5, this.sim.truck.z);
      this.camera.position.copy(this.camTarget).add(this.camOffset);
      this.camera.lookAt(this.camTarget);
    } else {
      this.updateTitleCamera(0);
    }

    // Pre-warm shaders on real GPU (skip on software WebGL)
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Sync initial DOM state & HUD
    this.syncBodyDataset();
    this.emitHudSnapshot();

    // Start loop
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    // Cool alpine twilight sky / crisp shadow HemisphereLight fill
    const hemi = new THREE.HemisphereLight(0x88b4e3, 0x3b4d63, 0.88);
    hemi.position.set(0, 60, 0);
    this.scene.add(hemi);

    // Warm golden-hour alpine directional sunlight (single shadow caster, tight frustum)
    const sun = new THREE.DirectionalLight(0xffd296, 1.55);
    sun.position.set(34, 46, 22);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 140;
    const d = 48;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    // Subtle cool rim backlight to separate snowbanks and roofs
    const rim = new THREE.DirectionalLight(0x78b2ec, 0.42);
    rim.position.set(-30, 18, -28);
    this.scene.add(rim);

    // 3 warm cozy village PointLights (unshadowed, capped <= 4)
    const plazaGlow = new THREE.PointLight(0xffb84d, 22, 24, 1.5);
    plazaGlow.position.set(0, 5.5, 0);
    const garageGlow = new THREE.PointLight(0xffa938, 22, 20, 1.5);
    garageGlow.position.set(GARAGE_ZONE.x, 4.0, GARAGE_ZONE.z - 2.0);
    const bakeryGlow = new THREE.PointLight(0xffbe63, 18, 20, 1.5);
    bakeryGlow.position.set(15.5, 4.0, -11.5);
    this.scene.add(plazaGlow, garageGlow, bakeryGlow);
  }

  private buildEnvironment(): THREE.MeshBasicMaterial {
    const castShadow = !this.isSoftwareGl;

    // 1. Expansive snowy alpine valley floor extending far into the horizon fog
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.snowAlbedo,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.14,
      roughness: 0.78,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), terrainMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = 0;
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // 2. Cobblestone Village Streets (elevated by +0.025 on Y to prevent Z-fighting)
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.roadAlbedo,
      bumpMap: this.textures.roadBump,
      bumpScale: 0.08,
      roughness: 0.82,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x3b4858,
      roughness: 0.84,
      metalness: 0.08,
    });

    for (let i = 0; i < ROAD_RECTS.length; i++) {
      const r = ROAD_RECTS[i];
      // Distinct dark alpine stone curb outlining every street so roads pop against yard snow
      const curb = new THREE.Mesh(new THREE.BoxGeometry(r.w + 1.2, 0.14, r.d + 1.2), curbMat);
      curb.position.set(r.x, 0.01 + i * 0.0004, r.z);
      curb.receiveShadow = true;
      this.scene.add(curb);

      const road = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(r.x, 0.095 + i * 0.0005, r.z);
      road.receiveShadow = true;
      this.scene.add(road);
    }

    // 3. Slick Ice Patches (glossy pale blue ice decals on specific roads)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xa8dcfa,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    for (const patch of ICE_PATCHES) {
      const iceGeo = new THREE.CircleGeometry(1, 20);
      const ice = new THREE.Mesh(iceGeo, iceMat);
      ice.rotation.x = -Math.PI / 2;
      ice.scale.set(patch.rx, patch.rz, 1);
      ice.position.set(patch.x, 0.112, patch.z);
      this.scene.add(ice);
    }

    // 4. Garage Shop Golden Zone Pad (elevated cleanly above road y=0.095)
    const padMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    const padRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 28), padMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(GARAGE_ZONE.x, 0.125, GARAGE_ZONE.z);
    this.scene.add(padRing);

    const padInner = new THREE.Mesh(
      new THREE.CircleGeometry(2.55, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.28,
      })
    );
    padInner.rotation.x = -Math.PI / 2;
    padInner.position.set(GARAGE_ZONE.x, 0.12, GARAGE_ZONE.z);
    this.scene.add(padInner);

    // 5. Cozy Village Buildings (Clock Tower, Plow Garage, Alpine Chalets, Bakery, Lodges)
    for (const b of TOWN_BUILDINGS) {
      if (b.kind === 'clocktower') {
        this.scene.add(createClockTower(b, this.textures, castShadow));
      } else if (b.kind === 'garage') {
        this.scene.add(createPlowGarage(b, this.textures, castShadow));
      } else {
        const { group, chimneyTopWorld } = createAlpineChalet(b, this.textures, castShadow);
        this.scene.add(group);
        this.chimneyTops.push(chimneyTopWorld);
      }
    }

    // 6. Warm Wrought-Iron Streetlamps
    for (const sl of STREETLAMP_POSITIONS) {
      this.scene.add(createStreetLamp(sl.x, sl.z, sl.rot));
    }

    // 7. Split-Rail Timber Perimeter Fence
    this.scene.add(createFencePerimeter(WORLD_HALF_EXTENT - 6.2));

    // 8. Dense Snowy Pine Forest (inner block accents + outer mountain forest belt)
    const treePositions: Array<{ x: number; z: number; scale: number; tint: number }> = [];
    // Inner village courtyard decorative pines
    const innerTrees = [
      { x: -12, z: -12, scale: 0.85 },
      { x: -22, z: -18, scale: 0.95 },
      { x: -22, z: -10, scale: 0.8 },
      { x: 10, z: -20, scale: 0.92 },
      { x: 21, z: -20, scale: 0.88 },
      { x: 22, z: -10, scale: 0.82 },
      { x: 10, z: 19, scale: 0.9 },
      { x: 22, z: 20, scale: 0.95 },
      { x: 21, z: 10, scale: 0.8 },
      { x: -10, z: 20, scale: 0.85 },
    ];
    for (let i = 0; i < innerTrees.length; i++) {
      treePositions.push({ ...innerTrees[i], tint: (i % 5) * 0.22 - 0.4 });
    }

    // Outer forest grove surrounding the town naturally
    for (let i = 0; i < 115; i++) {
      const angle = (i / 115) * Math.PI * 2 + (i % 3) * 0.08;
      const dist = 42 + ((i * 19) % 24);
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      if (isPointOnRoad(tx, tz) || isPointInsideBuilding(tx, tz, 3.2)) continue;
      const scale = 0.85 + ((i * 7) % 10) * 0.045;
      const tint = ((i * 13) % 10) * 0.1 - 0.5;
      treePositions.push({ x: tx, z: tz, scale, tint });
    }
    this.scene.add(createPineForest(treePositions, castShadow));

    // 9. Distant Snow-Capped Mountain Ring
    this.scene.add(createMountainRing());

    return padMat;
  }

  private buildSnowInstancedMesh(): THREE.InstancedMesh {
    // Slightly pillowed snow mound tile geometry
    const geo = new THREE.BoxGeometry(SNOW_TILE_SIZE * 0.96, 0.72, SNOW_TILE_SIZE * 0.96);
    geo.translate(0, 0.36, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.1,
      roughness: 0.72,
      metalness: 0.04,
    });

    const count = Math.max(1, this.sim.snowTiles.length);
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;

    this.populateAllSnowInstances(mesh);
    return mesh;
  }

  private populateAllSnowInstances(mesh: THREE.InstancedMesh): void {
    const tiles = this.sim.snowTiles;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const hScale = tile.visualHeight;
      if (hScale <= 0.01) {
        _dummy.position.set(tile.x, -2, tile.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        _dummy.position.set(tile.x, 0.1, tile.z);
        _dummy.rotation.set(0, ((tile.index * 37) % 4) * (Math.PI / 2), 0);
        _dummy.scale.set(1, hScale, 1);
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      // Fresh powder is crisp warm white; deep drifts are vivid glacier blue-white
      if (tile.initialDepth >= 2) {
        _color.setHex(0xa8d2f4);
      } else {
        const shade = 0.96 + ((tile.index * 17) % 5) * 0.01;
        _color.setRGB(shade, shade * 0.99, shade * 0.97);
      }
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private rebuildSnowMeshForShift(): void {
    this.scene.remove(this.snowInstanced);
    this.snowInstanced.geometry.dispose();
    (this.snowInstanced.material as THREE.Material).dispose();
    this.snowDirtySet.clear();
    this.snowInstanced = this.buildSnowInstancedMesh();
    this.scene.add(this.snowInstanced);
  }

  private buildBonusPropMeshes(): void {
    for (const prop of this.sim.bonusProps) {
      const group =
        prop.kind === 'snowman'
          ? createSnowman(this.textures)
          : createCocoaPickup(this.textures);
      group.position.set(prop.x, 0, prop.z);
      this.scene.add(group);
      this.propMeshes.set(prop.id, group);
    }
  }

  private buildParticlePool(): THREE.InstancedMesh {
    const geo = new THREE.DodecahedronGeometry(0.24, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, PARTICLE_POOL_SIZE);
    mesh.frustumCulled = false;
    _dummy.position.set(0, -20, 0);
    _dummy.scale.set(0.001, 0.001, 0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      mesh.setMatrixAt(i, _dummy.matrix);
      mesh.setColorAt(i, _color.setHex(0xffffff));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    life: number,
    gravity: number,
    hexColor: number
  ): void {
    const idx = this.pCursor;
    this.pCursor = (this.pCursor + 1) % PARTICLE_POOL_SIZE;

    this.pActive[idx] = 1;
    this.pX[idx] = x;
    this.pY[idx] = y;
    this.pZ[idx] = z;
    this.pVx[idx] = vx;
    this.pVy[idx] = vy;
    this.pVz[idx] = vz;
    this.pAge[idx] = 0;
    this.pLife[idx] = life;
    this.pScale[idx] = scale;
    this.pGravity[idx] = gravity;

    this.particleMesh.setColorAt(idx, _color.setHex(hexColor));
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private spawnSnowSpray(
    wx: number,
    wz: number,
    dirX: number,
    dirZ: number,
    count: number,
    isDeep: boolean
  ): void {
    const num = Math.min(20, count);
    for (let i = 0; i < num; i++) {
      const spread = (Math.random() - 0.5) * 3.8;
      const spd = 4.2 + Math.random() * 5.2;
      this.spawnParticle(
        wx + (Math.random() - 0.5) * 1.6,
        0.5 + Math.random() * 0.4,
        wz + (Math.random() - 0.5) * 1.6,
        dirX * spd + spread,
        3.2 + Math.random() * 3.6,
        dirZ * spd + (Math.random() - 0.5) * 3.2,
        0.65 + Math.random() * 0.85,
        0.48 + Math.random() * 0.34,
        14.5,
        isDeep ? 0xd9efff : 0xffffff
      );
    }
  }

  private buildSnowflakePool(): THREE.InstancedMesh {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mesh = new THREE.InstancedMesh(geo, mat, SNOWFLAKE_COUNT);
    mesh.frustumCulled = false;

    for (let i = 0; i < SNOWFLAKE_COUNT; i++) {
      this.fX[i] = (Math.random() - 0.5) * 70;
      this.fY[i] = Math.random() * 24;
      this.fZ[i] = (Math.random() - 0.5) * 70;
      this.fSpeed[i] = 1.6 + Math.random() * 1.8;
      this.fPhase[i] = Math.random() * Math.PI * 2;
    }
    return mesh;
  }

  private buildSkidPool(): THREE.InstancedMesh {
    const geo = new THREE.PlaneGeometry(0.45, 0.95);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x26313e,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, SKID_POOL_SIZE);
    mesh.frustumCulled = false;
    _dummy.position.set(0, -10, 0);
    _dummy.scale.set(0.001, 0.001, 0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  private dropDriftSkidMarks(): void {
    const t = this.sim.truck;
    const fwdX = Math.sin(t.heading);
    const fwdZ = Math.cos(t.heading);
    const rightX = Math.cos(t.heading);
    const rightZ = -Math.sin(t.heading);

    for (const side of [-1.02, 1.02]) {
      const idx = this.skidCursor;
      this.skidCursor = (this.skidCursor + 1) % SKID_POOL_SIZE;
      const wx = t.x - fwdX * 1.32 + rightX * side;
      const wz = t.z - fwdZ * 1.32 + rightZ * side;

      _dummy.position.set(wx, 0.115, wz);
      _dummy.rotation.set(0, t.heading, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      this.skidMesh.setMatrixAt(idx, _dummy.matrix);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  private clearSkidMarks(): void {
    _dummy.position.set(0, -10, 0);
    _dummy.scale.set(0.001, 0.001, 0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      this.skidMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  // --- Public Control API for React Game Shell ---

  public startGame(): void {
    this.sound.unlock();
    this.heldKeys.clear();
    if (this.sim.phase === 'title') {
      this.sim.phase = 'playing';
      // Snap smoothly toward truck
      this.camTarget.set(this.sim.truck.x, 0.5, this.sim.truck.z);
    } else if (this.sim.phase === 'victory') {
      resetShift(this.sim, this.sim.shiftNumber + 1);
      this.rebuildSnowMeshForShift();
      this.clearSkidMarks();
      this.sim.phase = 'playing';
    } else if (this.sim.phase === 'gameover') {
      resetShift(this.sim, this.sim.shiftNumber);
      this.rebuildSnowMeshForShift();
      this.clearSkidMarks();
      this.sim.phase = 'playing';
    } else if (this.sim.phase === 'paused' || this.sim.phase === 'shop') {
      this.sim.phase = 'playing';
    }
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  public restartShift(): void {
    this.sound.unlock();
    this.heldKeys.clear();
    resetShift(this.sim, this.sim.shiftNumber);
    this.rebuildSnowMeshForShift();
    this.clearSkidMarks();
    this.sim.phase = 'playing';
    this.camTarget.set(this.sim.truck.x, 0.5, this.sim.truck.z);
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  public returnToTitle(): void {
    this.heldKeys.clear();
    this.sim.phase = 'title';
    this.sound.updateDrivingAudio(false, 0, false, false);
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  public setPhase(phase: GamePhase): void {
    this.heldKeys.clear();
    this.sim.phase = phase;
    if (phase !== 'playing') {
      this.sound.updateDrivingAudio(false, 0, false, false);
    }
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  public togglePause(): void {
    if (this.sim.phase === 'playing') {
      this.setPhase('paused');
    } else if (this.sim.phase === 'paused') {
      this.setPhase('playing');
    } else if (this.sim.phase === 'shop') {
      this.setPhase('playing');
    }
  }

  public toggleShop(): void {
    this.sound.unlock();
    if (this.sim.phase === 'playing') {
      this.setPhase('shop');
    } else if (this.sim.phase === 'shop') {
      this.setPhase('playing');
    }
  }

  public buyUpgrade(id: UpgradeId): boolean {
    this.sound.unlock();
    const res = purchaseShopUpgrade(this.sim, id);
    if (!res.purchased) return false;

    this.sound.playUpgradeBuy();
    this.truckRig.setBladeWidth(getTruckStats(this.sim.upgrades).bladeWidth);
    this.persistCurrentProgress();
    this.emitHudSnapshot();
    return true;
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.emitHudSnapshot();
    return muted;
  }

  public setTouchInput(patch: Partial<InputState>): void {
    this.sound.unlock();
    this.touchInput = { ...this.touchInput, ...patch };
  }

  private persistCurrentProgress(): void {
    saveProgress({
      coins: this.sim.coins,
      upgrades: this.sim.upgrades,
      highestShift: this.sim.shiftNumber,
      bestCombo: this.sim.bestComboOverall,
    });
  }

  private syncBodyDataset(): void {
    if (typeof document === 'undefined') return;
    // Map shop to 'paused' or 'playing' cleanly? Let's expose exact semantic phase
    const domState =
      this.sim.phase === 'victory'
        ? 'gameover'
        : this.sim.phase === 'shop'
          ? 'paused'
          : this.sim.phase;
    document.body.dataset.state = domState;
    document.body.dataset.phase = this.sim.phase;
    document.body.dataset.clearPercent = String(Math.round((this.sim.clearedSnowTiles / Math.max(1, this.sim.totalSnowTiles)) * 100));
    document.body.dataset.coins = String(Math.round(this.sim.coins));
  }

  private emitHudSnapshot(): void {
    this.syncBodyDataset();
    this.callbacks.onHudUpdate(buildHudSnapshot(this.sim, this.sound.isMuted()));
  }

  private pushFloating(text: string, tone: FloatingEvent['tone']): void {
    this.callbacks.onFloatingEvent({
      id: this.floatingEventId++,
      text,
      tone,
    });
  }

  // --- Event Listeners ---

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Prevent arrow/space page scrolling during game
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    // Unlock audio on first key gesture
    this.sound.unlock();

    // Title screen start handshake: Enter or Space starts immediately
    if (this.sim.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    // One-shot hotkeys (ignore key repeat)
    if (!e.repeat) {
      if (code === 'Escape' || code === 'KeyP') {
        if (this.sim.phase === 'playing' || this.sim.phase === 'paused' || this.sim.phase === 'shop') {
          this.togglePause();
        }
        return;
      }
      if (code === 'KeyB') {
        if (this.sim.phase === 'playing' || this.sim.phase === 'shop') {
          this.toggleShop();
        }
        return;
      }
      if (code === 'KeyM') {
        this.toggleMute();
        return;
      }
      if (code === 'KeyR' && this.sim.phase === 'playing') {
        this.restartShift();
        return;
      }
    }

    this.heldKeys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    // Clear held keys cleanly so controls never stick; do NOT force pause modal on blur
    this.heldKeys.clear();
    this.touchInput = {};
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.touchInput = {};
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private readInput(): InputState {
    const k = this.heldKeys;
    return {
      forward: k.has('KeyW') || k.has('ArrowUp') || Boolean(this.touchInput.forward),
      backward: k.has('KeyS') || k.has('ArrowDown') || Boolean(this.touchInput.backward),
      left: k.has('KeyA') || k.has('ArrowLeft') || Boolean(this.touchInput.left),
      right: k.has('KeyD') || k.has('ArrowRight') || Boolean(this.touchInput.right),
      drift: k.has('Space') || Boolean(this.touchInput.drift),
      boost: k.has('ShiftLeft') || k.has('ShiftRight') || Boolean(this.touchInput.boost),
    };
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = width / height;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // --- Per-Frame Update & Rendering ---

  private updateTitleCamera(dt: number): void {
    const angle = 0.65 + this.elapsed * 0.12;
    const radius = 34;
    this.camTarget.set(-5, 2.2, 0);
    this.camera.position.set(
      this.camTarget.x + Math.cos(angle) * radius,
      26,
      this.camTarget.z + Math.sin(angle) * radius
    );
    this.camera.lookAt(this.camTarget);
    // Keep beacon spinning on idling hero truck
    this.truckRig.beaconPivot.rotation.y += dt * 4.5;
  }

  private syncTruckVisuals(dt: number): void {
    const t = this.sim.truck;
    const rig = this.truckRig;

    rig.root.position.set(t.x, 0.095, t.z);
    rig.root.rotation.y = t.heading;

    // Suspension pitch, roll, and playful squash-stretch
    rig.bodyPivot.rotation.z = t.bodyRoll;
    rig.bodyPivot.rotation.x = t.bodyPitch;
    const invSquash = 1 / Math.sqrt(Math.max(0.75, t.squash));
    rig.bodyPivot.scale.set(invSquash, t.squash, invSquash);

    // Front wheel steering & 4-wheel spin
    for (const fw of rig.frontWheels) {
      fw.rotation.y = t.steerAngle;
    }
    for (const wm of rig.wheelMeshes) {
      wm.rotation.x = t.wheelSpin;
    }

    // Rotating amber roof beacon
    rig.beaconPivot.rotation.y += dt * (t.isDrifting || t.isBoosting ? 9.5 : 5.0);

    // Bright brake/drift taillights
    rig.tailLightMat.emissiveIntensity = t.isDrifting ? 2.6 : 0.9;
  }

  private updateSnowVisuals(): void {
    let anyChanged = false;
    const tiles = this.sim.snowTiles;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      if (tile.depth === 0 && (tile.visualHeight > 0 || this.snowDirtySet.has(i))) {
        anyChanged = true;
        if (tile.visualHeight <= 0.01) {
          _dummy.position.set(tile.x, -2, tile.z);
          _dummy.scale.set(0.001, 0.001, 0.001);
          this.snowDirtySet.delete(i);
        } else {
          _dummy.position.set(tile.x, 0.1, tile.z);
          _dummy.rotation.set(0, ((tile.index * 37) % 4) * (Math.PI / 2), 0);
          _dummy.scale.set(1 + (1 - tile.visualHeight) * 0.2, tile.visualHeight, 1 + (1 - tile.visualHeight) * 0.2);
          this.snowDirtySet.add(i);
        }
        _dummy.updateMatrix();
        this.snowInstanced.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyChanged) {
      this.snowInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private updateBonusPropsVisuals(): void {
    for (const prop of this.sim.bonusProps) {
      const mesh = this.propMeshes.get(prop.id);
      if (!mesh) continue;

      if (prop.active) {
        mesh.visible = true;
        mesh.position.set(prop.x, 0, prop.z);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.set(1, 1, 1);

        if (prop.kind === 'cocoa') {
          const mugPivot = mesh.userData.mugPivot as THREE.Group | undefined;
          if (mugPivot) {
            mugPivot.rotation.y = this.elapsed * 2.2;
            mugPivot.position.y = 0.95 + Math.sin(this.elapsed * 3.5) * 0.16;
          }
        } else {
          // Gentle cheerful wobble on snowmen
          mesh.rotation.z = Math.sin(this.elapsed * 2.4 + prop.x) * 0.04;
        }
      } else if (prop.kind === 'snowman' && prop.knockTimer > 0) {
        // Playful KO topple & tumble arc before disappearing
        mesh.visible = true;
        const progress = 1 - prop.knockTimer / 0.65;
        mesh.position.set(
          prop.x + prop.knockVx * progress * 0.45,
          Math.sin(progress * Math.PI) * 1.9,
          prop.z + prop.knockVz * progress * 0.45
        );
        mesh.rotation.set(progress * 3.8, progress * 2.4, progress * 2.1);
        const s = Math.max(0.05, 1 - progress * 0.85);
        mesh.scale.setScalar(s);
      } else {
        mesh.visible = false;
      }
    }
  }

  private updateParticles(dt: number): void {
    // 1. Snow spray & exhaust/chimney smoke puffs
    let anyParticle = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      if (!this.pActive[i]) continue;
      anyParticle = true;
      this.pAge[i] += dt;
      if (this.pAge[i] >= this.pLife[i]) {
        this.pActive[i] = 0;
        _dummy.position.set(0, -20, 0);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      this.pVy[i] -= this.pGravity[i] * dt;
      this.pX[i] += this.pVx[i] * dt;
      this.pY[i] += this.pVy[i] * dt;
      this.pZ[i] += this.pVz[i] * dt;

      if (this.pY[i] < 0.08) {
        this.pY[i] = 0.08;
        this.pVy[i] *= -0.25;
        this.pVx[i] *= 0.7;
        this.pVz[i] *= 0.7;
      }

      const lifeT = this.pAge[i] / this.pLife[i];
      const s = this.pScale[i] * (1 - lifeT * 0.85);
      _dummy.position.set(this.pX[i], this.pY[i], this.pZ[i]);
      _dummy.rotation.set(lifeT * 4, lifeT * 3, 0);
      _dummy.scale.setScalar(Math.max(0.02, s));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyParticle) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Ambient chimney smoke & truck exhaust puffs
    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.18) {
      this.smokeTimer = 0;
      // Cozy chalet chimney curl
      if (this.chimneyTops.length > 0) {
        const cTop = this.chimneyTops[Math.floor(Math.random() * this.chimneyTops.length)];
        this.spawnParticle(
          cTop.x,
          cTop.y,
          cTop.z,
          0.4 + Math.random() * 0.4,
          1.35 + Math.random() * 0.5,
          -0.25 + Math.random() * 0.5,
          0.7 + Math.random() * 0.5,
          1.8,
          -0.2,
          0xe9eff5
        );
      }
      // Truck exhaust puff
      if (this.sim.phase === 'playing' || this.sim.phase === 'title') {
        _vec3A.copy(this.truckRig.exhaustTipLocal);
        this.truckRig.root.localToWorld(_vec3A);
        this.spawnParticle(
          _vec3A.x,
          _vec3A.y,
          _vec3A.z,
          (Math.random() - 0.5) * 0.8,
          this.sim.truck.isBoosting ? 2.8 : 1.4,
          (Math.random() - 0.5) * 0.8,
          this.sim.truck.isBoosting ? 0.85 : 0.45,
          0.75,
          -0.6,
          this.sim.truck.isBoosting ? 0xffc857 : 0xd8e2ec
        );
      }
    }

    // 3. Gentle falling winter snowflakes around active camera target
    const cx = this.camTarget.x;
    const cz = this.camTarget.z;
    for (let i = 0; i < SNOWFLAKE_COUNT; i++) {
      this.fY[i] -= this.fSpeed[i] * dt;
      this.fX[i] += Math.sin(this.elapsed * 1.1 + this.fPhase[i]) * 0.85 * dt;
      this.fZ[i] += Math.cos(this.elapsed * 0.9 + this.fPhase[i]) * 0.65 * dt;

      if (this.fY[i] < 0.1) {
        this.fY[i] = 20 + Math.random() * 5;
        this.fX[i] = cx + (Math.random() - 0.5) * 58;
        this.fZ[i] = cz + (Math.random() - 0.5) * 58;
      }

      _dummy.position.set(this.fX[i], this.fY[i], this.fZ[i]);
      _dummy.rotation.set(this.elapsed, this.fPhase[i], 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      this.flakeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.flakeMesh.instanceMatrix.needsUpdate = true;
  }

  private updateFollowCamera(dt: number): void {
    const t = this.sim.truck;
    // Gentle look-ahead along velocity so upcoming corners & snowbanks stay framed
    _vec3B.set(t.x + t.vx * 0.24, 0.5, t.z + t.vz * 0.24);
    const alpha = 1 - Math.exp(-6.5 * dt);
    this.camTarget.lerp(_vec3B, alpha);

    // Subtle dynamic zoom kick during turbo boost
    const targetFrustum = t.isBoosting ? 29.2 : t.isDrifting ? 27.8 : 26.5;
    const nextFrustum = this.frustumSize + (targetFrustum - this.frustumSize) * (1 - Math.exp(-4.5 * dt));
    if (Math.abs(nextFrustum - this.frustumSize) > 0.01) {
      this.frustumSize = nextFrustum;
      const width = Math.max(1, this.container.clientWidth || window.innerWidth);
      const height = Math.max(1, this.container.clientHeight || window.innerHeight);
      const aspect = width / height;
      this.camera.left = (-this.frustumSize * aspect) / 2;
      this.camera.right = (this.frustumSize * aspect) / 2;
      this.camera.top = this.frustumSize / 2;
      this.camera.bottom = -this.frustumSize / 2;
      this.camera.updateProjectionMatrix();
    }

    // Decaying trauma^2 camera shake on impacts & snowman bonks
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    const shake = this.trauma * this.trauma * 0.85;
    const shakeX = shake > 0.001 ? Math.sin(this.elapsed * 52) * shake : 0;
    const shakeY = shake > 0.001 ? Math.cos(this.elapsed * 47) * shake : 0;

    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.lookAt(this.camTarget);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min(Math.max((now - this.lastTimeMs) / 1000, 0.001), 0.18);
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += rawDt;

    // Gentle pulse on the garage courtyard pad border
    this.garagePadMat.opacity = 0.62 + Math.sin(this.elapsed * 3.0) * 0.2;

    if (this.sim.phase === 'playing') {
      // Sim-level hitstop freeze (camera shake & particles keep ticking in real dt!)
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      } else {
        const input = this.readInput();
        // Sub-step in <= 0.033s slices so physics never tunnels AND stays real-time even at low FPS
        const subSteps = Math.max(1, Math.ceil(rawDt / 0.033));
        const subDt = rawDt / subSteps;

        for (let s = 0; s < subSteps; s++) {
          if (this.sim.phase !== 'playing') break;
          const ev = stepSimulation(this.sim, input, subDt);

          if (ev.tilesCleared > 0) {
            this.spawnSnowSpray(
              ev.sprayWorldX,
              ev.sprayWorldZ,
              ev.sprayDirX,
              ev.sprayDirZ,
              4 + ev.tilesCleared * 3,
              ev.deepTilesCleared > 0
            );
            this.sound.playSnowCrunch(ev.tilesCleared, ev.deepTilesCleared);
          }

          if (ev.comboLevelUp > 1) {
            this.sound.playComboStep(ev.comboLevelUp);
            this.pushFloating(`x${ev.comboLevelUp} DRIFT COMBO!`, 'combo');
          }

          if (ev.comboBankedAmount >= 8) {
            this.sound.playComboBank();
            this.pushFloating(`+$${ev.comboBankedAmount} Combo Banked`, 'coin');
          }

          if (ev.snowmanBonked) {
            this.sound.playSnowmanBonk();
            this.trauma = Math.min(1, this.trauma + 0.55);
            this.hitstopTimer = 0.045;
            this.spawnSnowSpray(this.sim.truck.x, this.sim.truck.z, 0, 0, 18, false);
            this.pushFloating('Snowman Bonk! +Bonus', 'bonus');
          }

          if (ev.cocoaCollected) {
            this.sound.playCocoaPickup();
            this.pushFloating('Hot Cocoa! Full Turbo', 'bonus');
          }

          if (ev.heavyImpact && !ev.snowmanBonked) {
            this.sound.playHeavyThud();
            this.trauma = Math.min(1, this.trauma + 0.42);
            this.hitstopTimer = 0.035;
          }

          if (ev.shiftCompleted) {
            this.sound.playShiftFanfare(true);
            this.sound.updateDrivingAudio(false, 0, false, false);
            this.persistCurrentProgress();
            this.emitHudSnapshot();
            break;
          } else if (ev.shiftFailed) {
            this.sound.playShiftFanfare(false);
            this.sound.updateDrivingAudio(false, 0, false, false);
            this.persistCurrentProgress();
            this.emitHudSnapshot();
            break;
          }
        }

        // Lay tire drift tracks & snow roosters when drifting
        if (this.sim.truck.isDrifting) {
          this.skidTimer += rawDt;
          if (this.skidTimer >= 0.045) {
            this.skidTimer = 0;
            this.dropDriftSkidMarks();
            // Subtle tail snow rooster
            const t = this.sim.truck;
            this.spawnParticle(
              t.x - Math.sin(t.heading) * 1.6,
              0.25,
              t.z - Math.cos(t.heading) * 1.6,
              -t.vx * 0.25 + (Math.random() - 0.5) * 2.2,
              1.6 + Math.random() * 1.2,
              -t.vz * 0.25 + (Math.random() - 0.5) * 2.2,
              0.55,
              0.42,
              12,
              0xf0f7ff
            );
          }
        }

        const stats = getTruckStats(this.sim.upgrades);
        this.sound.updateDrivingAudio(
          this.sim.phase === 'playing',
          this.sim.truck.speed / stats.maxSpeed,
          this.sim.truck.isDrifting,
          this.sim.truck.isBoosting
        );
      }

      this.syncTruckVisuals(rawDt);
      this.updateSnowVisuals();
      this.updateBonusPropsVisuals();
      this.updateFollowCamera(rawDt);

      // Throttle React HUD updates to ~10Hz (never 60Hz React reconciliation!)
      this.hudThrottleAccum += rawDt;
      if (this.hudThrottleAccum >= 0.095) {
        this.hudThrottleAccum = 0;
        this.emitHudSnapshot();
      }
    } else if (this.sim.phase === 'title') {
      this.updateTitleCamera(dt);
      this.updateBonusPropsVisuals();
    }

    this.updateParticles(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver.disconnect();
    this.persistCurrentProgress();
    this.sound.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
