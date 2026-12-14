import * as THREE from 'three';
import { PillarPbrMaps } from './proceduralTextures';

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
  disposables: { dispose: () => void }[];
}

function createStarshipHullShape(halfW: number, halfBack: number, halfFront: number): THREE.Shape {
  const s = new THREE.Shape();
  // Oriented in XY before rotateX(-PI/2): +Y maps to -Z (forward nose), -Y maps to +Z (aft stern)
  const noseTip = halfFront + 2.45;
  const bowShoulder = halfFront + 0.65;
  const sternCut = -(halfBack + 0.95);
  const sternRear = -(halfBack + 1.35);

  s.moveTo(-halfW * 0.38, noseTip);
  s.lineTo(halfW * 0.38, noseTip);
  s.lineTo(halfW * 0.92, bowShoulder);
  s.lineTo(halfW * 1.12, halfFront * 0.15);
  s.lineTo(halfW * 1.06, -halfBack * 0.55);
  s.lineTo(halfW * 0.84, sternCut);
  s.lineTo(halfW * 0.45, sternRear);
  s.lineTo(-halfW * 0.45, sternRear);
  s.lineTo(-halfW * 0.84, sternCut);
  s.lineTo(-halfW * 1.06, -halfBack * 0.55);
  s.lineTo(-halfW * 1.12, halfFront * 0.15);
  s.lineTo(-halfW * 0.92, bowShoulder);
  s.closePath();
  return s;
}

