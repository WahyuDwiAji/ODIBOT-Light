import * as THREE from 'three';
import { PillarPbrMaps, createBridgeConsoleTexture } from './proceduralTextures';

export interface StarshipBuildParams {
  cx: number;
  cz: number;
  spanX: number;
  spanZ: number;
  deckY: number;
  accentHex: string;
  isSoftwareGl: boolean;
  deckPbrMaps: PillarPbrMaps;
  brushedMetalMaps: { normalMap: THREE.Texture; roughnessMap: THREE.Texture };
  darkAnodizedMat: THREE.Material;
  rimSlateMat: THREE.Material;
  chestGoldMat: THREE.Material;
  silverClaspMat: THREE.Material;
}

export interface StarshipArenaResult {
  group: THREE.Group;
  boardRadius: number;
  timeUniform: { value: number };
  accentMat: THREE.MeshStandardMaterial;
  updateCameraCutaway: (camPos: THREE.Vector3, dt: number, instant?: boolean) => void;
  disposables: { dispose: () => void }[];
}

interface CutawaySection {
  group: THREE.Group;
  nx: number;
  nz: number;
  openness: number;
  threshold: number;
  isCorner: boolean;
}

function createChamferedFloorShape(halfX: number, halfZ: number, chamfer: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfX + chamfer, -halfZ);
  s.lineTo(halfX - chamfer, -halfZ);
  s.lineTo(halfX, -halfZ + chamfer);
  s.lineTo(halfX, halfZ - chamfer);
  s.lineTo(halfX - chamfer, halfZ);
  s.lineTo(-halfX + chamfer, halfZ);
  s.lineTo(-halfX, halfZ - chamfer);
  s.lineTo(-halfX, -halfZ + chamfer);
  s.closePath();
  return s;
}

