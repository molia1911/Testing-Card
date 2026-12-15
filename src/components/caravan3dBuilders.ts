import * as THREE from 'three';

export interface ExplodablePart {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface MaterialPalette {
  oak: THREE.MeshStandardMaterial;
  darkTimber: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  agedBrass: THREE.MeshPhysicalMaterial;
  canvasCloth: THREE.MeshPhysicalMaterial;
  leather: THREE.MeshStandardMaterial;
  crimsonCloth: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  ember: THREE.MeshStandardMaterial;
  lanternGlass: THREE.MeshStandardMaterial;
  potionAmber: THREE.MeshPhysicalMaterial;
  potionEmerald: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export interface BuildContext {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  makeMesh: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    castShadow?: boolean,
    receiveShadow?: boolean
  ) => THREE.Mesh;
  registerExplode: (mesh: THREE.Object3D, ox: number, oy: number, oz: number) => void;
  mats: MaterialPalette;
  lanternPivots: THREE.Group[];
  rivetMatrices: THREE.Matrix4[];
  addRivet: (worldPos: THREE.Vector3, scale?: number) => void;
}

export function addContactShadow(
  ctx: BuildContext,
  parent: THREE.Group,
  sx: number,
  sz: number
) {
  const plane = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(sx, sz)),
    ctx.mats.contactShadow
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.016;
  parent.add(plane);
}

/**
 * High-detail spoked wooden & iron-rimmed carriage wheel.
 * Outer radius = 0.442 -> center placed at y = 0.442 sits flush on ground y = 0.
 */
export function buildWheelFactory(ctx: BuildContext) {
  const tireGeo = ctx.trackGeo(new THREE.TorusGeometry(0.41, 0.032, 10, 28));
  const felloeGeo = ctx.trackGeo(new THREE.TorusGeometry(0.362, 0.034, 10, 28));

  // Turned Lathe hub with brass axle collar
  const hubPts = [
    new THREE.Vector2(0.0, -0.11),
    new THREE.Vector2(0.055, -0.11),
    new THREE.Vector2(0.075, -0.07),
    new THREE.Vector2(0.105, -0.03),
    new THREE.Vector2(0.105, 0.03),
    new THREE.Vector2(0.078, 0.075),
    new THREE.Vector2(0.062, 0.115),
    new THREE.Vector2(0.0, 0.115),
  ];
  const hubGeo = ctx.trackGeo(new THREE.LatheGeometry(hubPts, 16));
  const hubBandGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.108, 0.108, 0.04, 16));
  const axleCapGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.048, 0.058, 0.04, 12));
  const spokeGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.018, 0.025, 0.68, 7));

  return (x: number, z: number, explodeZ: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(x, 0.442, z);

    const tire = ctx.makeMesh(tireGeo, ctx.mats.wroughtIron);
    wg.add(tire);

    const felloe = ctx.makeMesh(felloeGeo, ctx.mats.oak);
    wg.add(felloe);

    const hub = ctx.makeMesh(hubGeo, ctx.mats.darkTimber);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);

    const hubBand = ctx.makeMesh(hubBandGeo, ctx.mats.wroughtIron);
    hubBand.rotation.x = Math.PI / 2;
    wg.add(hubBand);

    const capDir = z >= 0 ? 1 : -1;
    const axleCap = ctx.makeMesh(axleCapGeo, ctx.mats.agedBrass);
    axleCap.rotation.x = Math.PI / 2;
    axleCap.position.z = capDir * 0.115;
    wg.add(axleCap);

    for (let i = 0; i < 5; i++) {
      const spoke = ctx.makeMesh(spokeGeo, ctx.mats.oak);
      spoke.rotation.z = (i * Math.PI) / 5;
      wg.add(spoke);
    }

    ctx.registerExplode(wg, 0, -0.06, explodeZ);
    return wg;
  };
}

/**
 * Multi-part brass & wrought-iron hanging oil lantern with swaying pivot.
 */
