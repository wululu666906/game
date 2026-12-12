import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { BuildingFootprint } from './types';

export interface PlowTruckRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  bladeGroup: THREE.Group;
  frontWheels: THREE.Group[];
  wheelMeshes: THREE.Object3D[];
  beaconPivot: THREE.Group;
  tailLightMat: THREE.MeshStandardMaterial;
  exhaustTipLocal: THREE.Vector3;
  setBladeWidth: (widthMeters: number) => void;
}

/**
 * Builds a 12-part composite vintage alpine snow-plow truck pivoted at bottom-center (y = 0).
 */
export function createPlowTruck(
  textures: ProceduralTextureSet,
  castShadow: boolean
): PlowTruckRig {
  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.03
  const shadowGeo = new THREE.PlaneGeometry(4.4, 6.2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.03, 0.2);
  root.add(shadowMesh);

  // Materials with calibrated PBR roughness/metalness contrast
  const redPaintMat = new THREE.MeshStandardMaterial({
    color: 0xc9352b,
    roughness: 0.3,
    metalness: 0.28,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf4ebd9,
    roughness: 0.45,
    metalness: 0.1,
  });
  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.72,
    metalness: 0.4,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.9,
  });
  const woodRailMat = new THREE.MeshStandardMaterial({
    color: 0x8f5d38,
    roughness: 0.8,
    metalness: 0.05,
    bumpMap: textures.timberBump,
    bumpScale: 0.05,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ecae6,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1d2128,
    roughness: 0.88,
    metalness: 0.08,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffdf85,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xd62828,
    emissive: 0xff3b30,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff9f1c,
    emissive: 0xffa600,
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const bladeFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardBladeAlbedo,
    roughness: 0.36,
    metalness: 0.45,
  });
  const saltMat = new THREE.MeshStandardMaterial({
    color: 0xede6d8,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Body pivot for suspension pitch/roll/squash
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.45;
  root.add(bodyPivot);

  // 1. Heavy steel chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.34, 4.1), darkChassisMat);
  chassis.position.set(0, 0.18, -0.15);
  chassis.castShadow = castShadow;
  chassis.receiveShadow = true;
  bodyPivot.add(chassis);

  // 2. Rounded hood (front +Z)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.72, 1.38), redPaintMat);
  hood.position.set(0, 0.68, 1.18);
  hood.castShadow = castShadow;
  bodyPivot.add(hood);

  // Chrome radiator grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.54, 0.12), chromeMat);
  grille.position.set(0, 0.66, 1.88);
  bodyPivot.add(grille);

  // 3. Vintage Cabin Silhouette (ExtrudeGeometry with soft bevel)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.78, 0);
  cabShape.lineTo(0.78, 0);
  cabShape.lineTo(0.78, 0.62);
  cabShape.lineTo(0.56, 1.24);
  cabShape.lineTo(-0.72, 1.24);
  cabShape.lineTo(-0.78, 0.62);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  cabGeo.center();
  // Rotate so profile runs along Z (+Z front)
  cabGeo.rotateY(-Math.PI / 2);
  const cab = new THREE.Mesh(cabGeo, redPaintMat);
  cab.position.set(0, 1.15, 0.08);
  cab.castShadow = castShadow;
  bodyPivot.add(cab);

  // Cream Alpine roof cap
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 1.38), creamTrimMat);
  roofCap.position.set(0, 1.79, 0.02);
  roofCap.castShadow = castShadow;
  bodyPivot.add(roofCap);

  // 4. Glossy Windshield & Side Cab Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.54, 0.14), glassMat);
  windshield.position.set(0, 1.38, 0.74);
  windshield.rotation.x = -0.22;
  bodyPivot.add(windshield);

  const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.46, 0.92), glassMat);
  sideWindow.position.set(0, 1.38, 0.05);
  bodyPivot.add(sideWindow);

  // 5. Rear Timber Flatbed & Salt Hopper
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.24, 1.76), woodRailMat);
  bedFloor.position.set(0, 0.48, -1.42);
  bedFloor.castShadow = castShadow;
  bodyPivot.add(bedFloor);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 1.74), woodRailMat);
    rail.position.set(side * 0.91, 0.86, -1.42);
    rail.castShadow = castShadow;
    bodyPivot.add(rail);
  }
  const backGate = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.54, 0.12), woodRailMat);
  backGate.position.set(0, 0.84, -2.24);
  bodyPivot.add(backGate);

  // Mound of cozy golden road salt/grit inside the bed
  const saltMound = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.55, 6), saltMat);
  saltMound.position.set(0, 0.86, -1.4);
  saltMound.scale.set(1.05, 0.9, 1.15);
  bodyPivot.add(saltMound);

  // 6. Vertical Chrome Exhaust Stack behind cab
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.65, 10), chromeMat);
  exhaustPipe.position.set(-0.96, 1.25, -0.58);
  exhaustPipe.castShadow = castShadow;
  bodyPivot.add(exhaustPipe);

  // 7. Twin Headlights & Brake Taillights
  for (const side of [-1, 1]) {
    const hlRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), chromeMat);
    hlRing.rotation.x = Math.PI / 2;
    hlRing.position.set(side * 0.62, 0.66, 1.88);
    bodyPivot.add(hlRing);

    const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), headlightMat);
    hlLens.rotation.x = Math.PI / 2;
    hlLens.position.set(side * 0.62, 0.66, 1.95);
    bodyPivot.add(hlLens);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), tailLightMat);
    tl.position.set(side * 0.72, 0.42, -2.28);
    bodyPivot.add(tl);
  }

  // 8. Rotating Amber Warning Beacon on Roof
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 10), darkChassisMat);
  beaconBase.position.set(0, 1.92, 0.08);
  bodyPivot.add(beaconBase);

  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 2.08, 0.08);
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 12), beaconMat);
  beaconPivot.add(beaconDome);
  const beaconBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.75 })
  );
  beaconPivot.add(beaconBeam);
  bodyPivot.add(beaconPivot);

  // 9. Curved Hydraulic Snow Plow Blade (ExtrudeGeometry curved scoop!)
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.1, 2.15);
  bodyPivot.add(bladeGroup);

  // Hydraulic push arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.72), darkChassisMat);
    arm.position.set(side * 0.56, 0.18, -0.18);
    bladeGroup.add(arm);
  }

  // Curved scoop profile extruded along X
  const scoopShape = new THREE.Shape();
  scoopShape.moveTo(0, 0);
  scoopShape.quadraticCurveTo(0.28, 0.42, 0.05, 0.96);
  scoopShape.lineTo(-0.1, 0.96);
  scoopShape.quadraticCurveTo(0.12, 0.42, -0.14, 0);
  scoopShape.closePath();

  const baseBladeLen = 2.8;
  const scoopGeo = new THREE.ExtrudeGeometry(scoopShape, {
    depth: baseBladeLen,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  scoopGeo.center();
  scoopGeo.rotateY(Math.PI / 2);

  const bladeMesh = new THREE.Mesh(scoopGeo, bladeFrontMat);
  bladeMesh.position.set(0, 0.42, 0.22);
  bladeMesh.castShadow = castShadow;
  bladeMesh.receiveShadow = true;
  bladeGroup.add(bladeMesh);

  // Side wing cheeks on blade
  const leftCheek = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.42), darkChassisMat);
  leftCheek.position.set(-baseBladeLen / 2, 0.42, 0.24);
  const rightCheek = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.42), darkChassisMat);
  rightCheek.position.set(baseBladeLen / 2, 0.42, 0.24);
  bladeGroup.add(leftCheek, rightCheek);

  // 10. Four Chunky Snow-Chained Tires + Hubcaps
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.38, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.42, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const chainGeo = new THREE.BoxGeometry(0.4, 0.14, 0.98);

  const frontWheels: THREE.Group[] = [];
  const wheelMeshes: THREE.Object3D[] = [];

  const wheelCoords: Array<{ x: number; z: number; front: boolean }> = [
    { x: -1.04, z: 1.18, front: true },
    { x: 1.04, z: 1.18, front: true },
    { x: -1.04, z: -1.32, front: false },
    { x: 1.04, z: -1.32, front: false },
  ];

  for (const wc of wheelCoords) {
    const steerGroup = new THREE.Group();
    steerGroup.position.set(wc.x, 0.48, wc.z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = castShadow;
    const hub = new THREE.Mesh(hubGeo, creamTrimMat);
    const tread = new THREE.Mesh(chainGeo, chromeMat);
    spinGroup.add(tire, hub, tread);

    steerGroup.add(spinGroup);
    root.add(steerGroup);
    wheelMeshes.push(spinGroup);
    if (wc.front) frontWheels.push(steerGroup);
  }

  return {
    root,
    bodyPivot,
    bladeGroup,
    frontWheels,
    wheelMeshes,
    beaconPivot,
    tailLightMat,
    exhaustTipLocal: new THREE.Vector3(-0.96, 2.55, -0.58),
    setBladeWidth: (widthMeters: number) => {
      const scaleX = widthMeters / baseBladeLen;
      bladeMesh.scale.x = scaleX;
      leftCheek.position.x = -widthMeters / 2;
      rightCheek.position.x = widthMeters / 2;
    },
  };
}

