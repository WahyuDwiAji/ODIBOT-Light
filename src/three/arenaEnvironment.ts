import * as THREE from 'three';
import { SectorBiomePalette } from '../utils/sectorBiomes';
import {
  createAsteroidPbrMaps,
  createMoonMaps,
  createPlanetRingTexture,
  createPlanetSurfaceMaps,
  createSkyDomeTexture,
  createSoftGlowTexture,
  createSolarPanelTexture,
} from './proceduralTextures';

export interface ArenaEnvironmentHandles {
  root: THREE.Group;
  planetMesh: THREE.Mesh;
  asteroids: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number; rotSpeed: number }[];
  stars: THREE.Points;
  setArenaRadius: (arenaRadius: number) => void;
  update: (elapsed: number, dt: number) => void;
  updateBiome: (biome: SectorBiomePalette, isNeon: boolean) => void;
  dispose: () => void;
}

const _tmpMatrix = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  thetaSegments = 96
): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const span = outerRadius - innerRadius;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = span > 0 ? THREE.MathUtils.clamp((r - innerRadius) / span, 0, 1) : 0;
    const v = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

export function createArenaEnvironment(
  initialBiome: SectorBiomePalette,
  isNeon: boolean,
  maxAniso = 4
): ArenaEnvironmentHandles {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  let currentArenaRadius = 4.2;

  // 1. High-Res Deep-Space Milky Way & Nebula Sky Dome
  let skyTex = createSkyDomeTexture(initialBiome, isNeon);
  const skyGeo = new THREE.SphereGeometry(96, 48, 32);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyMesh);
  disposables.push(skyGeo, skyMat);

  // 2. Hero Ringed Exoplanet + Drifting Cloud Deck + Fresnel Atmosphere + Orbiting Moon
  // Positioned squarely inside the upper-right of the 40-deg downward isometric camera frustum
  const planetGroup = new THREE.Group();
  planetGroup.position.set(24.2, -5.8, -15.2);
  planetGroup.scale.setScalar(0.88);

  const planetMaps = createPlanetSurfaceMaps(maxAniso);
  const planetGeo = new THREE.SphereGeometry(7.35, 52, 36);
  const planetMat = new THREE.MeshStandardMaterial({
    map: planetMaps.map,
    normalMap: planetMaps.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: planetMaps.roughnessMap,
    roughness: 0.9,
    metalness: 0.06,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: planetMaps.nightMap,
    emissiveIntensity: 1.45,
    fog: false,
  });
  planetMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: new THREE.Vector3(7, 13, 8).normalize() };
    shader.vertexShader =
      'varying vec3 vPlanetWorldNormal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPlanetWorldNormal = normalize(mat3(modelMatrix) * objectNormal);'
      );
    shader.fragmentShader =
      'uniform vec3 uSunDir;\nvarying vec3 vPlanetWorldNormal;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat nightMask = smoothstep(0.18, -0.25, dot(normalize(vPlanetWorldNormal), uSunDir));\ntotalEmissiveRadiance *= nightMask;'
      );
  };
  const planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetMesh.rotation.z = 0.18;
  planetGroup.add(planetMesh);
  disposables.push(
    planetMaps.map,
    planetMaps.normalMap,
    planetMaps.roughnessMap,
    planetMaps.cloudMap,
    planetMaps.nightMap,
    planetGeo,
    planetMat
  );

  // Independent high-altitude cloud deck slowly drifting over oceans & continents
  const cloudSphereGeo = new THREE.SphereGeometry(7.46, 48, 32);
  const cloudSphereMat = new THREE.MeshStandardMaterial({
    map: planetMaps.cloudMap,
    transparent: true,
    opacity: 0.78,
    roughness: 0.92,
    metalness: 0.0,
    depthWrite: false,
    fog: false,
  });
  const cloudSphereMesh = new THREE.Mesh(cloudSphereGeo, cloudSphereMat);
  cloudSphereMesh.rotation.z = 0.18;
  planetGroup.add(cloudSphereMesh);
  disposables.push(cloudSphereGeo, cloudSphereMat);

  // Realistic Rayleigh Fresnel atmospheric limb scattering aligned with Sun direction
  const atmoGeo = new THREE.SphereGeometry(7.86, 44, 28);
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(7, 13, 8).normalize() },
      uAtmoColor: { value: new THREE.Color('#38BDF8') },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uAtmoColor;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        float rim = pow(clamp(0.66 - dot(n, normalize(vViewDir)), 0.0, 1.0), 2.35);
        float sunDot = dot(n, uSunDir);
        float sunWrap = smoothstep(-0.35, 0.75, sunDot);
        float terminator = exp(-pow(sunDot * 4.2, 2.0));
        vec3 col = mix(uAtmoColor, vec3(1.0, 0.62, 0.32), terminator * 0.36);
        float alpha = rim * (0.25 + 0.75 * sunWrap) * 0.9;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
  planetGroup.add(atmoMesh);
  disposables.push(atmoGeo, atmoMat);

  // Multi-Band Cassini Ring System (with radial UVs)
  const ringTex = createPlanetRingTexture(maxAniso);
  const pRingGeo = createRadialRingGeometry(9.1, 14.6, 96);
  const pRingMat = new THREE.MeshStandardMaterial({
    map: ringTex,
    color: new THREE.Color('#E2E8F0'),
    emissive: new THREE.Color('#38BDF8'),
    emissiveIntensity: 0.16,
    roughness: 0.64,
    metalness: 0.08,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const pRingMesh = new THREE.Mesh(pRingGeo, pRingMat);
  pRingMesh.rotation.x = Math.PI * 0.42;
  pRingMesh.rotation.y = 0.28;
  planetGroup.add(pRingMesh);
  disposables.push(ringTex, pRingGeo, pRingMat);

  // Orbiting Cratered Moon
  const moonOrbitPivot = new THREE.Group();
  moonOrbitPivot.rotation.z = -0.14;
  moonOrbitPivot.rotation.x = 0.08;
  const moonMaps = createMoonMaps(maxAniso);
  const moonGeo = new THREE.SphereGeometry(1.42, 32, 24);
  const moonMat = new THREE.MeshStandardMaterial({
    map: moonMaps.map,
    normalMap: moonMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.92,
    metalness: 0.04,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(-15.2, 1.8, 4.2);
  moonOrbitPivot.add(moonMesh);
  planetGroup.add(moonOrbitPivot);
  disposables.push(moonMaps.map, moonMaps.normalMap, moonGeo, moonMat);

  // Shared Spacecraft Solar & Hull Materials
  const solarTex = createSolarPanelTexture(maxAniso);
  const satHullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.28,
    fog: false,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.88,
    roughness: 0.26,
    fog: false,
  });
  const satDarkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.75,
    roughness: 0.36,
    fog: false,
  });
  const satPanelMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    color: 0xffffff,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    metalness: 0.65,
    roughness: 0.22,
    fog: false,
  });
  const satBeaconMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, fog: false });
  const satAmberBeaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, fog: false });
  disposables.push(
    solarTex,
    satHullMat,
    goldFoilMat,
    satDarkMetalMat,
    satPanelMat,
    satBeaconMat,
    satAmberBeaconMat
  );

  // Composite Telemetry Satellite Orbiting Exoplanet (6 distinct parts)
  const satOrbitPivot = new THREE.Group();
  satOrbitPivot.rotation.z = 0.26;
  const satBusGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.56, 8);
  const satWingGeo = new THREE.BoxGeometry(1.75, 0.03, 0.44);
  const satTrussGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6);
  satTrussGeo.rotateZ(Math.PI / 2);
  const dishPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.03),
    new THREE.Vector2(0.26, 0.12),
    new THREE.Vector2(0.32, 0.22),
  ];
  const satDishGeo = new THREE.LatheGeometry(dishPoints, 20);
  const satLightGeo = new THREE.SphereGeometry(0.08, 10, 8);

  const satGroup = new THREE.Group();
  satGroup.position.set(-10.4, 1.4, 5.2);
  satGroup.add(new THREE.Mesh(satBusGeo, goldFoilMat));
  satGroup.add(new THREE.Mesh(satTrussGeo, satDarkMetalMat));
  satGroup.add(new THREE.Mesh(satWingGeo, satPanelMat));
  const satDish = new THREE.Mesh(satDishGeo, satHullMat);
  satDish.position.set(0, -0.32, 0);
  satDish.rotation.x = Math.PI;
  satGroup.add(satDish);
  const satBeacon = new THREE.Mesh(satLightGeo, satBeaconMat);
  satBeacon.position.y = 0.34;
  satGroup.add(satBeacon);
  satOrbitPivot.add(satGroup);
  planetGroup.add(satOrbitPivot);
  disposables.push(satBusGeo, satWingGeo, satTrussGeo, satDishGeo, satLightGeo);

  root.add(planetGroup);

  // 3. Composite Orbital Space Station (Centrifuge Ring Habitat + Solar Arrays) in Upper-Left Space
  // Framed inside the 40-deg downward camera FOV behind the upper-left corner of the arena
  const stationGroup = new THREE.Group();
  stationGroup.position.set(1.5, -4.6, -19.2);
  stationGroup.rotation.set(0.22, 0.48, -0.16);
  stationGroup.scale.setScalar(0.92);

  const stSpineGeo = new THREE.CylinderGeometry(0.26, 0.32, 4.4, 14);
  const stHubGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.85, 16);
  const stRingGeo = new THREE.TorusGeometry(2.15, 0.26, 14, 40);
  const stSpokeGeo = new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8);
  const stSolarArmGeo = new THREE.BoxGeometry(5.6, 0.05, 0.95);
  const stDockNodeGeo = new THREE.SphereGeometry(0.42, 16, 12);

  const stSpine = new THREE.Mesh(stSpineGeo, satHullMat);
  stationGroup.add(stSpine);

  const stHub = new THREE.Mesh(stHubGeo, satDarkMetalMat);
  stationGroup.add(stHub);

  const stDockTop = new THREE.Mesh(stDockNodeGeo, goldFoilMat);
  stDockTop.position.y = 2.25;
  stationGroup.add(stDockTop);

  // Rotating centrifuge ring assembly
  const stationWheel = new THREE.Group();
  const stRing = new THREE.Mesh(stRingGeo, satHullMat);
  stRing.rotation.x = Math.PI / 2;
  stationWheel.add(stRing);

  const spoke1 = new THREE.Mesh(stSpokeGeo, satDarkMetalMat);
  spoke1.rotation.z = Math.PI / 2;
  stationWheel.add(spoke1);

  const spoke2 = new THREE.Mesh(stSpokeGeo, satDarkMetalMat);
  spoke2.rotation.x = Math.PI / 2;
  stationWheel.add(spoke2);

  const stGlowRingGeo = new THREE.TorusGeometry(2.15, 0.06, 8, 40);
  const stGlowRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.24,
    fog: false,
  });
  const stGlowRing = new THREE.Mesh(stGlowRingGeo, stGlowRingMat);
  stGlowRing.rotation.x = Math.PI / 2;
  stGlowRing.position.y = 0.22;
  stationWheel.add(stGlowRing);

  stationGroup.add(stationWheel);

  // Solar wings mounted on station spine
  const stSolarUpper = new THREE.Mesh(stSolarArmGeo, satPanelMat);
  stSolarUpper.position.y = 1.45;
  stationGroup.add(stSolarUpper);

  const stSolarLower = new THREE.Mesh(stSolarArmGeo, satPanelMat);
  stSolarLower.position.y = -1.45;
  stationGroup.add(stSolarLower);

  const stBeacon = new THREE.Mesh(satLightGeo, satAmberBeaconMat);
  stBeacon.position.y = 2.75;
  stationGroup.add(stBeacon);

  root.add(stationGroup);
  disposables.push(
    stSpineGeo,
    stHubGeo,
    stRingGeo,
    stSpokeGeo,
    stSolarArmGeo,
    stDockNodeGeo,
    stGlowRingGeo,
    stGlowRingMat
  );

  // 4. Sculpted Cratered Hero Asteroids + Research Outcrop Islands Framing Arena Flanks
  const rockMaps = createAsteroidPbrMaps(maxAniso);
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 2);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const crater =
      1 +
      0.16 * Math.sin(vx * 3.1 + vy * 2.7) * Math.cos(vz * 3.4) -
      0.08 * Math.cos(vx * 5.2 - vz * 4.1);
    posAttr.setXYZ(i, vx * crater, vy * crater, vz * crater);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockMaps.map,
    normalMap: rockMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: rockMaps.roughnessMap,
    roughness: 0.9,
    metalness: 0.16,
  });
  const crystalVeinGeo = new THREE.OctahedronGeometry(0.26, 0);
  crystalVeinGeo.scale(0.55, 1.55, 0.55);
  const crystalVeinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#38BDF8'),
    emissive: new THREE.Color('#0EA5E9'),
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.14,
  });

  disposables.push(
    rockMaps.map,
    rockMaps.normalMap,
    rockMaps.roughnessMap,
    rockGeo,
    rockMat,
    crystalVeinGeo,
    crystalVeinMat
  );

  // Subtle distant mineral outcrops placed well outside the playable arena perimeter (no blinking masts)
  interface OutcropEntry {
    group: THREE.Group;
    dirX: number;
    dirZ: number;
    radialOffset: number;
    baseY: number;
    phase: number;
    speed: number;
    rotSpeed: number;
  }
  const outcropSpecs: [number, number, number, number, number, boolean][] = [
    // [dirX, dirZ, radialMargin, baseY, scale, hasCrystal]
    [-0.86, -0.44, 7.6, -4.4, 1.15, true],
    [0.88, 0.36, 8.2, -4.8, 1.08, false],
    [-0.25, -0.97, 9.4, -5.2, 1.22, true],
  ];

  const outcrops: OutcropEntry[] = outcropSpecs.map(
    ([dx, dz, margin, ay, sc, hasCrystal], i) => {
      const len = Math.hypot(dx, dz) || 1;
      const nx = dx / len;
      const nz = dz / len;
      const astGroup = new THREE.Group();

      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(sc, sc * 0.72, sc * 0.92);
      astGroup.add(rock);

      if (hasCrystal) {
        const shard1 = new THREE.Mesh(crystalVeinGeo, crystalVeinMat);
        shard1.position.set(0.28 * sc, 0.56 * sc, 0.14 * sc);
        shard1.rotation.set(0.18, 0.4, -0.32);
        astGroup.add(shard1);
      }

      const r = currentArenaRadius + margin;
      astGroup.position.set(nx * r, ay, nz * r);
      astGroup.rotation.y = i * 1.1;
      root.add(astGroup);

      return {
        group: astGroup,
        dirX: nx,
        dirZ: nz,
        radialOffset: margin,
        baseY: ay,
        phase: i * 1.25,
        speed: 0.24 + (i % 3) * 0.08,
        rotSpeed: 0.018 + (i % 3) * 0.01,
      };
    }
  );

  // Farther background hero asteroids visible inside downward isometric frustum
  const farAsteroidSpecs: [number, number, number, number, boolean][] = [
    [-13.5, -5.0, -14.2, 1.25, true],
    [-8.2, -6.2, -18.4, 0.85, false],
    [14.8, -5.2, -14.4, 1.05, true],
    [14.2, -6.8, 5.4, 0.98, false],
    [-13.8, -7.2, 6.2, 1.06, false],
  ];

  const asteroids = [
    ...outcrops.map((o) => ({
      mesh: o.group,
      baseY: o.baseY,
      speed: o.speed,
      phase: o.phase,
      rotSpeed: o.rotSpeed,
    })),
    ...farAsteroidSpecs.map(([ax, ay, az, sc, hasCrystal], i) => {
      const astGroup = new THREE.Group();
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(sc, sc * 0.8, sc * 0.92);
      astGroup.add(rock);

      if (hasCrystal) {
        const shard = new THREE.Mesh(crystalVeinGeo, crystalVeinMat);
        shard.position.set(0.24 * sc, 0.66 * sc, 0.12 * sc);
        shard.rotation.set(0.2, 0.4, -0.35);
        astGroup.add(shard);
      }

      astGroup.position.set(ax, ay, az);
      astGroup.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      root.add(astGroup);
      return {
        mesh: astGroup,
        baseY: ay,
        speed: 0.2 + (i % 3) * 0.08,
        phase: i * 1.4,
        rotSpeed: 0.02 + (i % 4) * 0.012,
      };
    }),
  ];

  // 5. Instanced Deep-Space Asteroid Belt Field Framing Distant Lower Horizon (80 rocks)
  const beltCount = 80;
  const beltGeo = new THREE.DodecahedronGeometry(0.45, 1);
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rockMaps.map,
    normalMap: rockMaps.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.88,
    metalness: 0.18,
  });
  const beltInstanced = new THREE.InstancedMesh(beltGeo, beltMat, beltCount);
  const beltGroup = new THREE.Group();
  beltGroup.rotation.x = 0.14;
  beltGroup.rotation.z = -0.1;

  const rockTints = ['#64748B', '#475569', '#78716C', '#52525B', '#94A3B8'];
  for (let i = 0; i < beltCount; i++) {
    const angle = (i / beltCount) * Math.PI * 2;
    const radius = 16.0 + ((i * 37) % 16);
    const heightJitter = ((i * 53) % 100) / 100 - 0.5;
    _tmpPos.set(
      Math.cos(angle) * radius,
      -6.2 + heightJitter * 4.4,
      Math.sin(angle) * radius - 2.4
    );
    _tmpEuler.set(i * 0.9, i * 1.4, i * 0.5);
    _tmpQuat.setFromEuler(_tmpEuler);
    const sx = 0.44 + ((i * 23) % 100) / 95;
    const sy = 0.36 + ((i * 41) % 100) / 110;
    const sz = 0.42 + ((i * 67) % 100) / 95;
    _tmpScale.set(sx, sy, sz);
    _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
    beltInstanced.setMatrixAt(i, _tmpMatrix);
    _tmpColor.set(rockTints[i % rockTints.length]);
    beltInstanced.setColorAt(i, _tmpColor);
  }
  beltInstanced.instanceMatrix.needsUpdate = true;
  if (beltInstanced.instanceColor) beltInstanced.instanceColor.needsUpdate = true;
  beltInstanced.computeBoundingSphere();
  beltInstanced.frustumCulled = false;
  beltGroup.add(beltInstanced);
  root.add(beltGroup);
  disposables.push(beltGeo, beltMat);

  // 6. Calm Outer-Space Starlight Dust & Multi-Spectral 3D Parallax Starfield
  const glowTex = createSoftGlowTexture();

  // Gentle far-field cosmic dust motes (kept outside the puzzle footprint)
  const dustCount = 110;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);
  const dustHex = ['#38BDF8', '#A5F3FC', '#C084FC', '#FDE68A'];
  for (let i = 0; i < dustCount; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 11.5 + ((i * 19) % 16);
    dustPositions[i * 3] = Math.cos(ang) * rad;
    dustPositions[i * 3 + 1] = -6.8 + ((i * 29) % 75) / 10;
    dustPositions[i * 3 + 2] = Math.sin(ang) * rad;
    _tmpColor.set(dustHex[i % dustHex.length]);
    dustColors[i * 3] = _tmpColor.r;
    dustColors[i * 3 + 1] = _tmpColor.g;
    dustColors[i * 3 + 2] = _tmpColor.b;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.16,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);
  disposables.push(dustGeo, dustMat);

  // Deep starfield spanning full 360 sphere including downward hemisphere
  const starCount = 620;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const paletteHex = ['#E0F2FE', '#FFFFFF', '#FEF08A', '#BAE6FD', '#FDBA74'];
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = Math.acos(1 - 2 * ((i + 0.5) / starCount));
    const radius = 36 + (i % 11) * 3.8;
    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi) * 0.92;
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    _tmpColor.set(paletteHex[i % paletteHex.length]);
    starColors[i * 3] = _tmpColor.r;
    starColors[i * 3 + 1] = _tmpColor.g;
    starColors[i * 3 + 2] = _tmpColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.4,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);
  disposables.push(glowTex, starGeo, starMat);

  // Subtle rare distant shooting star streak across upper sky
  const meteorGeo = new THREE.ConeGeometry(0.055, 2.4, 6);
  meteorGeo.rotateZ(Math.PI / 2);
  const meteorMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const meteorMesh = new THREE.Mesh(meteorGeo, meteorMat);
  meteorMesh.rotation.z = -0.3;
  meteorMesh.rotation.y = 0.25;
  root.add(meteorMesh);
  disposables.push(meteorGeo, meteorMat);

  const setArenaRadius = (arenaRadius: number) => {
    currentArenaRadius = Math.max(3.6, arenaRadius);
    for (const o of outcrops) {
      const r = currentArenaRadius + o.radialOffset;
      o.group.position.x = o.dirX * r;
      o.group.position.z = o.dirZ * r;
    }
  };

  return {
    root,
    planetMesh,
    asteroids,
    stars,
    setArenaRadius,
    update(elapsed, dt) {
      planetMesh.rotation.y += dt * 0.012;
      cloudSphereMesh.rotation.y += dt * 0.018;
      moonOrbitPivot.rotation.y += dt * 0.032;
      moonMesh.rotation.y += dt * 0.025;
      satOrbitPivot.rotation.y += dt * 0.055;
      stationWheel.rotation.y += dt * 0.085;

      // Calm breathing beacons instead of rapid flashing
      const cyanPulse = 0.55 + 0.45 * Math.sin(elapsed * 1.4);
      satBeaconMat.color.setRGB(
        0.04 + 0.1 * cyanPulse,
        0.38 + 0.45 * cyanPulse,
        0.55 + 0.4 * cyanPulse
      );
      const amberPulse = 0.55 + 0.45 * Math.sin(elapsed * 1.1 + 1.2);
      satAmberBeaconMat.color.setRGB(
        0.55 + 0.42 * amberPulse,
        0.28 + 0.44 * amberPulse,
        0.06 + 0.1 * amberPulse
      );

      beltGroup.rotation.y += dt * 0.005;
      dustPoints.rotation.y -= dt * 0.006;
      dustPoints.position.y = Math.sin(elapsed * 0.45) * 0.12;
      dustMat.opacity = 0.26 + Math.sin(elapsed * 0.9) * 0.04;
      for (const ast of asteroids) {
        ast.mesh.position.y = ast.baseY + Math.sin(elapsed * ast.speed + ast.phase) * 0.11;
        ast.mesh.rotation.y += dt * ast.rotSpeed;
        ast.mesh.rotation.x += dt * ast.rotSpeed * 0.25;
      }
      stars.rotation.y += dt * 0.002;

      // Occasional quiet shooting star far in upper sky (every 22 seconds)
      const cycle = elapsed % 22.0;
      if (cycle < 1.25) {
        const p = cycle / 1.25;
        meteorMesh.visible = true;
        meteorMesh.position.set(-14 + p * 32, -1.2 - p * 5.8, -26);
        meteorMat.opacity = Math.sin(p * Math.PI) * 0.52;
      } else {
        meteorMesh.visible = false;
      }
    },
    updateBiome(biome, nextNeon) {
      const nextSkyTex = createSkyDomeTexture(biome, nextNeon);
      skyMat.map = nextSkyTex;
      skyMat.needsUpdate = true;
      skyTex.dispose();
      skyTex = nextSkyTex;
      atmoMat.uniforms.uAtmoColor.value.set(biome.accentHex);
    },
    dispose() {
      skyTex.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