export function buildHangingLantern(
  ctx: BuildContext,
  x: number,
  y: number,
  z: number,
  scale = 1
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  pivot.scale.setScalar(scale);

  const ring = ctx.makeMesh(
    ctx.trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)),
    ctx.mats.wroughtIron,
    false
  );
  pivot.add(ring);

  const cap = ctx.makeMesh(
    ctx.trackGeo(new THREE.ConeGeometry(0.085, 0.075, 6)),
    ctx.mats.agedBrass,
    false
  );
  cap.position.y = -0.06;
  pivot.add(cap);

  const glass = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.052, 0.042, 0.12, 6)),
    ctx.mats.lanternGlass,
    false,
    false
  );
  glass.position.y = -0.14;
  pivot.add(glass);

  const base = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.062, 0.048, 0.035, 6)),
    ctx.mats.agedBrass,
    false
  );
  base.position.y = -0.21;
  pivot.add(base);

  ctx.lanternPivots.push(pivot);
  return pivot;
}

/**
 * Under-chassis axle + elliptical leaf springs + iron mounting shackles.
 */
function buildUndercarriage(
  ctx: BuildContext,
  parent: THREE.Group,
  wheelBuilder: (x: number, z: number, explodeZ: number) => THREE.Group,
  axlesX: number[],
  trackHalfZ = 0.84
) {
  const axleGeo = ctx.trackGeo(
    new THREE.CylinderGeometry(0.04, 0.04, trackHalfZ * 2 + 0.16, 10)
  );
  const springCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.56, 0),
    new THREE.Vector3(0, 0.45, 0),
    new THREE.Vector3(0.34, 0.56, 0),
  ]);
  const springGeo = ctx.trackGeo(new THREE.TubeGeometry(springCurve, 12, 0.022, 6, false));
  const bolsterGeo = ctx.trackGeo(new THREE.BoxGeometry(0.16, 0.12, trackHalfZ * 1.65));

  axlesX.forEach((ax) => {
    const axle = ctx.makeMesh(axleGeo, ctx.mats.wroughtIron);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(ax, 0.442, 0);
    parent.add(axle);

    const bolster = ctx.makeMesh(bolsterGeo, ctx.mats.darkTimber);
    bolster.position.set(ax, 0.52, 0);
    parent.add(bolster);

    [-0.56, 0.56].forEach((sz) => {
      const spring = ctx.makeMesh(springGeo, ctx.mats.wroughtIron);
      spring.position.set(ax, 0, sz);
      parent.add(spring);
    });

    parent.add(wheelBuilder(ax, trackHalfZ, 0.48));
    parent.add(wheelBuilder(ax, -trackHalfZ, -0.48));
  });
}

/**
 * 1. REAR WAGON: BLACKSMITH FORGE WAGON
 */