/**
 * Builds the iconic 10-part Alpine Clock Tower landmark at the center of town square.
 */
export function createClockTower(
  b: BuildingFootprint,
  textures: ProceduralTextureSet,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7b8694,
    roughness: 0.88,
    metalness: 0.05,
    bumpMap: textures.roadBump,
    bumpScale: 0.08,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: b.wallColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d28,
    roughness: 0.82,
  });
  const copperRoofMat = new THREE.MeshStandardMaterial({
    color: b.roofColor,
    roughness: 0.42,
    metalness: 0.45,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.65,
  });
  const clockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.clockFace,
    emissive: 0xffe4a0,
    emissiveMap: textures.clockFace,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // 1. Cobble octagonal plinth + stone base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.7, b.d + 0.6), stoneMat);
  plinth.position.y = 0.35;
  plinth.receiveShadow = true;
  group.add(plinth);

  const lowerBase = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.5, 4.2, b.d - 0.5), stoneMat);
  lowerBase.position.y = 2.8;
  lowerBase.castShadow = castShadow;
  lowerBase.receiveShadow = true;
  group.add(lowerBase);

  // 2. Timber-framed upper tower shaft
  const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(b.w - 1.1, 5.2, b.d - 1.1), plasterMat);
  upperShaft.position.y = 7.4;
  upperShaft.castShadow = castShadow;
  group.add(upperShaft);

  // Corner timber pilasters
  const halfU = (b.w - 1.1) / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.4, 0.32), timberMat);
      post.position.set(sx * halfU, 7.4, sz * halfU);
      group.add(post);
    }
  }

  // Timber balcony ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.2, 0.36, b.d - 0.2), timberMat);
  ledge.position.y = 4.95;
  group.add(ledge);

  // 3. Four illuminated clock dials on all 4 faces
  const dialGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.14, 20);
  dialGeo.rotateX(Math.PI / 2);
  const faceDist = (b.w - 1.1) / 2 + 0.08;
  const dirs = [
    { x: 0, z: faceDist, ry: 0 },
    { x: 0, z: -faceDist, ry: Math.PI },
    { x: faceDist, z: 0, ry: Math.PI / 2 },
    { x: -faceDist, z: 0, ry: -Math.PI / 2 },
  ];
  for (const d of dirs) {
    const dial = new THREE.Mesh(dialGeo, clockMat);
    dial.position.set(d.x, 8.2, d.z);
    dial.rotation.y = d.ry;
    group.add(dial);
  }

  // Warm arched ground windows
  for (const d of dirs) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.14), warmGlowMat);
    win.position.set(d.x * 1.12, 2.7, d.z * 1.12);
    win.rotation.y = d.ry;
    group.add(win);
  }

  // 4. Copper pyramidal spire + snow cap + golden finial
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.8, 4), copperRoofMat);
  spire.position.y = 12.4;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = castShadow;
  group.add(spire);

  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(3.15, 2.6, 4), snowCapMat);
  spireSnow.position.y = 13.55;
  spireSnow.rotation.y = Math.PI / 4;
  group.add(spireSnow);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf6c453, roughness: 0.22, metalness: 0.85 })
  );
  finial.position.y = 15.05;
  group.add(finial);

  return group;
}