function createSweptWingShape(side: 1 | -1, wingSpan: number, chord: number): THREE.Shape {
  const s = new THREE.Shape();
  // Local XY before rotateX(-PI/2)
  s.moveTo(0, chord * 0.46);
  s.lineTo(side * wingSpan * 0.65, chord * 0.12);
  s.lineTo(side * wingSpan, -chord * 0.24);
  s.lineTo(side * wingSpan * 0.88, -chord * 0.52);
  s.lineTo(side * wingSpan * 0.22, -chord * 0.42);
  s.lineTo(0, -chord * 0.52);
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
    isSoftwareGl,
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
  const halfW = Math.max(halfBoardX, halfBoardZ) + 2.35;
  const halfFront = halfBoardZ + 1.85;
  const halfBack = halfBoardZ + 1.65;
  const boardRadius = Math.hypot(halfW, Math.max(halfFront, halfBack)) + 0.65;

  // 1. Primary Spacecraft Hull Chassis (chamfered aerospace cruiser body)
  const hullShape = createStarshipHullShape(halfW, halfBack, halfFront);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.14,
    bevelSegments: 3,
  });
  hullGeo.rotateX(-Math.PI / 2);

  // Clone map references with tailored UV repeat for crisp tile-scale flight-deck plates
  const deckColorTex = deckPbrMaps.map.clone();
  deckColorTex.needsUpdate = true;
  const deckNormalTex = deckPbrMaps.normalMap.clone();
  deckNormalTex.needsUpdate = true;
  const deckRoughTex = deckPbrMaps.roughnessMap.clone();
  deckRoughTex.needsUpdate = true;

  const tileRepeatX = Math.max(2, Math.round((halfW * 1.9) / 2.1));
  const tileRepeatZ = Math.max(2, Math.round(((halfFront + halfBack) * 0.95) / 2.1));
  deckColorTex.repeat.set(tileRepeatX, tileRepeatZ);
  deckNormalTex.repeat.set(tileRepeatX, tileRepeatZ);
  deckRoughTex.repeat.set(tileRepeatX, tileRepeatZ);

  const deckPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    map: deckColorTex,
    normalMap: deckNormalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: deckRoughTex,
    roughness: 0.38,
    metalness: 0.54,
    anisotropy: 0.65,
    clearcoat: 0.24,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
  });

  const ceramicArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e2ee,
    roughness: 0.28,
    metalness: 0.34,
    clearcoat: 0.52,
    clearcoatRoughness: 0.14,
    normalMap: brushedMetalMaps.normalMap,
    normalScale: new THREE.Vector2(0.12, 0.12),
    envMapIntensity: 1.25,
  });

  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091326,
    roughness: 0.06,
    metalness: 0.18,
    ior: 1.56,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
    transmission: isSoftwareGl ? 0 : 0.28,
    thickness: 0.35,
    envMapIntensity: 1.75,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });

  const navPortMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.35,
  });
  const navStbdMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.35,
  });

  disposables.push(
    hullGeo,
    deckColorTex,
    deckNormalTex,
    deckRoughTex,
    deckPlateMat,
    ceramicArmorMat,
    canopyGlassMat,
    accentMat,
    navPortMat,
    navStbdMat
  );

  const mainHull = new THREE.Mesh(hullGeo, darkAnodizedMat);
  mainHull.position.y = deckY - 0.59;
  mainHull.receiveShadow = true;
  group.add(mainHull);

  // 2. Gleaming Brushed-Titanium Flight Deck Apron (receives sharp shadows from tiles & Odibot)
  const deckGeo = new THREE.PlaneGeometry(halfW * 1.66, halfFront + halfBack + 0.35);
  deckGeo.rotateX(-Math.PI / 2);
  const flightDeck = new THREE.Mesh(deckGeo, deckPlateMat);
  flightDeck.position.set(0, deckY, -0.05);
  flightDeck.receiveShadow = true;
  group.add(flightDeck);
  disposables.push(deckGeo);

  // 3. Recessed Tactical Puzzle Socket Bay + Crisp Illuminated Perimeter Frame
  const bayW = spanX + 0.28;
  const bayD = spanZ + 0.28;
  const bayFloorGeo = new THREE.BoxGeometry(bayW, 0.1, bayD);
  const bayFrameTopBotGeo = new THREE.BoxGeometry(bayW + 0.36, 0.085, 0.16);
  const bayFrameSideGeo = new THREE.BoxGeometry(0.16, 0.085, bayD + 0.04);
  const bayLedTopBotGeo = new THREE.BoxGeometry(bayW + 0.22, 0.028, 0.045);
  const bayLedSideGeo = new THREE.BoxGeometry(0.045, 0.028, bayD + 0.12);
  const cornerClampGeo = new THREE.BoxGeometry(0.32, 0.11, 0.32);

  disposables.push(
    bayFloorGeo,
    bayFrameTopBotGeo,
    bayFrameSideGeo,
    bayLedTopBotGeo,
    bayLedSideGeo,
    cornerClampGeo
  );

  const bayFloor = new THREE.Mesh(bayFloorGeo, darkAnodizedMat);
  bayFloor.position.set(0, deckY - 0.04, 0);
  bayFloor.receiveShadow = true;
  group.add(bayFloor);

  for (const s of [-1, 1]) {
    const rimFB = new THREE.Mesh(bayFrameTopBotGeo, rimSlateMat);
    rimFB.position.set(0, deckY + 0.025, s * (bayD * 0.5 + 0.09));
    rimFB.receiveShadow = true;
    group.add(rimFB);

    const ledFB = new THREE.Mesh(bayLedTopBotGeo, accentMat);
    ledFB.position.set(0, deckY + 0.068, s * (bayD * 0.5 + 0.09));
    group.add(ledFB);

    const rimLR = new THREE.Mesh(bayFrameSideGeo, rimSlateMat);
    rimLR.position.set(s * (bayW * 0.5 + 0.09), deckY + 0.025, 0);
    rimLR.receiveShadow = true;
    group.add(rimLR);

    const ledLR = new THREE.Mesh(bayLedSideGeo, accentMat);
    ledLR.position.set(s * (bayW * 0.5 + 0.09), deckY + 0.068, 0);
    group.add(ledLR);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const clamp = new THREE.Mesh(cornerClampGeo, chestGoldMat);
      clamp.position.set(sx * (bayW * 0.5 + 0.12), deckY + 0.035, sz * (bayD * 0.5 + 0.12));
      clamp.receiveShadow = true;
      group.add(clamp);
    }
  }

  // 4. Low-Profile Side Armored Gunwale Ribs (port & starboard, never occluding camera views)
  const ribGeo = new THREE.BoxGeometry(0.32, 0.18, (halfFront + halfBack) * 0.68);
  const ribCapGeo = new THREE.BoxGeometry(0.24, 0.045, (halfFront + halfBack) * 0.62);
  const ribStripGeo = new THREE.BoxGeometry(0.05, 0.03, (halfFront + halfBack) * 0.54);
  disposables.push(ribGeo, ribCapGeo, ribStripGeo);

  for (const side of [-1, 1]) {
    const ribX = side * (halfW * 0.94);
    const rib = new THREE.Mesh(ribGeo, rimSlateMat);
    rib.position.set(ribX, deckY + 0.08, 0);
    rib.receiveShadow = true;
    group.add(rib);

    const ribCap = new THREE.Mesh(ribCapGeo, ceramicArmorMat);
    ribCap.position.set(ribX, deckY + 0.19, 0);
    group.add(ribCap);

    const ribStrip = new THREE.Mesh(ribStripGeo, accentMat);
    ribStrip.position.set(ribX - side * 0.15, deckY + 0.1, 0);
    group.add(ribStrip);
  }

  // 5. Swept Port & Starboard Delta Wings + Wingtip Navigation Beacons
  const wingSpan = 2.05;
  const wingChord = halfFront + halfBack + 0.4;
  const wingGeoL = new THREE.ExtrudeGeometry(createSweptWingShape(-1, wingSpan, wingChord), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  wingGeoL.rotateX(-Math.PI / 2);

  const wingGeoR = new THREE.ExtrudeGeometry(createSweptWingShape(1, wingSpan, wingChord), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  wingGeoR.rotateX(-Math.PI / 2);

  const wingAccentGeo = new THREE.BoxGeometry(wingSpan * 0.72, 0.04, 0.14);
  const navBeaconGeo = new THREE.SphereGeometry(0.09, 12, 10);
  const pylonPodGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.92, 12);
  pylonPodGeo.rotateX(Math.PI / 2);
  disposables.push(wingGeoL, wingGeoR, wingAccentGeo, navBeaconGeo, pylonPodGeo);

  for (const side of [-1, 1] as const) {
    const wMesh = new THREE.Mesh(side === -1 ? wingGeoL : wingGeoR, ceramicArmorMat);
    wMesh.position.set(side * (halfW * 0.96), deckY - 0.18, 0.12);
    wMesh.rotation.z = -side * 0.06;
    wMesh.receiveShadow = true;
    group.add(wMesh);

    const wTrim = new THREE.Mesh(wingAccentGeo, chestGoldMat);
    wTrim.position.set(side * (halfW * 0.96 + wingSpan * 0.45), deckY - 0.01, 0.25);
    wTrim.rotation.y = side * 0.24;
    wTrim.rotation.z = -side * 0.06;
    group.add(wTrim);

    const pod = new THREE.Mesh(pylonPodGeo, darkAnodizedMat);
    pod.position.set(side * (halfW * 0.96 + wingSpan * 0.92), deckY - 0.22, 0.38);
    group.add(pod);

    const nav = new THREE.Mesh(navBeaconGeo, side === -1 ? navPortMat : navStbdMat);
    nav.position.set(side * (halfW * 0.96 + wingSpan * 0.92), deckY - 0.15, -0.08);
    group.add(nav);
  }

  // 6. Forward Panoramic Bridge Nose & Sloped Observation Canopy (-Z bow)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-halfW * 0.86, 0);
  noseShape.lineTo(halfW * 0.86, 0);
  noseShape.lineTo(halfW * 0.36, 2.15);
  noseShape.lineTo(-halfW * 0.36, 2.15);
  noseShape.closePath();

  const noseArmorGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  noseArmorGeo.rotateX(-Math.PI / 2);

  const canopyGeo = new THREE.BoxGeometry(halfW * 0.82, 0.18, 0.72);
  const canopyStrutGeo = new THREE.BoxGeometry(0.08, 0.21, 0.76);
  const bowStripeGeo = new THREE.BoxGeometry(halfW * 0.56, 0.04, 0.14);
  disposables.push(noseArmorGeo, canopyGeo, canopyStrutGeo, bowStripeGeo);

  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, deckY - 0.06, -(halfFront + 0.52));

  const noseArmor = new THREE.Mesh(noseArmorGeo, ceramicArmorMat);
  noseArmor.rotation.x = -0.06;
  noseArmor.receiveShadow = true;
  noseGroup.add(noseArmor);

  const canopy = new THREE.Mesh(canopyGeo, canopyGlassMat);
  canopy.position.set(0, 0.13, -0.58);
  canopy.rotation.x = 0.22;
  noseGroup.add(canopy);

  for (const sx of [-0.45, 0, 0.45]) {
    const strut = new THREE.Mesh(canopyStrutGeo, darkAnodizedMat);
    strut.position.set(sx * halfW * 0.72, 0.14, -0.58);
    strut.rotation.x = 0.22;
    noseGroup.add(strut);
  }

  const bowTrim = new THREE.Mesh(bowStripeGeo, accentMat);
  bowTrim.position.set(0, 0.04, -1.65);
  noseGroup.add(bowTrim);

  group.add(noseGroup);

  // 7. Twin Rear Armored Ion Engine Nacelles & Smooth Plasma Plumes (+Z stern)
  const nacelleBodyGeo = new THREE.CylinderGeometry(0.46, 0.52, 1.55, 20);
  nacelleBodyGeo.rotateX(Math.PI / 2);
  const nacelleCollarGeo = new THREE.TorusGeometry(0.49, 0.055, 10, 24);
  const nacelleCoreGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.22, 18);
  nacelleCoreGeo.rotateX(Math.PI / 2);
  const engineGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });

  const plumeGeo = new THREE.ConeGeometry(0.42, 1.85, 20, 1, true);
  plumeGeo.rotateX(Math.PI / 2);
  const plumeMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x38bdf8) },
      uTime: timeUniform,
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 1.45);
        float axial = smoothstep(0.0, 0.92, 1.0 - vUv.y);
        float flow = 0.94 + 0.06 * sin(uTime * 5.0 - vUv.y * 10.0);
        float alpha = fresnel * axial * 0.44 * flow;
        vec3 col = mix(uColor, vec3(0.86, 0.97, 1.0), axial * 0.55) * 1.4;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  disposables.push(
    nacelleBodyGeo,
    nacelleCollarGeo,
    nacelleCoreGeo,
    engineGlowMat,
    plumeGeo,
    plumeMat
  );

  for (const side of [-1, 1]) {
    const engX = side * (halfW * 0.54);
    const engZ = halfBack + 0.55;
    const engGroup = new THREE.Group();
    engGroup.position.set(engX, deckY - 0.12, engZ);

    const body = new THREE.Mesh(nacelleBodyGeo, rimSlateMat);
    body.castShadow = true;
    engGroup.add(body);

    const collarFront = new THREE.Mesh(nacelleCollarGeo, silverClaspMat);
    collarFront.position.z = -0.45;
    engGroup.add(collarFront);

    const collarRear = new THREE.Mesh(nacelleCollarGeo, chestGoldMat);
    collarRear.position.z = 0.68;
    engGroup.add(collarRear);

    const core = new THREE.Mesh(nacelleCoreGeo, engineGlowMat);
    core.position.z = 0.72;
    engGroup.add(core);

    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.position.z = 1.68;
    engGroup.add(plume);

    group.add(engGroup);
  }

  return {
    group,
    boardRadius,
    timeUniform,
    accentMat,
    disposables,
  };
}