export function buildForgeWagon(
  ctx: BuildContext,
  wheelBuilder: (x: number, z: number, explodeZ: number) => THREE.Group,
  forgeLevel: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-3.45, 0, 0);
  addContactShadow(ctx, g, 3.35, 2.35);
  buildUndercarriage(ctx, g, wheelBuilder, [-0.82, 0.82], 0.84);

  // Heavy oak planked bed + longitudinal runner beams + side rails
  const bed = ctx.makeMesh(ctx.trackGeo(new THREE.BoxGeometry(2.55, 0.13, 1.48)), ctx.mats.oak);
  bed.position.set(0, 0.62, 0);
  g.add(bed);

  [-0.68, 0.68].forEach((rz) => {
    const rail = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.55, 0.18, 0.07)),
      ctx.mats.darkTimber
    );
    rail.position.set(0, 0.76, rz);
    g.add(rail);
  });

  // Iron corner L-brackets & bed iron bands
  [-1.24, 1.24].forEach((cx) => {
    [-0.72, 0.72].forEach((cz) => {
      const bracket = ctx.makeMesh(
        ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.28, 0.1)),
        ctx.mats.wroughtIron
      );
      bracket.position.set(cx, 0.71, cz);
      g.add(bracket);
    });
  });

  // Arched Brick & Stone Hearth (ExtrudeGeometry with glowing firepit recess)
  const hearthShape = new THREE.Shape();
  hearthShape.moveTo(-0.5, 0);
  hearthShape.lineTo(0.5, 0);
  hearthShape.lineTo(0.46, 0.82);
  hearthShape.lineTo(0.28, 0.96);
  hearthShape.lineTo(-0.28, 0.96);
  hearthShape.lineTo(-0.46, 0.82);
  hearthShape.closePath();

  const hearthGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(hearthShape, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  hearthGeo.center();
  const hearth = ctx.makeMesh(hearthGeo, ctx.mats.stone);
  hearth.position.set(-0.46, 1.12, 0);
  g.add(hearth);
  ctx.registerExplode(hearth, 0, 0.45, 0);

  // Hearth arch trim & coal bed sticking out the front (+X) side of hearth
  const coalTray = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.56)),
    ctx.mats.wroughtIron
  );
  coalTray.position.set(0.05, 0.88, 0);
  g.add(coalTray);

  for (let i = 0; i < 6; i++) {
    const ember = ctx.makeMesh(
      ctx.trackGeo(new THREE.DodecahedronGeometry(0.075 + (i % 2) * 0.025, 0)),
      ctx.mats.ember,
      false,
      false
    );
    ember.position.set(0.07 + (i % 2) * 0.04, 0.97 + (i % 3) * 0.02, -0.18 + i * 0.072);
    g.add(ember);
  }

  // Turned Flanged Chimney (LatheGeometry) + brass collar + rain cowl
  const chimPts = [
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.17, 0.55),
    new THREE.Vector2(0.145, 1.08),
    new THREE.Vector2(0.185, 1.15),
    new THREE.Vector2(0.135, 1.2),
  ];
  const chimney = ctx.makeMesh(ctx.trackGeo(new THREE.LatheGeometry(chimPts, 14)), ctx.mats.wroughtIron);
  chimney.position.set(-0.56, 1.56, 0);
  g.add(chimney);
  ctx.registerExplode(chimney, 0, 1.05, 0);

  const cowl = ctx.makeMesh(ctx.trackGeo(new THREE.ConeGeometry(0.23, 0.16, 12)), ctx.mats.wroughtIron);
  cowl.position.set(-0.56, 2.9, 0);
  g.add(cowl);
  ctx.registerExplode(cowl, 0, 1.4, 0);

  if (forgeLevel >= 2) {
    const collar = ctx.makeMesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.175, 0.032, 8, 18)),
      ctx.mats.agedBrass
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(-0.56, 2.48, 0);
    g.add(collar);
    ctx.registerExplode(collar, 0, 1.22, 0);
  }

  // Leather Blacksmith Bellows behind/beside hearth
  const bellowsGroup = new THREE.Group();
  bellowsGroup.position.set(-1.02, 1.02, 0.28);
  const bellowsCone = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.06, 0.24, 0.42, 8)),
    ctx.mats.leather
  );
  bellowsCone.rotation.z = -Math.PI / 2;
  bellowsGroup.add(bellowsCone);
  const bellowsPaddle = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.36)),
    ctx.mats.oak
  );
  bellowsPaddle.position.set(-0.04, 0.15, 0);
  bellowsPaddle.rotation.z = 0.22;
  bellowsGroup.add(bellowsPaddle);
  g.add(bellowsGroup);
  ctx.registerExplode(bellowsGroup, -0.35, 0.55, 0.3);

  // Heavy Oak Stump + Iron Hoops + Detailed Horned Anvil
  const stump = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.46, 12)),
    ctx.mats.darkTimber
  );
  stump.position.set(0.62, 0.91, 0.16);
  g.add(stump);
  ctx.registerExplode(stump, 0.25, 0.38, 0);

  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(0.62, 1.15, 0.16);
  const anvilFoot = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.38, 0.12, 0.24)),
    ctx.mats.wroughtIron
  );
  anvilFoot.position.y = 0.06;
  anvilGroup.add(anvilFoot);
  const anvilWaist = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.16)),
    ctx.mats.wroughtIron
  );
  anvilWaist.position.y = 0.16;
  anvilGroup.add(anvilWaist);
  const anvilFace = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.2)),
    ctx.mats.agedBrass
  );
  anvilFace.position.y = 0.26;
  anvilGroup.add(anvilFace);
  const anvilHorn = ctx.makeMesh(
    ctx.trackGeo(new THREE.ConeGeometry(0.08, 0.28, 10)),
    ctx.mats.agedBrass
  );
  anvilHorn.rotation.z = -Math.PI / 2;
  anvilHorn.position.set(0.33, 0.27, 0);
  anvilGroup.add(anvilHorn);
  g.add(anvilGroup);
  ctx.registerExplode(anvilGroup, 0.25, 0.78, 0);

  // Coopered Water Quench Barrel (LatheGeometry + brass hoops)
  const barrelPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.23, 0.24),
    new THREE.Vector2(0.18, 0.48),
    new THREE.Vector2(0.15, 0.48),
    new THREE.Vector2(0.15, 0.42),
    new THREE.Vector2(0.0, 0.42),
  ];
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0.75, 0.68, -0.4);
  const barrelBody = ctx.makeMesh(ctx.trackGeo(new THREE.LatheGeometry(barrelPts, 14)), ctx.mats.oak);
  barrelGroup.add(barrelBody);
  [0.1, 0.38].forEach((hy) => {
    const hoop = ctx.makeMesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.205, 0.012, 6, 16)),
      ctx.mats.wroughtIron
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    barrelGroup.add(hoop);
  });
  g.add(barrelGroup);
  ctx.registerExplode(barrelGroup, 0.25, 0.45, -0.35);

  // Coupled Hitch Bar to Center Wagon
  const hitch = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.05, 8)),
    ctx.mats.wroughtIron
  );
  hitch.rotation.z = Math.PI / 2;
  hitch.position.set(1.72, 0.48, 0);
  g.add(hitch);

  return g;
}