/**
 * Builds an 8-part Cozy Alpine Chalet / Bakery / Mountain Lodge with snow-draped pitched roof,
 * stone base, timber framing, warm glowing windows, and chimney.
 */
export function createAlpineChalet(
  b: BuildingFootprint,
  textures: ProceduralTextureSet,
  castShadow: boolean
): { group: THREE.Group; chimneyTopWorld: THREE.Vector3 } {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);
  group.rotation.y = b.rotation;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x727c88,
    roughness: 0.9,
    bumpMap: textures.roadBump,
    bumpScale: 0.06,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: b.wallColor,
    roughness: 0.8,
    bumpMap: textures.timberBump,
    bumpScale: 0.05,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x4f3524,
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: b.roofColor,
    roughness: 0.72,
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fd,
    roughness: 0.62,
  });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb347,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });

  // 1. Stone foundation
  const baseH = 0.85;
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(b.w, baseH, b.d), stoneMat);
  foundation.position.y = baseH / 2;
  foundation.castShadow = castShadow;
  foundation.receiveShadow = true;
  group.add(foundation);

  // 2. Main chalet timber body
  const bodyH = b.h - baseH - 1.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.25, bodyH, b.d - 0.25), wallMat);
  body.position.y = baseH + bodyH / 2;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  // Corner timber beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH + 0.1, 0.24), timberMat);
      beam.position.set(sx * ((b.w - 0.25) / 2), baseH + bodyH / 2, sz * ((b.d - 0.25) / 2));
      group.add(beam);
    }
  }

  // 3. Pitched overhanging Alpine Gable Roof (ExtrudeGeometry prism)
  const gableW = b.w + 1.1;
  const gableD = b.d + 1.0;
  const ridgeH = 2.4;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-gableW / 2, 0);
  roofShape.lineTo(0, ridgeH);
  roofShape.lineTo(gableW / 2, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: gableD,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -gableD / 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = baseH + bodyH - 0.08;
  roof.castShadow = castShadow;
  roof.receiveShadow = true;
  group.add(roof);

  // Thick cozy snow blanket resting neatly on both roof slopes (leaving dark timber gable fascia visible)
  const slopeLen = Math.hypot(gableW / 2, ridgeH);
  const slopeAngle = Math.atan2(ridgeH, gableW / 2);
  for (const side of [-1, 1]) {
    const snowSlab = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen - 0.12, 0.24, gableD - 0.16),
      snowRoofMat
    );
    snowSlab.position.set(
      side * (gableW * 0.25),
      baseH + bodyH + ridgeH * 0.5 + 0.08,
      0
    );
    snowSlab.rotation.z = -side * slopeAngle;
    snowSlab.receiveShadow = true;
    group.add(snowSlab);
  }
  // Crisp snow ridge cap sealing the apex
  const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, gableD - 0.12, 6), snowRoofMat);
  ridgeCap.rotation.x = Math.PI / 2;
  ridgeCap.position.set(0, baseH + bodyH + ridgeH + 0.08, 0);
  group.add(ridgeCap);

  // 4. Warm glowing multi-pane windows on front & back
  for (const sz of [-1, 1]) {
    const faceZ = sz * ((b.d - 0.25) / 2 + 0.06);
    for (const sx of [-1, 1]) {
      const wx = sx * (b.w * 0.24);
      const wy = baseH + bodyH * 0.52;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.12), timberMat);
      frame.position.set(wx, wy, faceZ);
      group.add(frame);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.16), windowGlowMat);
      pane.position.set(wx, wy, faceZ);
      group.add(pane);
    }
  }

  // 5. Front wooden door + cozy snow-dusted porch awning
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.16), timberMat);
  door.position.set(0, baseH + 0.9, (b.d - 0.25) / 2 + 0.04);
  group.add(door);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.22, 1.1),
    b.kind === 'bakery' ? new THREE.MeshStandardMaterial({ color: 0xb83b32, roughness: 0.6 }) : timberMat
  );
  awning.position.set(0, baseH + 1.98, (b.d - 0.25) / 2 + 0.55);
  awning.rotation.x = 0.22;
  group.add(awning);

  // 6. Stone Chimney rising above roofline
  const chimX = b.w * 0.26;
  const chimZ = -b.d * 0.16;
  const chimH = ridgeH + 1.15;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, chimH, 0.95), stoneMat);
  chimney.position.set(chimX, baseH + bodyH + chimH / 2 - 0.2, chimZ);
  chimney.castShadow = castShadow;
  group.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.18, 1.14), snowRoofMat);
  chimneyRim.position.set(chimX, baseH + bodyH + chimH - 0.15, chimZ);
  group.add(chimneyRim);

  // Compute chimney top in world space for rising smoke puffs
  const chimneyLocal = new THREE.Vector3(chimX, baseH + bodyH + chimH + 0.15, chimZ);
  group.updateMatrixWorld(true);
  const chimneyTopWorld = chimneyLocal.applyMatrix4(group.matrixWorld);

  return { group, chimneyTopWorld };
}