export function buildStarshipArena(params: StarshipBuildParams): StarshipArenaResult {
  const {
    cx,
    cz,
    spanX,
    spanZ,
    deckY,
    accentHex,
    deckPbrMaps,
    brushedMetalMaps,
    darkAnodizedMat,
    rimSlateMat,
    chestGoldMat,
    silverClaspMat,
  } = params;

  const group = new THREE.Group();
  group.position.set(cx, 0, cz);
  const disposables: { dispose: () => void }[] = [];
  const timeUniform = { value: 0 };

  const halfBoardX = spanX * 0.5;
  const halfBoardZ = spanZ * 0.5;
  const roomHalfX = Math.max(halfBoardX + 2.45, 4.95);
  const roomHalfZ = Math.max(halfBoardZ + 2.45, 4.95);
  const cornerChamfer = 1.45;
  const boardRadius = Math.hypot(roomHalfX, roomHalfZ) + 0.85;

  // Texture clones tailored to interior deck scale
  const deckColorTex = deckPbrMaps.map.clone();
  deckColorTex.needsUpdate = true;
  const deckNormalTex = deckPbrMaps.normalMap.clone();
  deckNormalTex.needsUpdate = true;
  const deckRoughTex = deckPbrMaps.roughnessMap.clone();
  deckRoughTex.needsUpdate = true;

  const tileRepeatX = Math.max(3, Math.round((roomHalfX * 2) / 1.95));
  const tileRepeatZ = Math.max(3, Math.round((roomHalfZ * 2) / 1.95));
  deckColorTex.repeat.set(tileRepeatX, tileRepeatZ);
  deckNormalTex.repeat.set(tileRepeatX, tileRepeatZ);
  deckRoughTex.repeat.set(tileRepeatX, tileRepeatZ);

  const consoleTex = createBridgeConsoleTexture(accentHex, 4);

  // Calibrated anti-glare interior spacecraft materials (matte-satin aerospace alloys & warm-cool indirect strips)
  const deckPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0x9fb3c8,
    map: deckColorTex,
    normalMap: deckNormalTex,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: deckRoughTex,
    roughness: 0.58,
    metalness: 0.35,
    anisotropy: 0.4,
    clearcoat: 0.08,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.44,
  });

  const bulkheadMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4d66,
    roughness: 0.54,
    metalness: 0.3,
    clearcoat: 0.08,
    clearcoatRoughness: 0.36,
    normalMap: brushedMetalMaps.normalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughnessMap: brushedMetalMaps.roughnessMap,
    envMapIntensity: 0.44,
  });

  const cabinTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x6c7f99,
    roughness: 0.46,
    metalness: 0.44,
    normalMap: brushedMetalMaps.normalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 0.5,
  });

  const paddedWallMat = new THREE.MeshStandardMaterial({
    color: 0x253449,
    roughness: 0.72,
    metalness: 0.16,
    envMapIntensity: 0.38,
  });

  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.32,
    metalness: 0.06,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.55,
    roughness: 0.32,
  });

  const cabinCoveMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.46,
    roughness: 0.3,
  });

  const warmCoveMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    roughness: 0.35,
  });

  const airlockReadyMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.52,
    roughness: 0.28,
  });

  const consoleScreenMat = new THREE.MeshStandardMaterial({
    map: consoleTex,
    emissiveMap: consoleTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.68,
    roughness: 0.28,
    metalness: 0.1,
  });

  disposables.push(
    deckColorTex,
    deckNormalTex,
    deckRoughTex,
    consoleTex,
    deckPlateMat,
    bulkheadMat,
    cabinTrimMat,
    paddedWallMat,
    windowGlassMat,
    accentMat,
    cabinCoveMat,
    warmCoveMat,
    airlockReadyMat,
    consoleScreenMat
  );

  // 1. Sub-Deck Armored Spacecraft Hull Base Slab + Interior Titanium Floor Deck
  const floorShape = createChamferedFloorShape(roomHalfX, roomHalfZ, cornerChamfer);
  const subHullGeo = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  subHullGeo.rotateX(-Math.PI / 2);

  const floorDeckGeo = new THREE.ShapeGeometry(floorShape);
  floorDeckGeo.rotateX(-Math.PI / 2);

  disposables.push(subHullGeo, floorDeckGeo);

  const subHull = new THREE.Mesh(subHullGeo, darkAnodizedMat);
  subHull.position.y = deckY - 0.62;
  subHull.receiveShadow = true;
  group.add(subHull);

  const floorDeck = new THREE.Mesh(floorDeckGeo, deckPlateMat);
  floorDeck.position.y = deckY;
  floorDeck.receiveShadow = true;
  group.add(floorDeck);

  // Walkway Perimeter Tactical Guide Line + Recessed Service Floor Hatches
  const laneOuter = createChamferedFloorShape(
    roomHalfX - 0.42,
    roomHalfZ - 0.42,
    Math.max(0.4, cornerChamfer - 0.22)
  );
  const laneHole = createChamferedFloorShape(
    roomHalfX - 0.5,
    roomHalfZ - 0.5,
    Math.max(0.35, cornerChamfer - 0.28)
  );
  laneOuter.holes.push(laneHole);
  const laneGeo = new THREE.ShapeGeometry(laneOuter);
  laneGeo.rotateX(-Math.PI / 2);
  disposables.push(laneGeo);

  const walkwayLine = new THREE.Mesh(laneGeo, cabinCoveMat);
  walkwayLine.position.y = deckY + 0.008;
  group.add(walkwayLine);

  // 4 Flush Floor Utility Grates in the interior corner walkways
  const grateFrameGeo = new THREE.BoxGeometry(0.95, 0.025, 0.68);
  const grateSlitGeo = new THREE.BoxGeometry(0.75, 0.032, 0.07);
  disposables.push(grateFrameGeo, grateSlitGeo);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gx = sx * (roomHalfX - 1.35);
      const gz = sz * (roomHalfZ - 1.35);
      if (Math.abs(gx) < halfBoardX + 0.65 && Math.abs(gz) < halfBoardZ + 0.65) continue;
      const grate = new THREE.Mesh(grateFrameGeo, darkAnodizedMat);
      grate.position.set(gx, deckY + 0.012, gz);
      grate.rotation.y = (sx * sz > 0 ? 1 : -1) * (Math.PI / 4);
      grate.receiveShadow = true;
      group.add(grate);

      for (const off of [-0.16, 0, 0.16]) {
        const slit = new THREE.Mesh(grateSlitGeo, cabinTrimMat);
        slit.position.set(0, 0.006, off);
        grate.add(slit);
      }
    }
  }

  // 2. Central Recessed Tactical Puzzle Socket Pit + Perimeter Frame & Clamps
  const bayW = spanX + 0.3;
  const bayD = spanZ + 0.3;
  const bayFloorGeo = new THREE.BoxGeometry(bayW, 0.1, bayD);
  const bayFrameFBGeo = new THREE.BoxGeometry(bayW + 0.38, 0.09, 0.17);
  const bayFrameLRGeo = new THREE.BoxGeometry(0.17, 0.09, bayD + 0.04);
  const bayLedFBGeo = new THREE.BoxGeometry(bayW + 0.24, 0.028, 0.045);
  const bayLedLRGeo = new THREE.BoxGeometry(0.045, 0.028, bayD + 0.12);
  const clampGeo = new THREE.BoxGeometry(0.32, 0.11, 0.32);

  disposables.push(
    bayFloorGeo,
    bayFrameFBGeo,
    bayFrameLRGeo,
    bayLedFBGeo,
    bayLedLRGeo,
    clampGeo
  );

  const bayFloor = new THREE.Mesh(bayFloorGeo, darkAnodizedMat);
  bayFloor.position.set(0, deckY - 0.038, 0);
  bayFloor.receiveShadow = true;
  group.add(bayFloor);

  for (const s of [-1, 1]) {
    const rimFB = new THREE.Mesh(bayFrameFBGeo, rimSlateMat);
    rimFB.position.set(0, deckY + 0.025, s * (bayD * 0.5 + 0.095));
    rimFB.receiveShadow = true;
    group.add(rimFB);

    const ledFB = new THREE.Mesh(bayLedFBGeo, accentMat);
    ledFB.position.set(0, deckY + 0.072, s * (bayD * 0.5 + 0.095));
    group.add(ledFB);

    const rimLR = new THREE.Mesh(bayFrameLRGeo, rimSlateMat);
    rimLR.position.set(s * (bayW * 0.5 + 0.095), deckY + 0.025, 0);
    rimLR.receiveShadow = true;
    group.add(rimLR);

    const ledLR = new THREE.Mesh(bayLedLRGeo, accentMat);
    ledLR.position.set(s * (bayW * 0.5 + 0.095), deckY + 0.072, 0);
    group.add(ledLR);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const clamp = new THREE.Mesh(clampGeo, chestGoldMat);
      clamp.position.set(sx * (bayW * 0.5 + 0.12), deckY + 0.036, sz * (bayD * 0.5 + 0.12));
      clamp.receiveShadow = true;
      group.add(clamp);
    }
  }

  // 3. Modular Interior Spaceship Cabin Walls + Panoramic Space Viewports + Overhead Ribs
  const cutawaySections: CutawaySection[] = [];
  const baseCurbH = 0.28;
  const dadoH = 0.72; // sits cleanly below tiles while supporting consoles & viewport sills
  const viewportH = 2.72; // huge clear space window looking out to exoplanet, moon, station & stars
  const ceilingSoffitDepth = 1.48;

  // Helper to build a bridge helm/telemetry console unit sitting flush against a dado wall
  const buildBridgeConsole = (width: number) => {
    const cGroup = new THREE.Group();
    const pedGeo = new THREE.BoxGeometry(width * 0.88, 0.52, 0.36);
    const deskGeo = new THREE.BoxGeometry(width, 0.1, 0.52);
    const hoodGeo = new THREE.BoxGeometry(width * 0.94, 0.38, 0.12);
    const screenGeo = new THREE.PlaneGeometry(width * 0.84, 0.32);
    const railGeo = new THREE.BoxGeometry(width * 0.92, 0.03, 0.04);
    disposables.push(pedGeo, deskGeo, hoodGeo, screenGeo, railGeo);

    const ped = new THREE.Mesh(pedGeo, darkAnodizedMat);
    ped.position.set(0, 0.26, 0.16);
    ped.receiveShadow = true;
    cGroup.add(ped);

    const desk = new THREE.Mesh(deskGeo, cabinTrimMat);
    desk.position.set(0, 0.55, 0.22);
    desk.rotation.x = 0.16;
    cGroup.add(desk);

    const hood = new THREE.Mesh(hoodGeo, bulkheadMat);
    hood.position.set(0, 0.78, 0.14);
    hood.rotation.x = -0.34;
    cGroup.add(hood);

    const screen = new THREE.Mesh(screenGeo, consoleScreenMat);
    screen.position.set(0, 0.79, 0.205);
    screen.rotation.x = -0.34;
    cGroup.add(screen);

    const bar = new THREE.Mesh(railGeo, cabinCoveMat);
    bar.position.set(0, 0.5, 0.44);
    cGroup.add(bar);

    return cGroup;
  };

  // Helper to build Pressurized Crew Airlock Door Module (recessed blast door + hydraulic pillars)
  const buildAirlockDoor = () => {
    const dGroup = new THREE.Group();
    const frameOuterGeo = new THREE.BoxGeometry(2.15, 2.05, 0.28);
    const leafGeo = new THREE.BoxGeometry(0.76, 1.76, 0.14);
    const pillarGeo = new THREE.BoxGeometry(0.18, 1.92, 0.32);
    const headerGeo = new THREE.BoxGeometry(2.24, 0.22, 0.36);
    const statusStripGeo = new THREE.BoxGeometry(1.1, 0.045, 0.06);
    const seamBarGeo = new THREE.BoxGeometry(0.05, 1.7, 0.16);
    disposables.push(frameOuterGeo, leafGeo, pillarGeo, headerGeo, statusStripGeo, seamBarGeo);

    const frameBack = new THREE.Mesh(frameOuterGeo, darkAnodizedMat);
    frameBack.position.set(0, 1.02, 0.06);
    dGroup.add(frameBack);

    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(leafGeo, cabinTrimMat);
      leaf.position.set(side * 0.4, 0.9, 0.14);
      dGroup.add(leaf);

      const pillar = new THREE.Mesh(pillarGeo, bulkheadMat);
      pillar.position.set(side * 0.94, 0.96, 0.16);
      dGroup.add(pillar);
    }

    const seam = new THREE.Mesh(seamBarGeo, silverClaspMat);
    seam.position.set(0, 0.9, 0.16);
    dGroup.add(seam);

    const header = new THREE.Mesh(headerGeo, bulkheadMat);
    header.position.set(0, 1.98, 0.16);
    dGroup.add(header);

    const status = new THREE.Mesh(statusStripGeo, airlockReadyMat);
    status.position.set(0, 1.98, 0.35);
    dGroup.add(status);

    return dGroup;
  };

  // Helper to build Science / Robotics Calibration Pod with Energy Canister
  const buildCalibrationPod = () => {
    const pGroup = new THREE.Group();
    const baseGeo = new THREE.BoxGeometry(1.25, 0.32, 0.46);
    const topGeo = new THREE.BoxGeometry(1.25, 0.18, 0.44);
    const cylGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.72, 16);
    const colGeo = new THREE.BoxGeometry(0.14, 1.25, 0.36);
    disposables.push(baseGeo, topGeo, cylGeo, colGeo);

    const base = new THREE.Mesh(baseGeo, darkAnodizedMat);
    base.position.set(0, 0.16, 0.2);
    pGroup.add(base);

    const top = new THREE.Mesh(topGeo, bulkheadMat);
    top.position.set(0, 1.16, 0.2);
    pGroup.add(top);

    for (const sx of [-0.52, 0.52]) {
      const col = new THREE.Mesh(colGeo, silverClaspMat);
      col.position.set(sx, 0.62, 0.2);
      pGroup.add(col);
    }

    for (const cxPos of [-0.22, 0.22]) {
      const cell = new THREE.Mesh(cylGeo, cabinCoveMat);
      cell.position.set(cxPos, 0.7, 0.22);
      pGroup.add(cell);
    }

    return pGroup;
  };

  interface WallSpec {
    nx: number;
    nz: number;
    posX: number;
    posZ: number;
    rotY: number;
    wallLen: number;
    role: 'BRIDGE' | 'AIRLOCK' | 'LAB' | 'AFT';
  }

  const wallLenX = (roomHalfX - cornerChamfer) * 2;
  const wallLenZ = (roomHalfZ - cornerChamfer) * 2;

  const walls: WallSpec[] = [
    // North (-Z): Bridge Command Helm with panoramic space viewports
    { nx: 0, nz: -1, posX: 0, posZ: -roomHalfZ, rotY: 0, wallLen: wallLenX, role: 'BRIDGE' },
    // South (+Z): Aft Observation & Auxiliary Lounge
    { nx: 0, nz: 1, posX: 0, posZ: roomHalfZ, rotY: Math.PI, wallLen: wallLenX, role: 'AFT' },
    // East (+X): Pressurized Crew Airlock & Storage Bulkhead
    {
      nx: 1,
      nz: 0,
      posX: roomHalfX,
      posZ: 0,
      rotY: -Math.PI / 2,
      wallLen: wallLenZ,
      role: 'AIRLOCK',
    },
    // West (-X): Robotics Calibration & Science Lab Bulkhead
    {
      nx: -1,
      nz: 0,
      posX: -roomHalfX,
      posZ: 0,
      rotY: Math.PI / 2,
      wallLen: wallLenZ,
      role: 'LAB',
    },
  ];

  for (const w of walls) {
    const wallRoot = new THREE.Group();
    wallRoot.position.set(w.posX, deckY, w.posZ);
    wallRoot.rotation.y = w.rotY;
    group.add(wallRoot);

    // Permanent low deck coaming curb (remains visible even when upper wall cuts away)
    const curbGeo = new THREE.BoxGeometry(w.wallLen + 0.16, baseCurbH, 0.34);
    const curbTrimGeo = new THREE.BoxGeometry(w.wallLen + 0.08, 0.04, 0.24);
    disposables.push(curbGeo, curbTrimGeo);

    const curb = new THREE.Mesh(curbGeo, darkAnodizedMat);
    curb.position.set(0, baseCurbH * 0.5, 0);
    curb.receiveShadow = true;
    wallRoot.add(curb);

    const curbStrip = new THREE.Mesh(curbTrimGeo, cabinTrimMat);
    curbStrip.position.set(0, baseCurbH + 0.015, 0);
    wallRoot.add(curbStrip);

    // Dynamic Cutaway Upper Cabin Wall Assembly (pivots from top of curb)
    const upperAssembly = new THREE.Group();
    upperAssembly.position.set(0, baseCurbH, 0);
    wallRoot.add(upperAssembly);

    // A. Lower Sloped Interior Cabin Dado Bulkhead
    const dadoGeo = new THREE.BoxGeometry(w.wallLen, dadoH, 0.22);
    const padPanelGeo = new THREE.BoxGeometry(w.wallLen * 0.9, dadoH * 0.68, 0.06);
    const sillGeo = new THREE.BoxGeometry(w.wallLen + 0.1, 0.11, 0.32);
    const coveBarGeo = new THREE.BoxGeometry(w.wallLen * 0.88, 0.032, 0.04);
    disposables.push(dadoGeo, padPanelGeo, sillGeo, coveBarGeo);

    const dado = new THREE.Mesh(dadoGeo, bulkheadMat);
    dado.position.set(0, dadoH * 0.5, -0.04);
    dado.rotation.x = -0.14;
    dado.receiveShadow = true;
    upperAssembly.add(dado);

    const padPanel = new THREE.Mesh(padPanelGeo, paddedWallMat);
    padPanel.position.set(0, dadoH * 0.48, 0.06);
    padPanel.rotation.x = -0.14;
    upperAssembly.add(padPanel);

    const sill = new THREE.Mesh(sillGeo, cabinTrimMat);
    sill.position.set(0, dadoH + 0.04, -0.06);
    upperAssembly.add(sill);

    const floorCove = new THREE.Mesh(coveBarGeo, warmCoveMat);
    floorCove.position.set(0, 0.06, 0.14);
    upperAssembly.add(floorCove);

    // B. Panoramic Observation Viewport Mullions & Low-Glare Spacecraft Glass
    const isAirlockWall = w.role === 'AIRLOCK';
    const mullionGeo = new THREE.BoxGeometry(0.18, viewportH + 0.16, 0.24);
    const topHeaderGeo = new THREE.BoxGeometry(w.wallLen + 0.12, 0.28, 0.34);
    const glassPaneGeo = new THREE.PlaneGeometry(w.wallLen - 0.18, viewportH);
    const topCoveGeo = new THREE.BoxGeometry(w.wallLen * 0.9, 0.045, 0.06);
    disposables.push(mullionGeo, topHeaderGeo, glassPaneGeo, topCoveGeo);

    // Side & intermediate structural window mullions
    const mullionXs = isAirlockWall
      ? [-w.wallLen * 0.48, -1.16, 1.16, w.wallLen * 0.48]
      : [-w.wallLen * 0.48, -w.wallLen * 0.16, w.wallLen * 0.16, w.wallLen * 0.48];
    for (const mx of mullionXs) {
      const mullion = new THREE.Mesh(mullionGeo, cabinTrimMat);
      mullion.position.set(mx, dadoH + viewportH * 0.5 + 0.04, -0.12);
      mullion.rotation.x = -0.08;
      upperAssembly.add(mullion);
    }

    // Subtle reinforced viewport glass (skip middle bay on airlock wall where solid door stands)
    if (!isAirlockWall) {
      const glass = new THREE.Mesh(glassPaneGeo, windowGlassMat);
      glass.position.set(0, dadoH + viewportH * 0.5 + 0.04, -0.12);
      glass.rotation.x = -0.08;
      upperAssembly.add(glass);

      // Subtle crossbar transom near top of viewport for spaceship cockpit feel
      const transomGeo = new THREE.BoxGeometry(w.wallLen - 0.1, 0.06, 0.12);
      disposables.push(transomGeo);
      const transom = new THREE.Mesh(transomGeo, darkAnodizedMat);
      transom.position.set(0, dadoH + viewportH * 0.82, -0.18);
      transom.rotation.x = -0.08;
      upperAssembly.add(transom);
    } else {
      // Flank windows left & right of the pressurized airlock bay
      const flankW = Math.max(0.6, w.wallLen * 0.5 - 1.25);
      const flankGlassGeo = new THREE.PlaneGeometry(flankW, viewportH);
      disposables.push(flankGlassGeo);
      for (const side of [-1, 1]) {
        const fg = new THREE.Mesh(flankGlassGeo, windowGlassMat);
        fg.position.set(side * (1.2 + flankW * 0.5), dadoH + viewportH * 0.5 + 0.04, -0.12);
        fg.rotation.x = -0.08;
        upperAssembly.add(fg);
      }
    }

    // C. Cantilevered Overhead Cabin Ceiling Soffit & Structural Arches (frames top of viewport)
    const headerY = dadoH + viewportH + 0.12;
    const topHeader = new THREE.Mesh(topHeaderGeo, bulkheadMat);
    topHeader.position.set(0, headerY, -0.18);
    upperAssembly.add(topHeader);

    const soffitPanelGeo = new THREE.BoxGeometry(w.wallLen + 0.24, 0.14, ceilingSoffitDepth);
    const ribArchGeo = new THREE.BoxGeometry(0.22, 0.26, ceilingSoffitDepth + 0.16);
    disposables.push(soffitPanelGeo, ribArchGeo);

    const soffit = new THREE.Mesh(soffitPanelGeo, paddedWallMat);
    soffit.position.set(0, headerY + 0.22, ceilingSoffitDepth * 0.34);
    soffit.rotation.x = 0.24;
    upperAssembly.add(soffit);

    for (const rx of [-w.wallLen * 0.34, 0, w.wallLen * 0.34]) {
      const archRib = new THREE.Mesh(ribArchGeo, cabinTrimMat);
      archRib.position.set(rx, headerY + 0.18, ceilingSoffitDepth * 0.34);
      archRib.rotation.x = 0.24;
      upperAssembly.add(archRib);
    }

    const ceilingLightStrip = new THREE.Mesh(topCoveGeo, cabinCoveMat);
    ceilingLightStrip.position.set(0, headerY - 0.04, 0.12);
    upperAssembly.add(ceilingLightStrip);

    // D. Role-Specific Spacecraft Cabin Equipment along Interior Wall
    if (w.role === 'BRIDGE') {
      const leftConsole = buildBridgeConsole(Math.min(1.8, w.wallLen * 0.3));
      leftConsole.position.set(-w.wallLen * 0.26, 0, 0.08);
      leftConsole.rotation.y = 0.14;
      upperAssembly.add(leftConsole);

      const rightConsole = buildBridgeConsole(Math.min(1.8, w.wallLen * 0.3));
      rightConsole.position.set(w.wallLen * 0.26, 0, 0.08);
      rightConsole.rotation.y = -0.14;
      upperAssembly.add(rightConsole);
    } else if (w.role === 'AIRLOCK') {
      const door = buildAirlockDoor();
      door.position.set(0, 0, -0.02);
      upperAssembly.add(door);
    } else if (w.role === 'LAB') {
      const podL = buildCalibrationPod();
      podL.position.set(-w.wallLen * 0.24, 0, 0.04);
      upperAssembly.add(podL);

      const consoleR = buildBridgeConsole(Math.min(1.5, w.wallLen * 0.26));
      consoleR.position.set(w.wallLen * 0.24, 0, 0.06);
      upperAssembly.add(consoleR);
    } else {
      const aftConsole = buildBridgeConsole(Math.min(1.7, w.wallLen * 0.32));
      aftConsole.position.set(0, 0, 0.06);
      upperAssembly.add(aftConsole);
    }

    cutawaySections.push({
      group: upperAssembly,
      nx: w.nx,
      nz: w.nz,
      openness: 1,
      threshold: 0.14,
      isCorner: false,
    });
  }

  // 4. Four Chamfered Corner Hull Pillars Joining the 4 Cabin Walls Seamlessly
  const pillarBaseGeo = new THREE.BoxGeometry(cornerChamfer * 1.38, baseCurbH, 0.38);
  const pillarFullGeo = new THREE.BoxGeometry(
    cornerChamfer * 1.32,
    dadoH + viewportH + 0.36,
    0.42
  );
  const pillarSpineGeo = new THREE.BoxGeometry(0.24, dadoH + viewportH + 0.32, 0.5);
  const pillarCoveGeo = new THREE.BoxGeometry(0.055, viewportH * 0.72, 0.06);
  disposables.push(pillarBaseGeo, pillarFullGeo, pillarSpineGeo, pillarCoveGeo);

  const corners: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [sx, sz] of corners) {
    const cornerRoot = new THREE.Group();
    cornerRoot.position.set(
      sx * (roomHalfX - cornerChamfer * 0.5),
      deckY,
      sz * (roomHalfZ - cornerChamfer * 0.5)
    );
    cornerRoot.rotation.y = Math.atan2(-sx, -sz);
    group.add(cornerRoot);

    const cCurb = new THREE.Mesh(pillarBaseGeo, darkAnodizedMat);
    cCurb.position.y = baseCurbH * 0.5;
    cornerRoot.add(cCurb);

    const cUpper = new THREE.Group();
    cUpper.position.y = baseCurbH;
    cornerRoot.add(cUpper);

    const cCol = new THREE.Mesh(pillarFullGeo, bulkheadMat);
    cCol.position.y = (dadoH + viewportH + 0.36) * 0.5;
    cUpper.add(cCol);

    const cSpine = new THREE.Mesh(pillarSpineGeo, cabinTrimMat);
    cSpine.position.set(0, (dadoH + viewportH + 0.32) * 0.5, 0.08);
    cUpper.add(cSpine);

    const cGlow = new THREE.Mesh(pillarCoveGeo, accentMat);
    cGlow.position.set(0, dadoH + viewportH * 0.5, 0.34);
    cUpper.add(cGlow);

    // Corner ceiling cap connector
    const capGeo = new THREE.BoxGeometry(cornerChamfer * 1.4, 0.24, ceilingSoffitDepth * 0.9);
    disposables.push(capGeo);
    const cCap = new THREE.Mesh(capGeo, paddedWallMat);
    cCap.position.set(0, dadoH + viewportH + 0.34, ceilingSoffitDepth * 0.28);
    cCap.rotation.x = 0.24;
    cUpper.add(cCap);

    const invDiag = Math.SQRT1_2;
    cutawaySections.push({
      group: cUpper,
      nx: sx * invDiag,
      nz: sz * invDiag,
      openness: 1,
      threshold: 0.24,
      isCorner: true,
    });
  }

  // Smooth Camera-Facing Cutaway Controller (never blocks board/Odibot from any orbit angle)
  const updateCameraCutaway = (camPos: THREE.Vector3, dt: number, instant = false) => {
    const dx = camPos.x - cx;
    const dz = camPos.z - cz;
    const horizLen = Math.hypot(dx, dz) || 1;
    const camDirX = dx / horizLen;
    const camDirZ = dz / horizLen;

    for (const sec of cutawaySections) {
      const dot = camDirX * sec.nx + camDirZ * sec.nz;
      const target = dot > sec.threshold ? 0 : 1;
      if (instant || dt <= 0) {
        sec.openness = target;
      } else {
        sec.openness = THREE.MathUtils.damp(sec.openness, target, 12, dt);
      }
      if (sec.openness <= 0.03) {
        sec.group.visible = false;
      } else {
        sec.group.visible = true;
        sec.group.scale.y = Math.max(0.02, sec.openness);
      }
    }
  };

  return {
    group,
    boardRadius,
    timeUniform,
    accentMat,
    updateCameraCutaway,
    disposables,
  };
}