/**
 * Custom procedural lofted canvas canopy with realistic sag between arched ribs.
 */
function buildScallopedCanopyGeo(
  length: number,
  radius: number,
  ribXs: number[]
): THREE.BufferGeometry {
  const segU = 36; // along X
  const segV = 22; // arch angle 0..PI
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const x = (u - 0.5) * length;
    // Compute normalized distance to nearest rib to create fabric sag between wooden ribs
    let minDist = 1;
    for (const rx of ribXs) {
      minDist = Math.min(minDist, Math.abs(x - rx));
    }
    const sagAmt = Math.min(1, minDist / 0.28) * 0.036;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const theta = v * Math.PI; // 0 = +Z side, PI = -Z side
      const archCrownFactor = Math.sin(theta);
      const r = radius - sagAmt * (0.35 + 0.65 * archCrownFactor);
      const z = Math.cos(theta) * r;
      const y = Math.sin(theta) * r;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * (segV + 1) + iv;
      const b = (iu + 1) * (segV + 1) + iv;
      const c = (iu + 1) * (segV + 1) + (iv + 1);
      const d = iu * (segV + 1) + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 2. CENTER WAGON: INFIRMARY & APOTHECARY CANOPY WAGON
 */
export function buildInfirmaryWagon(
  ctx: BuildContext,
  wheelBuilder: (x: number, z: number, explodeZ: number) => THREE.Group,
  infirmaryLevel: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 0, 0);
  addContactShadow(ctx, g, 3.35, 2.35);
  buildUndercarriage(ctx, g, wheelBuilder, [-0.82, 0.82], 0.84);

  // Oak Bed & Side Panel Walls with Corner Straps
  const bed = ctx.makeMesh(ctx.trackGeo(new THREE.BoxGeometry(2.55, 0.13, 1.48)), ctx.mats.oak);
  bed.position.set(0, 0.62, 0);
  g.add(bed);

  const wallGeo = ctx.trackGeo(new THREE.BoxGeometry(2.45, 0.44, 0.08));
  const wallL = ctx.makeMesh(wallGeo, ctx.mats.oak);
  wallL.position.set(0, 0.88, 0.7);
  g.add(wallL);
  ctx.registerExplode(wallL, 0, 0.25, 0.5);

  const wallR = ctx.makeMesh(wallGeo, ctx.mats.oak);
  wallR.position.set(0, 0.88, -0.7);
  g.add(wallR);
  ctx.registerExplode(wallR, 0, 0.25, -0.5);

  // Rear Boarding Steps (at x = -1.34)
  [-0.08, -0.24].forEach((sy, idx) => {
    const step = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.18, 0.045, 0.64)),
      ctx.mats.darkTimber
    );
    step.position.set(-1.35 - idx * 0.12, 0.56 + sy, 0);
    g.add(step);
  });

  // Interior Medical Cot + Blanket + Apothecary Chest + Potion Vials
  const interiorGroup = new THREE.Group();
  const cotFrame = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.45, 0.12, 0.58)),
    ctx.mats.darkTimber
  );
  cotFrame.position.set(-0.2, 0.78, -0.28);
  interiorGroup.add(cotFrame);
  const blanket = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.52)),
    ctx.mats.crimsonCloth
  );
  blanket.position.set(-0.28, 0.86, -0.28);
  interiorGroup.add(blanket);

  const apothecaryChest = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.56, 0.36, 0.42)),
    ctx.mats.darkTimber
  );
  apothecaryChest.position.set(0.6, 0.86, 0.34);
  interiorGroup.add(apothecaryChest);

  // Turned glass potion vials
  const vialPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.036, 0),
    new THREE.Vector2(0.042, 0.07),
    new THREE.Vector2(0.015, 0.11),
    new THREE.Vector2(0.022, 0.14),
    new THREE.Vector2(0, 0.14),
  ];
  const vialGeo = ctx.trackGeo(new THREE.LatheGeometry(vialPts, 10));
  [
    { x: 0.48, z: 0.36, mat: ctx.mats.potionEmerald },
    { x: 0.6, z: 0.32, mat: ctx.mats.potionAmber },
    { x: 0.72, z: 0.38, mat: ctx.mats.potionEmerald },
  ].forEach((v) => {
    const vial = ctx.makeMesh(vialGeo, v.mat, false);
    vial.position.set(v.x, 1.04, v.z);
    interiorGroup.add(vial);
  });
  g.add(interiorGroup);
  ctx.registerExplode(interiorGroup, 0, 0.48, 0);

  // 5 Bent-Wood / Brass Canopy Hoops
  const ribXs = [-1.14, -0.57, 0, 0.57, 1.14];
  const ribGeo = ctx.trackGeo(new THREE.TorusGeometry(0.73, 0.03, 8, 22, Math.PI));
  const ribGroup = new THREE.Group();
  ribXs.forEach((rx) => {
    const rib = ctx.makeMesh(
      ribGeo,
      infirmaryLevel >= 2 ? ctx.mats.agedBrass : ctx.mats.darkTimber
    );
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 1.1, 0);
    ribGroup.add(rib);
  });
  g.add(ribGroup);
  ctx.registerExplode(ribGroup, 0, 0.62, 0);

  // Custom Scalloped Lofted Canvas Canopy + Rolled Side Flaps & Leather Straps
  const canopyGroup = new THREE.Group();
  const canopyMesh = ctx.makeMesh(
    ctx.trackGeo(buildScallopedCanopyGeo(2.38, 0.755, ribXs)),
    ctx.mats.canvasCloth
  );
  canopyMesh.position.set(0, 1.1, 0);
  canopyGroup.add(canopyMesh);

  [-0.75, 0.75].forEach((sz) => {
    const rolledFlap = ctx.makeMesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 2.34, 10)),
      ctx.mats.canvasCloth
    );
    rolledFlap.rotation.z = Math.PI / 2;
    rolledFlap.position.set(0, 1.11, sz);
    canopyGroup.add(rolledFlap);

    [-0.65, 0.65].forEach((sx) => {
      const strap = ctx.makeMesh(
        ctx.trackGeo(new THREE.TorusGeometry(0.07, 0.012, 6, 12)),
        ctx.mats.leather
      );
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 1.11, sz);
      canopyGroup.add(strap);
    });
  });
  g.add(canopyGroup);
  ctx.registerExplode(canopyGroup, 0, 1.05, 0);

  // Brass Medical Guild Emblem on Sides
  [-0.75, 0.75].forEach((sz) => {
    const crossH = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.3, 0.075, 0.035)),
      ctx.mats.crimsonCloth
    );
    crossH.position.set(0, 0.88, sz);
    g.add(crossH);
    const crossV = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.075, 0.3, 0.035)),
      ctx.mats.crimsonCloth
    );
    crossV.position.set(0, 0.88, sz);
    g.add(crossV);
  });

  // Shepherd Hook + Swaying Brass Oil Lantern
  const hook = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6)),
    ctx.mats.wroughtIron
  );
  hook.rotation.z = -Math.PI / 3;
  hook.position.set(1.24, 1.68, 0);
  g.add(hook);
  g.add(buildHangingLantern(ctx, 1.35, 1.72, 0, 1.05));

  // Hitch to Lead Wagon
  const hitch = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.05, 8)),
    ctx.mats.wroughtIron
  );
  hitch.rotation.z = Math.PI / 2;
  hitch.position.set(1.72, 0.48, 0);
  g.add(hitch);

  return g;
}