/**
 * Builds the 9-part Plow Garage Workshop where the player upgrades their snow plow.
 */
export function createPlowGarage(
  b: BuildingFootprint,
  textures: ProceduralTextureSet,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  const redBarnMat = new THREE.MeshStandardMaterial({
    color: 0xb2382c,
    roughness: 0.68,
    bumpMap: textures.timberBump,
    bumpScale: 0.06,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead8,
    roughness: 0.55,
  });
  const roofMetalMat = new THREE.MeshStandardMaterial({
    color: 0x354354,
    roughness: 0.45,
    metalness: 0.4,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf5f9fe,
    roughness: 0.65,
  });
  const bayDoorMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffb74d,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardBladeAlbedo,
    roughness: 0.4,
  });

  // 1. Main workshop barn walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, 3.6, b.d), redBarnMat);
  body.position.y = 1.8;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  // Cream corner trims
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.65, 0.28), creamTrimMat);
      trim.position.set(sx * (b.w / 2), 1.82, sz * (b.d / 2));
      group.add(trim);
    }
  }

  // 2. Glowing wide garage bay facing South (+Z) AND warm workshop window facing East (+X) toward isometric view
  const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.75, 0.24), hazardMat);
  bayFrame.position.set(0, 1.38, b.d / 2 + 0.06);
  group.add(bayFrame);

  const bayInterior = new THREE.Mesh(new THREE.BoxGeometry(4.15, 2.38, 0.28), bayDoorMat);
  bayInterior.position.set(0, 1.2, b.d / 2 + 0.08);
  group.add(bayInterior);

  // Warm illuminated workshop side window on +X facade (directly visible to isometric camera)
  const sideWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 3.4), creamTrimMat);
  sideWinFrame.position.set(b.w / 2 + 0.04, 1.85, 0);
  const sideWinGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.28, 3.0), bayDoorMat);
  sideWinGlow.position.set(b.w / 2 + 0.05, 1.85, 0);
  group.add(sideWinFrame, sideWinGlow);

  // Overhanging corrugated workshop awning
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 1.55), roofMetalMat);
  canopy.position.set(0, 2.95, b.d / 2 + 0.76);
  canopy.rotation.x = 0.16;
  canopy.castShadow = castShadow;
  group.add(canopy);

  // 3. Pitched barn roof + crisp snow blanket
  const roofW = b.w + 0.8;
  const roofD = b.d + 0.8;
  const ridgeH = 2.1;
  const rShape = new THREE.Shape();
  rShape.moveTo(-roofW / 2, 0);
  rShape.lineTo(0, ridgeH);
  rShape.lineTo(roofW / 2, 0);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: roofD, bevelEnabled: false });
  rGeo.translate(0, 0, -roofD / 2);
  const roof = new THREE.Mesh(rGeo, roofMetalMat);
  roof.position.y = 3.55;
  roof.castShadow = castShadow;
  group.add(roof);

  const slopeLen = Math.hypot(roofW / 2, ridgeH);
  const slopeAngle = Math.atan2(ridgeH, roofW / 2);
  for (const side of [-1, 1]) {
    const snowSlab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen - 0.12, 0.22, roofD - 0.16), snowMat);
    snowSlab.position.set(side * (roofW * 0.25), 3.55 + ridgeH * 0.5 + 0.08, 0);
    snowSlab.rotation.z = -side * slopeAngle;
    group.add(snowSlab);
  }

  // 4. Rooftop golden workshop sign board elevated clearly above the front gable
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 0.22), creamTrimMat);
  signBoard.position.set(0, 4.75, b.d / 2 + 0.18);
  group.add(signBoard);

  const signAccent = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 0.52, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xe69500,
      emissiveIntensity: 0.9,
      roughness: 0.28,
    })
  );
  signAccent.position.set(0, 4.75, b.d / 2 + 0.2);
  group.add(signAccent);

  return group;
}