/**
 * 3. LEAD WAGON: ARMORED GUILD COMMANDER COACH
 */
export function buildCommandWagon(
  ctx: BuildContext,
  wheelBuilder: (x: number, z: number, explodeZ: number) => THREE.Group,
  wagonsLevel: number,
  hullRatio: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(3.45, 0, 0);
  addContactShadow(ctx, g, 3.45, 2.4);
  buildUndercarriage(ctx, g, wheelBuilder, [-0.82, 0.82], 0.86);

  // Heavy Chassis Frame
  const bed = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(2.65, 0.14, 1.52)),
    ctx.mats.darkTimber
  );
  bed.position.set(0, 0.62, 0);
  g.add(bed);

  // Flared Tumblehome Armored Cabin Body (ExtrudeGeometry)
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-0.62, 0);
  cabinProfile.lineTo(0.62, 0);
  cabinProfile.lineTo(0.7, 0.98);
  cabinProfile.lineTo(-0.7, 0.98);
  cabinProfile.closePath();

  const cabinGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(cabinProfile, {
      depth: 1.82,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
    })
  );
  cabinGeo.center();

  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(-0.24, 1.18, 0);

  const cabin = ctx.makeMesh(cabinGeo, ctx.mats.oak);
  cabin.rotation.y = Math.PI / 2;
  cabinGroup.add(cabin);

  // Recessed side window frames with iron bars & warm lantern-lit interior glass
  [-0.71, 0.71].forEach((wz) => {
    const winFrame = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.36, 0.06)),
      ctx.mats.darkTimber
    );
    winFrame.position.set(0.18, 0.12, wz);
    cabinGroup.add(winFrame);

    const winPane = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.36, 0.26, 0.075)),
      ctx.mats.lanternGlass,
      false,
      false
    );
    winPane.position.set(0.18, 0.12, wz);
    cabinGroup.add(winPane);

    [-0.08, 0.08].forEach((bx) => {
      const bar = ctx.makeMesh(
        ctx.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6)),
        ctx.mats.wroughtIron
      );
      bar.position.set(0.18 + bx, 0.12, wz + Math.sign(wz) * 0.042);
      cabinGroup.add(bar);
    });

    // Brass decorative trim strip along mid-body
    const beltStrip = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(1.86, 0.07, 0.05)),
      ctx.mats.agedBrass
    );
    beltStrip.position.set(0, -0.14, wz * 0.97);
    cabinGroup.add(beltStrip);
  });

  // Rear Arched Cabin Door with brass lockplate (at -X)
  const door = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.06, 0.78, 0.62)),
    ctx.mats.darkTimber
  );
  door.position.set(-0.94, -0.05, 0);
  cabinGroup.add(door);
  const lockPlate = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.08)),
    ctx.mats.agedBrass
  );
  lockPlate.position.set(-0.95, -0.04, 0.22);
  cabinGroup.add(lockPlate);

  g.add(cabinGroup);
  ctx.registerExplode(cabinGroup, 0, 0.42, 0);

  // Armor Skirts (wagonsLevel >= 2)
  if (wagonsLevel >= 2) {
    [-0.76, 0.76].forEach((sz) => {
      const skirt = ctx.makeMesh(
        ctx.trackGeo(new THREE.BoxGeometry(1.56, 0.48, 0.055)),
        ctx.mats.wroughtIron
      );
      skirt.position.set(-0.24, 0.96, sz);
      g.add(skirt);
      ctx.registerExplode(skirt, 0, 0.35, Math.sign(sz) * 0.45);
    });
  }

  // Arched Roof + Brass Perimeter Luggage Gallery Railing
  const roofGroup = new THREE.Group();
  roofGroup.position.set(-0.24, 1.79, 0);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.74, 0);
  roofShape.lineTo(0.74, 0);
  roofShape.quadraticCurveTo(0.45, 0.28, 0, 0.3);
  roofShape.quadraticCurveTo(-0.45, 0.28, -0.74, 0);

  const roofGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.92,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    })
  );
  roofGeo.center();
  const roofMesh = ctx.makeMesh(roofGeo, ctx.mats.wroughtIron);
  roofMesh.rotation.y = Math.PI / 2;
  roofGroup.add(roofMesh);

  // Brass Gallery Rail Posts + Top Rails
  const postGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6));
  [-0.78, 0, 0.78].forEach((px) => {
    [-0.56, 0.56].forEach((pz) => {
      const post = ctx.makeMesh(postGeo, ctx.mats.agedBrass);
      post.position.set(px, 0.21, pz);
      roofGroup.add(post);
    });
  });
  [-0.56, 0.56].forEach((pz) => {
    const topRail = ctx.makeMesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.62, 6)),
      ctx.mats.agedBrass
    );
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(0, 0.3, pz);
    roofGroup.add(topRail);
  });

  // Rolled Canvas Bedroll strapped on roof
  const bedroll = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.74, 12)),
    ctx.mats.canvasCloth
  );
  bedroll.rotation.x = Math.PI / 2;
  bedroll.position.set(0.48, 0.25, 0);
  roofGroup.add(bedroll);

  // Guild Strongbox (wagonsLevel >= 3)
  if (wagonsLevel >= 3) {
    const chest = ctx.makeMesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.68, 0.3, 0.58)),
      ctx.mats.agedBrass
    );
    chest.position.set(-0.28, 0.28, 0);
    roofGroup.add(chest);
  }

  g.add(roofGroup);
  ctx.registerExplode(roofGroup, 0, 1.02, 0);

  // Guild Crimson Pennant Banner at Rear Corner
  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(-1.14, 1.55, -0.68);
  const pole = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.15, 8)),
    ctx.mats.wroughtIron
  );
  pole.position.y = 0.55;
  bannerGroup.add(pole);
  const finial = ctx.makeMesh(
    ctx.trackGeo(new THREE.OctahedronGeometry(0.055, 0)),
    ctx.mats.agedBrass
  );
  finial.position.y = 1.15;
  bannerGroup.add(finial);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(-0.52, -0.06);
  flagShape.lineTo(-0.36, -0.18);
  flagShape.lineTo(-0.56, -0.3);
  flagShape.lineTo(0, -0.34);
  flagShape.closePath();
  const flag = ctx.makeMesh(
    ctx.trackGeo(new THREE.ShapeGeometry(flagShape)),
    ctx.mats.crimsonCloth
  );
  flag.position.set(0, 1.06, 0);
  bannerGroup.add(flag);
  g.add(bannerGroup);
  ctx.registerExplode(bannerGroup, -0.35, 0.85, -0.35);

  // Front Coachman Footboard + Tufted Leather Bench + Twin Swaying Lanterns + Draft Shafts
  const footboard = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.48, 0.08, 1.28)),
    ctx.mats.darkTimber
  );
  footboard.position.set(0.95, 0.72, 0);
  footboard.rotation.z = -0.18;
  g.add(footboard);

  const bench = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.42, 0.24, 1.12)),
    ctx.mats.leather
  );
  bench.position.set(0.86, 0.9, 0);
  g.add(bench);

  const backrest = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.28, 1.12)),
    ctx.mats.leather
  );
  backrest.position.set(0.7, 1.06, 0);
  g.add(backrest);

  [-0.54, 0.54].forEach((sz) => {
    const bracket = ctx.makeMesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6)),
      ctx.mats.wroughtIron
    );
    bracket.rotation.z = -Math.PI / 4;
    bracket.position.set(0.76, 1.48, sz * 1.18);
    g.add(bracket);
    g.add(buildHangingLantern(ctx, 0.84, 1.56, sz * 1.22, 0.95));

    const shaft = ctx.makeMesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 1.42, 8)),
      ctx.mats.oak
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(1.85, 0.5, sz * 0.88);
    g.add(shaft);
  });

  // Front Singletree Evener Crossbar
  const singletree = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 1.18, 8)),
    ctx.mats.darkTimber
  );
  singletree.rotation.x = Math.PI / 2;
  singletree.position.set(2.38, 0.5, 0);
  g.add(singletree);

  // Subtle damage tilt when severely battered
  if (hullRatio < 0.45) {
    g.rotation.z = -0.04;
  }

  return g;
}