/**
 * Builds a 4-part vintage alpine wrought-iron streetlamp.
 */
export function createStreetLamp(x: number, z: number, rot: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rot;

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26313d,
    roughness: 0.5,
    metalness: 0.72,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffba42,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.65, 8), ironMat);
  base.position.y = 0.325;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 8), ironMat);
  pole.position.y = 2.2;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.85), ironMat);
  arm.position.set(0, 4.05, 0.36);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.42, 6), bulbMat);
  lantern.position.set(0, 3.8, 0.72);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), ironMat);
  cap.position.set(0, 4.1, 0.72);

  // Subtle cozy warm lantern glow pool on the snow/cobble beneath the lamp
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.06, 0.72);

  group.add(base, pole, arm, lantern, cap, pool);
  return group;
}

/**
 * Builds a playful 6-part snowman prop (bonkable!).
 */
export function createSnowman(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.65 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd94336, roughness: 0.75 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x242c38, roughness: 0.7 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), snowMat);
  bottom.position.y = 0.55;
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), snowMat);
  mid.position.y = 1.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), snowMat);
  head.position.y = 1.95;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.66;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.94, 0.38);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 10), hatMat);
  brim.position.y = 2.24;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 10), hatMat);
  crown.position.y = 2.44;

  group.add(bottom, mid, head, scarf, nose, brim, crown);
  return group;
}