/**
 * 4. LIVING CAMPFIRE TRIPOD CAULDRON, WAYMARKER & ROADSIDE PROPS
 */
export function buildCampAndEnvironment(ctx: BuildContext, scene: THREE.Scene) {
  // Campfire Pit + Tripod + Cast-Iron Cauldron (x = 0.45, z = 2.45)
  const campGroup = new THREE.Group();
  campGroup.position.set(0.45, 0, 2.45);
  addContactShadow(ctx, campGroup, 1.75, 1.75);

  const stoneGeo = ctx.trackGeo(new THREE.DodecahedronGeometry(0.145, 0));
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const st = ctx.makeMesh(stoneGeo, ctx.mats.stone);
    st.position.set(Math.cos(ang) * 0.46, 0.085, Math.sin(ang) * 0.46);
    st.rotation.set(i * 0.7, i * 1.1, 0);
    st.scale.set(1.1, 0.78, 0.95);
    campGroup.add(st);
  }

  // Crossed Charred Firewood Logs
  const logGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 7));
  [0.2, 1.25, 2.3].forEach((ry, i) => {
    const log = ctx.makeMesh(logGeo, ctx.mats.darkTimber);
    log.position.set(0, 0.075 + i * 0.015, 0);
    log.rotation.set(Math.PI / 2 - 0.14, ry, 0);
    campGroup.add(log);
  });

  // Ember Core Bed
  const emberBed = ctx.makeMesh(
    ctx.trackGeo(new THREE.ConeGeometry(0.24, 0.3, 8)),
    ctx.mats.ember,
    false,
    false
  );
  emberBed.position.y = 0.16;
  campGroup.add(emberBed);

  // Iron Cooking Tripod + Suspended Cauldron
  const tripodLegGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.16, 6));
  const upAxis = new THREE.Vector3(0, 1, 0);
  const apex = new THREE.Vector3(0, 1.06, 0);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.4;
    const base = new THREE.Vector3(Math.cos(ang) * 0.44, 0.02, Math.sin(ang) * 0.44);
    const dir = new THREE.Vector3().subVectors(apex, base).normalize();
    const leg = ctx.makeMesh(tripodLegGeo, ctx.mats.wroughtIron);
    leg.position.copy(base).addScaledVector(dir, 0.56);
    leg.quaternion.setFromUnitVectors(upAxis, dir);
    campGroup.add(leg);
  }

  const cauldronPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.21, 0.12),
    new THREE.Vector2(0.19, 0.24),
    new THREE.Vector2(0.15, 0.28),
    new THREE.Vector2(0.175, 0.31),
  ];
  const cauldron = ctx.makeMesh(
    ctx.trackGeo(new THREE.LatheGeometry(cauldronPts, 14)),
    ctx.mats.wroughtIron
  );
  cauldron.position.y = 0.44;
  campGroup.add(cauldron);

  const chainRod = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6)),
    ctx.mats.wroughtIron
  );
  chainRod.position.y = 0.88;
  campGroup.add(chainRod);

  scene.add(campGroup);

  // Carved Stone Milestone Obelisk + Roadside Boulders
  const obeliskGroup = new THREE.Group();
  obeliskGroup.position.set(-5.1, 0, -2.15);
  addContactShadow(ctx, obeliskGroup, 1.15, 1.15);
  const basePlinth = ctx.makeMesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.74, 0.22, 0.74)),
    ctx.mats.stone
  );
  basePlinth.position.y = 0.11;
  obeliskGroup.add(basePlinth);
  const shaft = ctx.makeMesh(
    ctx.trackGeo(new THREE.CylinderGeometry(0.17, 0.28, 1.48, 5)),
    ctx.mats.stone
  );
  shaft.position.y = 0.92;
  shaft.rotation.z = 0.05;
  obeliskGroup.add(shaft);
  const runeRing = ctx.makeMesh(
    ctx.trackGeo(new THREE.TorusGeometry(0.22, 0.018, 6, 12)),
    ctx.mats.agedBrass
  );
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 1.25;
  obeliskGroup.add(runeRing);
  scene.add(obeliskGroup);

  // Grounded Roadside Boulders on Outer Perimeter
  const boulderGeo = ctx.trackGeo(new THREE.DodecahedronGeometry(0.45, 1));
  [
    { x: -6.2, z: 2.3, s: [1.1, 0.7, 0.9], r: 0.4 },
    { x: 5.8, z: -2.6, s: [1.3, 0.65, 1.0], r: 1.1 },
    { x: 6.4, z: -2.0, s: [0.7, 0.55, 0.75], r: 2.0 },
    { x: -2.4, z: -3.2, s: [0.85, 0.5, 0.8], r: 0.9 },
  ].forEach((b) => {
    const rock = ctx.makeMesh(boulderGeo, ctx.mats.stone);
    rock.position.set(b.x, 0.2, b.z);
    rock.scale.set(b.s[0], b.s[1], b.s[2]);
    rock.rotation.y = b.r;
    scene.add(rock);
  });
}