/**
 * Builds a glowing Hot Cocoa Thermos pickup (refills Turbo Boost!).
 */
export function createCocoaPickup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.85, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffb74d,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const mugPivot = new THREE.Group();
  mugPivot.position.y = 0.95;

  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xe63946,
    roughness: 0.3,
    metalness: 0.15,
    emissive: 0x7c1d24,
    emissiveIntensity: 0.35,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.5,
    emissive: 0xffe4b5,
    emissiveIntensity: 0.4,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.72, 14), cupMat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 12, Math.PI), cupMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.4, 0, 0);
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), creamMat);
  foam.scale.set(1, 0.45, 1);
  foam.position.y = 0.36;

  mugPivot.add(body, handle, foam);
  group.add(mugPivot);
  group.userData.mugPivot = mugPivot;
  return group;
}

/**
 * Builds instanced multi-tier snowy Alpine Pine Trees around the village blocks & mountain perimeter.
 * Uses 4 InstancedMeshes (trunk + 3 conifer snow-dusted tiers) with per-instance scale & tint variation.
 */
export function createPineForest(
  positions: Array<{ x: number; z: number; scale: number; tint: number }>,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  const count = positions.length;

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 1.6, 7);
  trunkGeo.translate(0, 0.8, 0);
  const tier1Geo = new THREE.ConeGeometry(1.75, 2.5, 7);
  tier1Geo.translate(0, 2.4, 0);
  const tier2Geo = new THREE.ConeGeometry(1.35, 2.3, 7);
  tier2Geo.translate(0, 3.85, 0);
  const tier3Geo = new THREE.ConeGeometry(0.95, 2.1, 7);
  tier3Geo.translate(0, 5.15, 0);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const snowTopMat = new THREE.MeshStandardMaterial({ color: 0xecf4fc, roughness: 0.65 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const tier1 = new THREE.InstancedMesh(tier1Geo, foliageMat, count);
  const tier2 = new THREE.InstancedMesh(tier2Geo, foliageMat, count);
  const tier3 = new THREE.InstancedMesh(tier3Geo, snowTopMat, count);

  trunks.castShadow = castShadow;
  tier1.castShadow = castShadow;
  tier2.castShadow = castShadow;
  tier3.castShadow = castShadow;
  tier1.receiveShadow = true;
  tier2.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const p = positions[i];
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, (i * 1.618) % (Math.PI * 2), 0);
    dummy.scale.set(p.scale, p.scale * (0.94 + (i % 5) * 0.03), p.scale);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    tier1.setMatrixAt(i, dummy.matrix);
    tier2.setMatrixAt(i, dummy.matrix);
    tier3.setMatrixAt(i, dummy.matrix);

    // Rich deep alpine spruce evergreen tones so trees pop vividly against the winter snow
    color.setHSL(0.41 + p.tint * 0.035, 0.52, 0.16 + p.tint * 0.04);
    tier1.setColorAt(i, color);
    color.setHSL(0.42 + p.tint * 0.035, 0.48, 0.21 + p.tint * 0.04);
    tier2.setColorAt(i, color);
  }

  trunks.instanceMatrix.needsUpdate = true;
  tier1.instanceMatrix.needsUpdate = true;
  tier2.instanceMatrix.needsUpdate = true;
  tier3.instanceMatrix.needsUpdate = true;
  if (tier1.instanceColor) tier1.instanceColor.needsUpdate = true;
  if (tier2.instanceColor) tier2.instanceColor.needsUpdate = true;

  trunks.computeBoundingSphere();
  tier1.computeBoundingSphere();
  tier2.computeBoundingSphere();
  tier3.computeBoundingSphere();

  group.add(trunks, tier1, tier2, tier3);
  return group;
}

/**
 * Builds surrounding snow-capped mountain crags & rolling foothills beyond the village
 * so the outdoor world naturally meets the alpine horizon fog (never a floating box!).
 */
export function createMountainRing(): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6b7d94,
    roughness: 0.88,
    flatShading: true,
  });
  const snowPeakMat = new THREE.MeshStandardMaterial({
    color: 0xeef5fc,
    roughness: 0.68,
    flatShading: true,
  });

  const peakCount = 26;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2 + (i % 2) * 0.07;
    const dist = 68 + (i % 3) * 14;
    const height = 16 + (i % 5) * 6.5;
    const radius = 14 + (i % 4) * 4.5;

    const peakGroup = new THREE.Group();
    peakGroup.position.set(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist);
    peakGroup.rotation.y = i * 1.1;

    const base = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), rockMat);
    base.position.y = height / 2;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.56, height * 0.56, 6), snowPeakMat);
    cap.position.y = height * 0.74;

    peakGroup.add(base, cap);
    group.add(peakGroup);
  }

  return group;
}

/**
 * Builds a warm split-rail wooden alpine perimeter fence around the outer village border.
 */
export function createFencePerimeter(halfLimit: number): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4b32, roughness: 0.88 });

  const postPositions: Array<{ x: number; z: number }> = [];
  const step = 6;
  for (let c = -halfLimit; c <= halfLimit; c += step) {
    postPositions.push({ x: c, z: -halfLimit });
    postPositions.push({ x: c, z: halfLimit });
    if (Math.abs(c) < halfLimit) {
      postPositions.push({ x: -halfLimit, z: c });
      postPositions.push({ x: halfLimit, z: c });
    }
  }

  const postGeo = new THREE.BoxGeometry(0.24, 1.15, 0.24);
  postGeo.translate(0, 0.575, 0);
  const posts = new THREE.InstancedMesh(postGeo, woodMat, postPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < postPositions.length; i++) {
    dummy.position.set(postPositions[i].x, 0, postPositions[i].z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  posts.computeBoundingSphere();
  group.add(posts);

  // Horizontal timber rails along all 4 sides
  const railLen = halfLimit * 2;
  const railXGeo = new THREE.BoxGeometry(railLen, 0.14, 0.1);
  const railZGeo = new THREE.BoxGeometry(0.1, 0.14, railLen);
  for (const ry of [0.42, 0.86]) {
    const rN = new THREE.Mesh(railXGeo, woodMat);
    rN.position.set(0, ry, -halfLimit);
    const rS = new THREE.Mesh(railXGeo, woodMat);
    rS.position.set(0, ry, halfLimit);
    const rW = new THREE.Mesh(railZGeo, woodMat);
    rW.position.set(-halfLimit, ry, 0);
    const rE = new THREE.Mesh(railZGeo, woodMat);
    rE.position.set(halfLimit, ry, 0);
    group.add(rN, rS, rW, rE);
  }

  return group;
}
