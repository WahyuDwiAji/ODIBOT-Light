import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  Direction,
  EquippedShopItems,
  ImpactEvent,
  LevelDefinition,
  RobotSkinId,
  TileData,
} from '../types/game';
import { GhostPathPoint } from '../utils/simulation';
import { ROBOT_SKINS } from '../data/skins';
import { getSectorBiome } from '../utils/sectorBiomes';
import { UiThemeMode } from '../utils/settings';
import { createArenaEnvironment } from '../three/arenaEnvironment';
import { createSpaceHdriEnvironment } from '../three/spaceLightRig';
import { buildOdibot3D, Odibot3DHandles } from '../three/odibotBuilder';
import { buildStarshipArena } from '../three/starshipArena';
import {
  VisorMood,
  createBrushedMetalPbrMaps,
  createContactShadowTexture,
  createHazardStripeTexture,
  createHoloChevronTexture,
  createHoloRibbonTexture,
  createPillarWallPbrMaps,
  createPlatformDeckTexture,
  createPlatformPbrMaps,
  createSoftGlowTexture,
  createStarshipDeckPbrMaps,
} from '../three/proceduralTextures';

export interface ThreeArenaHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  rotate90: () => void;
  resetView: () => void;
}

interface ThreeArenaCanvasProps {
  level: LevelDefinition;
  tiles: TileData[][];
  robotState: { x: number; y: number; height: number; dir: Direction };
  isSimulating: boolean;
  isThinking: boolean;
  activeAction?: string;
  victoryActive: boolean;
  skinId: RobotSkinId;
  equippedItems?: EquippedShopItems;
  isPaused: boolean;
  colorblindMode: boolean;
  uiTheme: UiThemeMode;
  ghostPath?: {
    points: GhostPathPoint[];
    success: boolean;
    failureCoord?: { x: number; y: number };
  } | null;
  showGhostPath: boolean;
  errorTile?: { x: number; y: number } | null;
  impactEvent?: ImpactEvent | null;
  simulationSpeed: number;
  batteryLevel?: number | null;
  followRobot: boolean;
  isGreetingVoice: boolean;
  onTileClick?: (x: number, y: number) => void;
  onTileHover?: (info: { gx: number; gy: number; clientX: number; clientY: number } | null) => void;
  onWebglUnavailable?: () => void;
}

const CELL_STEP = 1.08;
const HEIGHT_STEP = 0.42;

const DIR_YAW: Record<Direction, number> = {
  SOUTH: 0,
  EAST: Math.PI / 2,
  NORTH: Math.PI,
  WEST: -Math.PI / 2,
};

const DIR_WORLD_VEC: Record<Direction, { dx: number; dz: number }> = {
  NORTH: { dx: 0, dz: -1 },
  EAST: { dx: 1, dz: 0 },
  SOUTH: { dx: 0, dz: 1 },
  WEST: { dx: -1, dz: 0 },
};

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);
  return shape;
}

function gridToWorld(
  gx: number,
  gy: number,
  gh: number,
  gridW: number,
  gridH: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const wx = (gx - (gridW - 1) / 2) * CELL_STEP;
  const wz = (gy - (gridH - 1) / 2) * CELL_STEP;
  const wy = gh * HEIGHT_STEP;
  return target.set(wx, wy, wz);
}

const _tmpVec = new THREE.Vector3();
const _tmpCamOffset = new THREE.Vector3();
const _prevShakeOffset = new THREE.Vector3();

export const ThreeArenaCanvas = forwardRef<ThreeArenaHandle, ThreeArenaCanvasProps>(
  (props, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    // Imperative camera transition state
    const camCommandRef = useRef<{
      targetPos: THREE.Vector3;
      targetLook: THREE.Vector3;
      active: boolean;
    }>({
      targetPos: new THREE.Vector3(6, 6.2, 7.2),
      targetLook: new THREE.Vector3(0, 0.25, 0),
      active: false,
    });

    const sceneApiRef = useRef<{
      camera?: THREE.PerspectiveCamera;
      controls?: OrbitControls;
      rebuildBoard?: () => void;
      rebuildGhost?: () => void;
      rebuildRobot?: () => void;
      renderOnce?: () => void;
      updateBiome?: (zoneId: string, isNeon: boolean) => void;
      spawnBurst?: (x: number, y: number, z: number, colorHex: number, count: number) => void;
      spawnShockwave?: (x: number, y: number, z: number, colorHex: number, dir?: Direction, vertical?: boolean) => void;
      computeIdealCamera?: (azimuthOffset?: number) => { pos: THREE.Vector3; look: THREE.Vector3 };
      azimuthStep: number;
    }>({ azimuthStep: 0 });

    // Track robot kinematic state between renders
    const robotAnimRef = useRef({
      fromX: props.robotState.x,
      fromY: props.robotState.y,
      fromH: props.robotState.height,
      gridX: props.robotState.x,
      gridY: props.robotState.y,
      gridH: props.robotState.height,
      dir: props.robotState.dir,
      fromYaw: DIR_YAW[props.robotState.dir],
      targetYaw: DIR_YAW[props.robotState.dir],
      currentYaw: DIR_YAW[props.robotState.dir],
      animProgress: 1,
      isMoving: false,
      isJumping: false,
      isTurning: false,
      jumpArc: 0,
      squashX: 1,
      squashY: 1,
      leanAngle: 0,
      landingBounce: 0,
      actionPulse: 0,
      warpProgress: 1,
      blinkTimer: 2.4,
      isBlinking: false,
    });

    const robotImpactRef = useRef<{
      type: 'NONE' | 'FALL' | 'CRASH' | 'ZAP';
      t: number;
      dir: Direction;
      recover: boolean;
      shake: number;
      trailCooldown: number;
      sparkFired: boolean;
      recoverBurstFired: boolean;
      lastTick: number;
    }>({
      type: 'NONE',
      t: 0,
      dir: props.robotState.dir,
      recover: false,
      shake: 0,
      trailCooldown: 0,
      sparkFired: false,
      recoverBurstFired: false,
      lastTick: 0,
    });

    const prevRobotPropRef = useRef(props.robotState);

    useImperativeHandle(ref, () => ({
      zoomIn() {
        const { camera, controls } = sceneApiRef.current;
        if (!camera || !controls) return;
        camCommandRef.current.active = false;
        _tmpVec.subVectors(camera.position, controls.target);
        const dist = _tmpVec.length();
        const nextDist = Math.max(controls.minDistance, dist * 0.8);
        _tmpVec.normalize().multiplyScalar(nextDist);
        camCommandRef.current.targetPos.copy(controls.target).add(_tmpVec);
        camCommandRef.current.targetLook.copy(controls.target);
        camCommandRef.current.active = true;
      },
      zoomOut() {
        const { camera, controls } = sceneApiRef.current;
        if (!camera || !controls) return;
        camCommandRef.current.active = false;
        _tmpVec.subVectors(camera.position, controls.target);
        const dist = _tmpVec.length();
        const nextDist = Math.min(controls.maxDistance, dist * 1.25);
        _tmpVec.normalize().multiplyScalar(nextDist);
        camCommandRef.current.targetPos.copy(controls.target).add(_tmpVec);
        camCommandRef.current.targetLook.copy(controls.target);
        camCommandRef.current.active = true;
      },
      rotate90() {
        const api = sceneApiRef.current;
        if (!api.camera || !api.controls || !api.computeIdealCamera) return;
        api.azimuthStep = (api.azimuthStep + 1) % 4;
        const { pos, look } = api.computeIdealCamera(api.azimuthStep * (Math.PI / 2));
        camCommandRef.current.targetPos.copy(pos);
        camCommandRef.current.targetLook.copy(look);
        camCommandRef.current.active = true;
      },
      resetView() {
        const api = sceneApiRef.current;
        if (!api.computeIdealCamera) return;
        api.azimuthStep = 0;
        const { pos, look } = api.computeIdealCamera(0);
        camCommandRef.current.targetPos.copy(pos);
        camCommandRef.current.targetLook.copy(look);
        camCommandRef.current.active = true;
      },
    }));

    // Mount WebGLRenderer + Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // Software WebGL probe (per threejs skill spec)
      let isSoftwareGl = false;
      let hasWebGl = true;
      try {
        const probeCanvas = document.createElement('canvas');
        const gl =
          probeCanvas.getContext('webgl2') ||
          (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
        if (!gl) {
          hasWebGl = false;
        } else {
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param) || '');
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        }
      } catch {
        hasWebGl = false;
      }

      if (!hasWebGl) {
        propsRef.current.onWebglUnavailable?.();
        return;
      }

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        propsRef.current.onWebglUnavailable?.();
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const initW = Math.max(1, container.clientWidth);
      const initH = Math.max(1, container.clientHeight);
      renderer.setSize(initW, initH);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x050b1c, 0.0082);

      let envTex: THREE.Texture | null = null;
      if (!isSoftwareGl) {
        envTex = createSpaceHdriEnvironment(renderer);
        scene.environment = envTex;
        scene.environmentIntensity = 0.45;
      }

      const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 240);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.minDistance = 3.2;
      controls.maxDistance = 28;
      controls.enablePan = true;

      controls.addEventListener('start', () => {
        camCommandRef.current.active = false;
      });

      const computeIdealCamera = (azimuthOffset = 0) => {
        const { level } = propsRef.current;
        const maxSpan = Math.max(level.gridWidth, level.gridHeight, 4);
        const dist = maxSpan * 1.48 + 3.45;
        const baseAzimuth = -Math.PI * 0.23 + azimuthOffset;
        const elev = Math.PI * 0.27;
        const px = Math.sin(baseAzimuth) * Math.cos(elev) * dist;
        const pz = Math.cos(baseAzimuth) * Math.cos(elev) * dist;
        const py = Math.sin(elev) * dist + 0.68;
        return {
          pos: new THREE.Vector3(px, py, pz),
          look: new THREE.Vector3(0, 0.22, 0),
        };
      };

      const initialCam = computeIdealCamera(0);
      camera.position.copy(initialCam.pos);
      controls.target.copy(initialCam.look);
      controls.update();

      // Calibrated Deep-Space Solar Key + Starlight Fill + Cosmic Rim Lighting (crisp, zero glare)
      const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, isSoftwareGl ? 1.05 : 0.85);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff9eb, 1.42);
      keyLight.position.set(7, 13, 8);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 42;
        const d = 10;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.022;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
      rimLight.position.set(-9, 6, -10);
      scene.add(rimLight);

      const bounceLight = new THREE.DirectionalLight(0x6366f1, 0.28);
      bounceLight.position.set(-5, -4, 6);
      scene.add(bounceLight);

      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const keySoftbox = new THREE.RectAreaLight(0xfffbeb, 1.05, 10, 6);
        keySoftbox.position.set(8, 9, 9);
        keySoftbox.lookAt(0, 0, 0);
        scene.add(keySoftbox);

        const rimSoftbox = new THREE.RectAreaLight(0x38bdf8, 0.88, 12, 4);
        rimSoftbox.position.set(-9, 5, -9);
        rimSoftbox.lookAt(0, 0, 0);
        scene.add(rimSoftbox);
      }

      let composer: EffectComposer | null = null;
      let composerRT: THREE.WebGLRenderTarget | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      let smaaPass: SMAAPass | null = null;
      let outputPass: OutputPass | null = null;
      if (!isSoftwareGl) {
        const pr = renderer.getPixelRatio();
        composerRT = new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(initW * pr)),
          Math.max(1, Math.floor(initH * pr)),
          { type: THREE.HalfFloatType }
        );
        composer = new EffectComposer(renderer, composerRT);
        composer.setPixelRatio(pr);
        composer.setSize(initW, initH);
        const renderPass = new RenderPass(scene, camera);
        bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.11, 0.16, 1.3);
        smaaPass = new SMAAPass();
        outputPass = new OutputPass();
        composer.addPass(renderPass);
        composer.addPass(bloomPass);
        composer.addPass(smaaPass);
        composer.addPass(outputPass);
      }

      const renderScene = () => {
        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      };

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

      // Deep-Space Orbital Environment (Milky Way, Ringed Exoplanet, Moon, Station, Asteroid Belt, Stars)
      const initBiome = getSectorBiome(propsRef.current.level.zoneId);
      const env = createArenaEnvironment(
        initBiome,
        propsRef.current.uiTheme === 'neon',
        maxAniso
      );
      scene.add(env.root);

      // Shared Reusable Geometries & PBR Textures for Tiles, Crystals, Chests & Flags
      const sharedDisposables: { dispose: () => void }[] = [];
      const trackShared = <T extends { dispose: () => void }>(d: T): T => {
        sharedDisposables.push(d);
        return d;
      };
      const platformPbrMaps = createPlatformPbrMaps(maxAniso);
      trackShared(platformPbrMaps.normalMap);
      trackShared(platformPbrMaps.roughnessMap);

      const pillarPbrMaps = createPillarWallPbrMaps(maxAniso);
      trackShared(pillarPbrMaps.map);
      trackShared(pillarPbrMaps.normalMap);
      trackShared(pillarPbrMaps.roughnessMap);

      const brushedMetalMaps = createBrushedMetalPbrMaps(maxAniso);
      trackShared(brushedMetalMaps.normalMap);
      trackShared(brushedMetalMaps.roughnessMap);

      const starshipDeckMaps = createStarshipDeckPbrMaps(maxAniso);
      trackShared(starshipDeckMaps.map);
      trackShared(starshipDeckMaps.normalMap);
      trackShared(starshipDeckMaps.roughnessMap);

      const pathTex = trackShared(createPlatformDeckTexture('#384B66', '#4E6585', '#38BDF8', maxAniso, 'DEFAULT'));
      const pathAltTex = trackShared(createPlatformDeckTexture('#2F4058', '#415572', '#38BDF8', maxAniso, 'DEFAULT'));
      const elevTex = trackShared(createPlatformDeckTexture('#6B3F1D', '#8C5324', '#FBBF24', maxAniso, 'ELEVATED'));
      const goalTex = trackShared(createPlatformDeckTexture('#7F1D1D', '#B91C1C', '#FACC15', maxAniso, 'GOAL'));
      const blueTex = trackShared(createPlatformDeckTexture('#075985', '#0284C7', '#7DD3FC', maxAniso, 'SENSOR'));
      const yellowTex = trackShared(createPlatformDeckTexture('#854D0E', '#CA8A04', '#FDE047', maxAniso, 'SENSOR'));
      const switchOnTex = trackShared(createPlatformDeckTexture('#065F46', '#10B981', '#6EE7B7', maxAniso, 'SWITCH'));
      const switchOffTex = trackShared(createPlatformDeckTexture('#7C2D12', '#D97706', '#FBBF24', maxAniso, 'SWITCH'));
      const portalTex = trackShared(createPlatformDeckTexture('#4C1D95', '#7C3AED', '#22D3EE', maxAniso, 'PORTAL'));
      const chargerTex = trackShared(createPlatformDeckTexture('#14532D', '#15803D', '#A3E635', maxAniso, 'CHARGER'));
      const hazardOnTex = trackShared(createHazardStripeTexture(true, maxAniso));
      const hazardOffTex = trackShared(createHazardStripeTexture(false, maxAniso));
      const softGlowTex = trackShared(createSoftGlowTexture());
      const contactShadowTex = trackShared(createContactShadowTexture());
      const holoRibbonTex = trackShared(createHoloRibbonTexture());
      const holoChevronTex = trackShared(createHoloChevronTexture());

      // Beveled Platform Top Cap Geometry (3 bevel segments for clean studio edge highlights)
      const capShape = createRoundedSquareShape(0.98, 0.12);
      const capGeo = trackShared(
        new THREE.ExtrudeGeometry(capShape, {
          depth: 0.16,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.04,
          bevelSegments: 3,
        })
      );
      capGeo.rotateX(Math.PI / 2);

      // Deck Surface Plane
      const deckGeo = trackShared(new THREE.PlaneGeometry(0.92, 0.92));
      deckGeo.rotateX(-Math.PI / 2);

      // Sub-collar dark frame directly under platform cap + Elevation Tier Accent Band
      const subCollarGeo = trackShared(new THREE.BoxGeometry(0.95, 0.08, 0.95));
      const tierBandGeo = trackShared(new THREE.BoxGeometry(0.96, 0.048, 0.96));
      const tierBandMat = trackShared(
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.56,
          roughness: 0.34,
          metalness: 0.38,
        })
      );

      // Shared PBR Materials
      const pillarMat = trackShared(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pillarPbrMaps.map,
          normalMap: pillarPbrMaps.normalMap,
          normalScale: new THREE.Vector2(0.28, 0.28),
          roughnessMap: pillarPbrMaps.roughnessMap,
          roughness: 0.7,
          metalness: 0.22,
        })
      );
      const rimSlateMat = trackShared(
        new THREE.MeshPhysicalMaterial({
          color: 0x475569,
          roughness: 0.42,
          metalness: 0.48,
          anisotropy: 0.55,
          clearcoat: 0.2,
          clearcoatRoughness: 0.22,
          normalMap: brushedMetalMaps.normalMap,
          normalScale: new THREE.Vector2(0.16, 0.16),
          roughnessMap: brushedMetalMaps.roughnessMap,
          envMapIntensity: 0.92,
        })
      );
      const darkAnodizedMat = trackShared(
        new THREE.MeshPhysicalMaterial({
          color: 0x0f172a,
          roughness: 0.48,
          metalness: 0.68,
          anisotropy: 0.55,
          clearcoat: 0.14,
          clearcoatRoughness: 0.26,
          normalMap: brushedMetalMaps.normalMap,
          normalScale: new THREE.Vector2(0.14, 0.14),
          envMapIntensity: 0.62,
        })
      );
      const cyanSlitMat = trackShared(
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.72,
          roughness: 0.26,
        })
      );
      const crystalMat = trackShared(
        new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: isSoftwareGl ? 0.58 : 0.45,
          roughness: 0.08,
          metalness: 0.08,
          ior: 1.8,
          transmission: isSoftwareGl ? 0 : 0.68,
          thickness: 0.75,
          attenuationColor: new THREE.Color(0x0284c7),
          attenuationDistance: 0.9,
          iridescence: 0.35,
          iridescenceIOR: 1.45,
          clearcoat: 0.65,
          clearcoatRoughness: 0.08,
          transparent: isSoftwareGl,
          opacity: isSoftwareGl ? 0.86 : 1.0,
          envMapIntensity: 1.0,
        })
      );
      const crystalInnerMat = trackShared(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x7dd3fc,
          emissiveIntensity: 0.85,
        })
      );
      const chestGoldMat = trackShared(
        new THREE.MeshPhysicalMaterial({
          color: 0xfbbf24,
          emissive: 0x92400e,
          emissiveIntensity: 0.12,
          roughness: 0.34,
          metalness: 0.58,
          anisotropy: 0.55,
          clearcoat: 0.2,
          clearcoatRoughness: 0.22,
          normalMap: brushedMetalMaps.normalMap,
          normalScale: new THREE.Vector2(0.14, 0.14),
          roughnessMap: brushedMetalMaps.roughnessMap,
          envMapIntensity: 0.68,
        })
      );
      const chestTrimMat = trackShared(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          roughness: 0.34,
          metalness: 0.48,
          normalMap: brushedMetalMaps.normalMap,
          normalScale: new THREE.Vector2(0.12, 0.12),
        })
      );
      const silverClaspMat = trackShared(
        new THREE.MeshPhysicalMaterial({
          color: 0xcbd5e1,
          roughness: 0.3,
          metalness: 0.8,
          anisotropy: 0.6,
          normalMap: brushedMetalMaps.normalMap,
          normalScale: new THREE.Vector2(0.14, 0.14),
          envMapIntensity: 0.7,
        })
      );

      // Shared Crystal, Crate & Ring Geometries
      const crystalOuterGeo = trackShared(new THREE.OctahedronGeometry(0.22, 0));
      crystalOuterGeo.scale(0.85, 1.52, 0.85);
      const crystalShardGeo = trackShared(new THREE.OctahedronGeometry(0.11, 0));
      crystalShardGeo.scale(0.78, 1.4, 0.78);
      const crystalInnerGeo = trackShared(new THREE.OctahedronGeometry(0.11, 0));
      crystalInnerGeo.scale(0.85, 1.45, 0.85);

      const chestBaseGeo = trackShared(new THREE.BoxGeometry(0.62, 0.29, 0.56));
      const chestLidGeo = trackShared(new THREE.BoxGeometry(0.66, 0.15, 0.6));
      const chestClaspGeo = trackShared(new THREE.BoxGeometry(0.12, 0.16, 0.06));
      const chestLockCoreGeo = trackShared(new THREE.OctahedronGeometry(0.036, 0));
      const chestStrapGeo = trackShared(new THREE.BoxGeometry(0.08, 0.32, 0.61));
      const chestCornerGeo = trackShared(new THREE.BoxGeometry(0.1, 0.31, 0.1));
      const sideSlitGeo = trackShared(new THREE.BoxGeometry(0.46, 0.04, 0.04));
      const propShadowGeo = trackShared(new THREE.PlaneGeometry(0.76, 0.76));
      propShadowGeo.rotateX(-Math.PI / 2);

      const deckMatForTile = (t: TileData, isAlt: boolean) => {
        let map = isAlt ? pathAltTex : pathTex;
        let emissiveHex = 0x38bdf8;
        let emissiveInt = 0.05;
        if (t.type === 'GOAL') {
          map = goalTex;
          emissiveHex = 0xf59e0b;
          emissiveInt = 0.15;
        } else if (t.type === 'COLOR_BLUE') {
          map = blueTex;
          emissiveHex = 0x0ea5e9;
          emissiveInt = 0.12;
        } else if (t.type === 'COLOR_YELLOW') {
          map = yellowTex;
          emissiveHex = 0xeab308;
          emissiveInt = 0.12;
        } else if (t.type === 'SWITCH') {
          map = t.isSwitchActive ? switchOnTex : switchOffTex;
          emissiveHex = t.isSwitchActive ? 0x10b981 : 0xf59e0b;
          emissiveInt = 0.13;
        } else if (t.type === 'PORTAL') {
          map = portalTex;
          emissiveHex = t.portalPairId === 2 ? 0xf59e0b : 0x22d3ee;
          emissiveInt = 0.13;
        } else if (t.type === 'CHARGER') {
          map = chargerTex;
          emissiveHex = t.isChargerUsed ? 0x334155 : 0x84cc16;
          emissiveInt = t.isChargerUsed ? 0.03 : 0.13;
        } else if (t.type === 'HAZARD') {
          map = t.isHazardActive ? hazardOnTex : hazardOffTex;
          emissiveHex = t.isHazardActive ? 0xe11d48 : 0x1e293b;
          emissiveInt = t.isHazardActive ? 0.16 : 0.03;
        } else if (t.height > 0 || t.type === 'ELEVATED') {
          map = elevTex;
          emissiveHex = 0xf59e0b;
          emissiveInt = 0.11;
        }
        return new THREE.MeshStandardMaterial({
          map,
          normalMap: platformPbrMaps.normalMap,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughnessMap: platformPbrMaps.roughnessMap,
          roughness: 0.62,
          metalness: 0.14,
          envMapIntensity: 0.54,
          emissive: emissiveHex,
          emissiveMap: map,
          emissiveIntensity: emissiveInt,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
      };

      const deckMats: Record<string, THREE.MeshStandardMaterial> = {};
      const getCachedDeckMat = (t: TileData, isAlt: boolean) => {
        const key = `${t.type}_${t.height > 0 ? 1 : 0}_${isAlt ? 1 : 0}_${Boolean(
          t.isSwitchActive
        )}_${Boolean(t.isHazardActive)}_${Boolean(t.isChargerUsed)}`;
        if (!deckMats[key]) {
          deckMats[key] = trackShared(deckMatForTile(t, isAlt));
        }
        return deckMats[key];
      };

      // Scene Dynamic Containers
      const boardGroup = new THREE.Group();
      scene.add(boardGroup);

      const ghostGroup = new THREE.Group();
      scene.add(ghostGroup);

      const particlesGroup = new THREE.Group();
      scene.add(particlesGroup);

      const hoverRing = new THREE.Mesh(
        trackShared(new THREE.RingGeometry(0.41, 0.46, 4)),
        trackShared(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
          })
        )
      );
      hoverRing.rotation.x = -Math.PI / 2;
      hoverRing.rotation.z = Math.PI / 4;
      hoverRing.visible = false;
      scene.add(hoverRing);

      // Animated prop references updated every frame (zero allocations inside tick)
      const animatedCrystals: {
        group: THREE.Group;
        orbitRing?: THREE.Mesh;
        baseY: number;
        phase: number;
      }[] = [];
      const animatedPortals: { outer: THREE.Mesh; inner: THREE.Mesh; disc: THREE.Mesh }[] = [];
      const animatedGoalHalos: THREE.Mesh[] = [];
      const animatedLaserBeams: THREE.Mesh[] = [];
      const animatedGhostBeacons: THREE.Mesh[] = [];
      const animatedTimeUniforms: { value: number }[] = [];
      let starshipAccentMatRef: THREE.MeshStandardMaterial | null = null;
      let starshipUpdateCutawayRef:
        | ((camPos: THREE.Vector3, dt: number, instant?: boolean) => void)
        | null = null;
      let flagMeshRef: THREE.Mesh | null = null;
      let errorHaloRef: THREE.Mesh | null = null;
      const clickableMeshes: THREE.Mesh[] = [];
      let boardDisposables: { dispose: () => void }[] = [];

      const rebuildBoard = () => {
        // Dispose previous per-board disposables
        boardDisposables.forEach((d) => d.dispose());
        boardDisposables = [];
        boardGroup.clear();
        animatedCrystals.length = 0;
        animatedPortals.length = 0;
        animatedGoalHalos.length = 0;
        animatedLaserBeams.length = 0;
        animatedTimeUniforms.length = 0;
        starshipAccentMatRef = null;
        starshipUpdateCutawayRef = null;
        clickableMeshes.length = 0;
        flagMeshRef = null;
        errorHaloRef = null;

        const { level, tiles, colorblindMode, errorTile } = propsRef.current;
        const pos = new THREE.Vector3();
        let minX = Infinity;
        let maxX = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        let accentPointLightCount = 0;

        for (let gy = 0; gy < level.gridHeight; gy++) {
          for (let gx = 0; gx < level.gridWidth; gx++) {
            const t = tiles[gy]?.[gx];
            if (!t || t.type === 'EMPTY') continue;

            gridToWorld(gx, gy, t.height, level.gridWidth, level.gridHeight, pos);
            minX = Math.min(minX, pos.x);
            maxX = Math.max(maxX, pos.x);
            minZ = Math.min(minZ, pos.z);
            maxZ = Math.max(maxZ, pos.z);
            const tileGroup = new THREE.Group();
            tileGroup.position.set(pos.x, 0, pos.z);

            const topY = pos.y;
            const foundationDepth = topY + 0.56;

            // 1. Ribbed Architectural Pillar Anchored Cleanly Inside the Starship Hangar Bay
            const pillarGeo = new THREE.BoxGeometry(0.92, foundationDepth, 0.92);
            boardDisposables.push(pillarGeo);
            const pillar = new THREE.Mesh(pillarGeo, pillarMat);
            pillar.position.y = topY - foundationDepth / 2 - 0.14;
            pillar.castShadow = true;
            pillar.receiveShadow = true;
            tileGroup.add(pillar);

            const subCollar = new THREE.Mesh(subCollarGeo, darkAnodizedMat);
            subCollar.position.y = topY - 0.24;
            subCollar.receiveShadow = true;
            tileGroup.add(subCollar);

            // Countable luminous elevation tier bands so height levels (1, 2, ...) read intuitively
            for (let lv = 1; lv <= t.height; lv++) {
              const tierBand = new THREE.Mesh(tierBandGeo, tierBandMat);
              tierBand.position.y = topY - (lv - 1) * HEIGHT_STEP - 0.34;
              tileGroup.add(tierBand);
            }

            // 2. Heavy Beveled Cap Block (extrude bevel extends +0.04 above local origin -> top at topY + 0.022)
            const capMesh = new THREE.Mesh(capGeo, rimSlateMat);
            capMesh.position.y = topY - 0.018;
            capMesh.castShadow = true;
            capMesh.receiveShadow = true;
            tileGroup.add(capMesh);

            // Clickable top deck with high-clarity checkerboard contrast sitting cleanly above capMesh top (topY + 0.025)
            const isAltTile = (gx + gy) % 2 === 1;
            const deck = new THREE.Mesh(deckGeo, getCachedDeckMat(t, isAltTile));
            deck.position.y = topY + 0.025;
            deck.receiveShadow = true;
            deck.userData = { gx, gy };
            tileGroup.add(deck);
            clickableMeshes.push(deck);

            // Cyan Side LED Slits along outer perimeter
            const isFrontEdge = gy === level.gridHeight - 1 || tiles[gy + 1]?.[gx]?.type === 'EMPTY';
            const isRightEdge = gx === level.gridWidth - 1 || tiles[gy]?.[gx + 1]?.type === 'EMPTY';
            if (isFrontEdge) {
              const slitFront = new THREE.Mesh(sideSlitGeo, cyanSlitMat);
              slitFront.position.set(0, topY - 0.08, 0.51);
              tileGroup.add(slitFront);
            }
            if (isRightEdge) {
              const slitRight = new THREE.Mesh(sideSlitGeo, cyanSlitMat);
              slitRight.rotation.y = Math.PI / 2;
              slitRight.position.set(0.51, topY - 0.08, 0);
              tileGroup.add(slitRight);
            }

            // 3. Start Spawn Launch Pad + Forward Facing Directional Chevron
            if (gx === level.startPos.x && gy === level.startPos.y) {
              const padGeo = new THREE.CylinderGeometry(0.4, 0.45, 0.065, 28);
              const padInnerGeo = new THREE.CylinderGeometry(0.28, 0.31, 0.075, 24);
              const ringGeo = new THREE.TorusGeometry(0.36, 0.032, 12, 32);
              const ringMat = new THREE.MeshStandardMaterial({
                color: 0x22d3ee,
                emissive: 0x22d3ee,
                emissiveIntensity: 0.62,
              });
              const bracketGeo = new THREE.BoxGeometry(0.08, 0.05, 0.08);
              const arrowShape = new THREE.Shape();
              arrowShape.moveTo(0, 0.14);
              arrowShape.lineTo(0.11, -0.08);
              arrowShape.lineTo(0, -0.03);
              arrowShape.lineTo(-0.11, -0.08);
              arrowShape.closePath();
              const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
                depth: 0.022,
                bevelEnabled: false,
              });
              arrowGeo.rotateX(Math.PI / 2);
              const arrowMat = new THREE.MeshStandardMaterial({
                color: 0xbfe7ff,
                emissive: 0x38bdf8,
                emissiveIntensity: 0.65,
              });
              boardDisposables.push(
                padGeo,
                padInnerGeo,
                ringGeo,
                ringMat,
                bracketGeo,
                arrowGeo,
                arrowMat
              );

              const pad = new THREE.Mesh(padGeo, darkAnodizedMat);
              pad.position.y = topY + 0.055;
              pad.receiveShadow = true;
              tileGroup.add(pad);

              const padInner = new THREE.Mesh(padInnerGeo, rimSlateMat);
              padInner.position.y = topY + 0.06;
              padInner.receiveShadow = true;
              tileGroup.add(padInner);

              const ring = new THREE.Mesh(ringGeo, ringMat);
              ring.rotation.x = Math.PI / 2;
              ring.position.y = topY + 0.095;
              tileGroup.add(ring);

              const startYaw = DIR_YAW[level.startDir];
              const dirChevron = new THREE.Mesh(arrowGeo, arrowMat);
              dirChevron.position.set(
                Math.sin(startYaw) * 0.27,
                topY + 0.108,
                Math.cos(startYaw) * 0.27
              );
              dirChevron.rotation.y = startYaw;
              tileGroup.add(dirChevron);

              for (let b = 0; b < 4; b++) {
                const ang = (b / 4) * Math.PI * 2 + Math.PI / 4;
                const brk = new THREE.Mesh(bracketGeo, rimSlateMat);
                brk.position.set(Math.cos(ang) * 0.38, topY + 0.075, Math.sin(ang) * 0.38);
                brk.rotation.y = -ang;
                tileGroup.add(brk);
              }
            }

            // 4. GOAL Bullseye Target Pad + Golden Pole + Pennant Flag + Finial Halo
            if (t.type === 'GOAL') {
              const bullOuterGeo = new THREE.TorusGeometry(0.35, 0.036, 12, 32);
              const bullInnerGeo = new THREE.TorusGeometry(0.2, 0.03, 12, 28);
              const bullMat = new THREE.MeshStandardMaterial({
                color: 0xf97316,
                emissive: 0xf97316,
                emissiveIntensity: 0.76,
              });
              const bullCoreMat = new THREE.MeshStandardMaterial({
                color: 0xef4444,
                emissive: 0xef4444,
                emissiveIntensity: 0.78,
              });
              const poleGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.88, 14);
              const finialGeo = new THREE.SphereGeometry(0.055, 16, 14);
              const haloRingGeo = new THREE.TorusGeometry(0.11, 0.015, 8, 24);
              const flagGeo = new THREE.PlaneGeometry(0.38, 0.24, 6, 2);
              const flagMat = new THREE.MeshStandardMaterial({
                color: 0xef4444,
                emissive: 0xb91c1c,
                emissiveIntensity: 0.24,
                roughness: 0.45,
                side: THREE.DoubleSide,
              });
              boardDisposables.push(
                bullOuterGeo,
                bullInnerGeo,
                bullMat,
                bullCoreMat,
                poleGeo,
                finialGeo,
                haloRingGeo,
                flagGeo,
                flagMat
              );

              const bullOuter = new THREE.Mesh(bullOuterGeo, bullMat);
              bullOuter.rotation.x = Math.PI / 2;
              bullOuter.position.y = topY + 0.055;
              tileGroup.add(bullOuter);

              const bullInner = new THREE.Mesh(bullInnerGeo, bullCoreMat);
              bullInner.rotation.x = Math.PI / 2;
              bullInner.position.y = topY + 0.06;
              tileGroup.add(bullInner);

              const pole = new THREE.Mesh(poleGeo, chestGoldMat);
              pole.position.y = topY + 0.46;
              pole.castShadow = true;
              tileGroup.add(pole);

              const finial = new THREE.Mesh(finialGeo, chestGoldMat);
              finial.position.y = topY + 0.92;
              tileGroup.add(finial);

              const haloRing = new THREE.Mesh(haloRingGeo, bullMat);
              haloRing.position.y = topY + 0.92;
              haloRing.rotation.x = Math.PI * 0.35;
              tileGroup.add(haloRing);
              animatedGoalHalos.push(haloRing);

              const flag = new THREE.Mesh(flagGeo, flagMat);
              flag.position.set(0.2, topY + 0.76, 0);
              flag.castShadow = true;
              tileGroup.add(flag);
              flagMeshRef = flag;

              if (accentPointLightCount < 3) {
                const goalLight = new THREE.PointLight(0xf97316, 0.52, 3.0, 2);
                goalLight.position.set(0, topY + 0.55, 0);
                tileGroup.add(goalLight);
                accentPointLightCount++;
              }
            }

            // 5. Colorblind Raised Markers on COLOR_BLUE / COLOR_YELLOW
            if (colorblindMode && (t.type === 'COLOR_BLUE' || t.type === 'COLOR_YELLOW')) {
              const markerGeo =
                t.type === 'COLOR_BLUE'
                  ? new THREE.OctahedronGeometry(0.11, 0)
                  : new THREE.ConeGeometry(0.11, 0.14, 3);
              const markerMat = new THREE.MeshStandardMaterial({
                color: 0xe2e8f0,
                emissive: 0xcbd5e1,
                emissiveIntensity: 0.32,
              });
              boardDisposables.push(markerGeo, markerMat);
              const mk = new THREE.Mesh(markerGeo, markerMat);
              mk.position.y = topY + 0.09;
              tileGroup.add(mk);
            }

            // 6. SWITCH Mechanical Pressure Housing + Illuminated Plunger Pad
            if (t.type === 'SWITCH') {
              const housingGeo = new THREE.CylinderGeometry(0.27, 0.3, 0.04, 8);
              const swGeo = new THREE.CylinderGeometry(0.19, 0.22, t.isSwitchActive ? 0.045 : 0.1, 18);
              const swRimGeo = new THREE.TorusGeometry(0.24, 0.015, 8, 24);
              const swMat = new THREE.MeshStandardMaterial({
                color: t.isSwitchActive ? 0x34d399 : 0xfbbf24,
                emissive: t.isSwitchActive ? 0x10b981 : 0xf59e0b,
                emissiveIntensity: 0.55,
                roughness: 0.3,
                metalness: 0.25,
              });
              boardDisposables.push(housingGeo, swGeo, swRimGeo, swMat);
              const housing = new THREE.Mesh(housingGeo, darkAnodizedMat);
              housing.position.y = topY + 0.045;
              tileGroup.add(housing);

              const swRim = new THREE.Mesh(swRimGeo, swMat);
              swRim.rotation.x = Math.PI / 2;
              swRim.position.y = topY + 0.068;
              tileGroup.add(swRim);

              const swMesh = new THREE.Mesh(swGeo, swMat);
              swMesh.position.y = topY + (t.isSwitchActive ? 0.06 : 0.085);
              tileGroup.add(swMesh);
            }

            // 7. HAZARD Tactical Laser Pylon Gate & Plasma Beams
            if (t.type === 'HAZARD') {
              const hasW = gx > 0 && Boolean(tiles[gy]?.[gx - 1] && tiles[gy][gx - 1].type !== 'EMPTY');
              const hasE =
                gx < level.gridWidth - 1 &&
                Boolean(tiles[gy]?.[gx + 1] && tiles[gy][gx + 1].type !== 'EMPTY');
              const hasN = gy > 0 && Boolean(tiles[gy - 1]?.[gx] && tiles[gy - 1][gx].type !== 'EMPTY');
              const hasS =
                gy < level.gridHeight - 1 &&
                Boolean(tiles[gy + 1]?.[gx] && tiles[gy + 1][gx].type !== 'EMPTY');

              const horizThrough = hasW && hasE;
              const vertThrough = hasN && hasS;
              let gateYaw = 0;
              if (horizThrough && !vertThrough) {
                gateYaw = 0;
              } else if (vertThrough && !horizThrough) {
                gateYaw = Math.PI / 2;
              } else if ((hasW || hasE) && !(hasN || hasS)) {
                gateYaw = 0;
              } else if ((hasN || hasS) && !(hasW || hasE)) {
                gateYaw = Math.PI / 2;
              } else if ((hasW && hasS && !hasE && !hasN) || (hasE && hasN && !hasW && !hasS)) {
                gateYaw = Math.PI / 4;
              } else if ((hasE && hasS && !hasW && !hasN) || (hasW && hasN && !hasE && !hasS)) {
                gateYaw = -Math.PI / 4;
              } else {
                gateYaw =
                  level.startDir === 'NORTH' || level.startDir === 'SOUTH' ? Math.PI / 2 : 0;
              }

              const hazardGate = new THREE.Group();
              hazardGate.position.set(0, topY, 0);
              hazardGate.rotation.y = gateYaw;

              const postBaseGeo = new THREE.CylinderGeometry(0.085, 0.1, 0.06, 12);
              const postGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.44, 14);
              const postMat = new THREE.MeshStandardMaterial({
                color: 0x334155,
                roughness: 0.36,
                metalness: 0.65,
                normalMap: brushedMetalMaps.normalMap,
                normalScale: new THREE.Vector2(0.14, 0.14),
              });
              const emitterMat = new THREE.MeshStandardMaterial({
                color: t.isHazardActive ? 0xf43f5e : 0x475569,
                emissive: t.isHazardActive ? 0xe11d48 : 0x0f172a,
                emissiveIntensity: t.isHazardActive ? 0.85 : 0.08,
                roughness: 0.28,
                metalness: 0.35,
              });
              const capGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.05, 14);
              boardDisposables.push(postBaseGeo, postGeo, postMat, emitterMat, capGeo);

              for (const side of [-1, 1]) {
                const postBase = new THREE.Mesh(postBaseGeo, darkAnodizedMat);
                postBase.position.set(0, 0.05, side * 0.38);
                hazardGate.add(postBase);

                const post = new THREE.Mesh(postGeo, postMat);
                post.position.set(0, 0.26, side * 0.38);
                post.castShadow = true;
                hazardGate.add(post);

                const cap = new THREE.Mesh(capGeo, emitterMat);
                cap.position.set(0, 0.48, side * 0.38);
                hazardGate.add(cap);
              }

              if (t.isHazardActive) {
                const beamCoreGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.74, 10);
                const beamCoreMat = new THREE.MeshBasicMaterial({
                  color: 0xfecdd3,
                });
                const beamHaloGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.74, 12);
                const beamHaloMat = new THREE.MeshBasicMaterial({
                  color: 0xf43f5e,
                  transparent: true,
                  opacity: 0.28,
                  depthWrite: false,
                  blending: THREE.AdditiveBlending,
                });
                boardDisposables.push(beamCoreGeo, beamCoreMat, beamHaloGeo, beamHaloMat);

                for (const by of [0.2, 0.36]) {
                  const core = new THREE.Mesh(beamCoreGeo, beamCoreMat);
                  core.rotation.x = Math.PI / 2;
                  core.position.set(0, by, 0);
                  hazardGate.add(core);

                  const halo = new THREE.Mesh(beamHaloGeo, beamHaloMat);
                  halo.rotation.x = Math.PI / 2;
                  halo.position.set(0, by, 0);
                  hazardGate.add(halo);
                  animatedLaserBeams.push(halo);
                }
              }

              tileGroup.add(hazardGate);
            }

            // 8. PORTAL Serene Quantum Warp Rings + Color-Coded Floor Halo
            if (t.type === 'PORTAL') {
              const portalCol = t.portalPairId === 2 ? 0xf59e0b : 0x22d3ee;
              const portalAltCol = t.portalPairId === 2 ? 0xfef08a : 0xa855f7;
              const pRingGeo = new THREE.TorusGeometry(0.3, 0.028, 12, 32);
              const pInnerGeo = new THREE.TorusGeometry(0.2, 0.02, 10, 28);
              const pDiscGeo = new THREE.CircleGeometry(0.24, 24);
              const pFloorGeo = new THREE.RingGeometry(0.29, 0.36, 28);
              pFloorGeo.rotateX(-Math.PI / 2);
              const pRingMat = new THREE.MeshStandardMaterial({
                color: portalCol,
                emissive: portalCol,
                emissiveIntensity: 0.75,
              });
              const pInnerMat = new THREE.MeshStandardMaterial({
                color: portalAltCol,
                emissive: portalAltCol,
                emissiveIntensity: 0.68,
              });
              const pDiscMat = new THREE.MeshBasicMaterial({
                color: portalCol,
                transparent: true,
                opacity: 0.16,
                side: THREE.DoubleSide,
                depthWrite: false,
                blending: THREE.NormalBlending,
              });
              const pFloorMat = new THREE.MeshBasicMaterial({
                color: portalCol,
                transparent: true,
                opacity: 0.44,
                side: THREE.DoubleSide,
                depthWrite: false,
              });
              boardDisposables.push(
                pRingGeo,
                pInnerGeo,
                pDiscGeo,
                pFloorGeo,
                pRingMat,
                pInnerMat,
                pDiscMat,
                pFloorMat
              );

              const pFloor = new THREE.Mesh(pFloorGeo, pFloorMat);
              pFloor.position.y = topY + 0.048;
              tileGroup.add(pFloor);

              const pRing = new THREE.Mesh(pRingGeo, pRingMat);
              pRing.position.y = topY + 0.36;
              tileGroup.add(pRing);

              const pInner = new THREE.Mesh(pInnerGeo, pInnerMat);
              pInner.position.y = topY + 0.36;
              pInner.rotation.y = Math.PI / 3;
              tileGroup.add(pInner);

              const pDisc = new THREE.Mesh(pDiscGeo, pDiscMat);
              pDisc.position.y = topY + 0.36;
              tileGroup.add(pDisc);

              if (accentPointLightCount < 3) {
                const portalLight = new THREE.PointLight(portalCol, 0.42, 2.4, 2);
                portalLight.position.set(0, topY + 0.45, 0);
                tileGroup.add(portalLight);
                accentPointLightCount++;
              }

              animatedPortals.push({ outer: pRing, inner: pInner, disc: pDisc });
            }

            // 9. CHARGER Battery Ring
            if (t.type === 'CHARGER' && !t.isChargerUsed) {
              const chGeo = new THREE.TorusGeometry(0.29, 0.025, 10, 28);
              const chMat = new THREE.MeshStandardMaterial({
                color: 0xa3e635,
                emissive: 0x84cc16,
                emissiveIntensity: 0.72,
              });
              boardDisposables.push(chGeo, chMat);
              const ch = new THREE.Mesh(chGeo, chMat);
              ch.rotation.x = Math.PI / 2;
              ch.position.y = topY + 0.07;
              tileGroup.add(ch);
            }

            // 10. Armored Golden Sci-Fi Supply Chest / Crate with Corner Bumpers & Ground Shadow
            if (t.hasCrate) {
              const crateShadowMat = new THREE.MeshBasicMaterial({
                map: contactShadowTex,
                transparent: true,
                opacity: 0.65,
                depthWrite: false,
              });
              boardDisposables.push(crateShadowMat);
              const crateShadow = new THREE.Mesh(propShadowGeo, crateShadowMat);
              crateShadow.position.y = topY + 0.032;
              tileGroup.add(crateShadow);

              const crateGroup = new THREE.Group();
              crateGroup.position.y = topY + 0.04;

              const cBase = new THREE.Mesh(chestBaseGeo, chestGoldMat);
              cBase.position.y = 0.145;
              cBase.castShadow = true;
              cBase.receiveShadow = true;
              crateGroup.add(cBase);

              const cLid = new THREE.Mesh(chestLidGeo, chestTrimMat);
              cLid.position.y = 0.365;
              cLid.castShadow = true;
              crateGroup.add(cLid);

              const cClasp = new THREE.Mesh(chestClaspGeo, silverClaspMat);
              cClasp.position.set(0, 0.28, 0.31);
              crateGroup.add(cClasp);

              const lockGlow = new THREE.Mesh(chestLockCoreGeo, cyanSlitMat);
              lockGlow.position.set(0, 0.28, 0.345);
              crateGroup.add(lockGlow);

              const cStrapL = new THREE.Mesh(chestStrapGeo, silverClaspMat);
              cStrapL.position.set(-0.2, 0.22, 0);
              crateGroup.add(cStrapL);

              const cStrapR = new THREE.Mesh(chestStrapGeo, silverClaspMat);
              cStrapR.position.set(0.2, 0.22, 0);
              crateGroup.add(cStrapR);

              for (const cx of [-0.28, 0.28]) {
                for (const cz of [-0.25, 0.25]) {
                  const corner = new THREE.Mesh(chestCornerGeo, darkAnodizedMat);
                  corner.position.set(cx, 0.155, cz);
                  crateGroup.add(corner);
                }
              }

              tileGroup.add(crateGroup);
            }

            // 11. Multi-Faceted Luminous Energy Crystal Cluster + Ground Glow + Contact Shadow
            if (t.hasCrystal) {
              const cGlowMat = new THREE.MeshBasicMaterial({
                map: softGlowTex,
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.32,
                depthWrite: false,
                blending: THREE.NormalBlending,
              });
              const cShadowMat = new THREE.MeshBasicMaterial({
                map: contactShadowTex,
                transparent: true,
                opacity: 0.52,
                depthWrite: false,
              });
              const cGlowGeo = new THREE.PlaneGeometry(0.76, 0.76);
              cGlowGeo.rotateX(-Math.PI / 2);
              boardDisposables.push(cGlowMat, cShadowMat, cGlowGeo);

              const floorShadow = new THREE.Mesh(propShadowGeo, cShadowMat);
              floorShadow.position.y = topY + 0.032;
              tileGroup.add(floorShadow);

              const floorGlow = new THREE.Mesh(cGlowGeo, cGlowMat);
              floorGlow.position.y = topY + 0.04;
              tileGroup.add(floorGlow);

              const cGroup = new THREE.Group();
              const baseCY = topY + 0.55;
              cGroup.position.y = baseCY;

              const outerCrystal = new THREE.Mesh(crystalOuterGeo, crystalMat);
              outerCrystal.castShadow = true;
              cGroup.add(outerCrystal);

              const innerCrystal = new THREE.Mesh(crystalInnerGeo, crystalInnerMat);
              cGroup.add(innerCrystal);

              const shardLeft = new THREE.Mesh(crystalShardGeo, crystalMat);
              shardLeft.position.set(-0.15, -0.09, 0.06);
              shardLeft.rotation.z = 0.42;
              shardLeft.rotation.x = 0.22;
              cGroup.add(shardLeft);

              const shardRight = new THREE.Mesh(crystalShardGeo, crystalMat);
              shardRight.position.set(0.14, -0.11, -0.07);
              shardRight.rotation.z = -0.38;
              shardRight.rotation.x = -0.18;
              cGroup.add(shardRight);

              const cOrbitGeo = new THREE.TorusGeometry(0.28, 0.011, 8, 28);
              boardDisposables.push(cOrbitGeo);
              const cOrbitRing = new THREE.Mesh(cOrbitGeo, crystalInnerMat);
              cOrbitRing.rotation.x = Math.PI * 0.36;
              cGroup.add(cOrbitRing);

              tileGroup.add(cGroup);
              animatedCrystals.push({
                group: cGroup,
                orbitRing: cOrbitRing,
                baseY: baseCY,
                phase: (gx * 0.7 + gy * 1.1) % (Math.PI * 2),
              });
            }

            // 12. Error Tile Highlight Ring
            if (errorTile && errorTile.x === gx && errorTile.y === gy) {
              const errGeo = new THREE.RingGeometry(0.32, 0.44, 24);
              const errMat = new THREE.MeshBasicMaterial({
                color: 0xf43f5e,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.9,
              });
              boardDisposables.push(errGeo, errMat);
              const errMesh = new THREE.Mesh(errGeo, errMat);
              errMesh.rotation.x = -Math.PI / 2;
              errMesh.position.y = topY + 0.05;
              tileGroup.add(errMesh);
              errorHaloRef = errMesh;
            }

            boardGroup.add(tileGroup);
          }
        }

        // Starship Flight Deck & Orbital Cruiser Architecture Surrounding the Puzzle Bay
        if (Number.isFinite(minX) && Number.isFinite(maxX)) {
          const spanX = Math.max(1.2, maxX - minX + 1.08);
          const spanZ = Math.max(1.2, maxZ - minZ + 1.08);
          const cx = (minX + maxX) * 0.5;
          const cz = (minZ + maxZ) * 0.5;
          const curBiomeAccent = getSectorBiome(level.zoneId).accentHex;

          const starship = buildStarshipArena({
            cx,
            cz,
            spanX,
            spanZ,
            deckY: -0.62,
            accentHex: curBiomeAccent,
            isSoftwareGl,
            deckPbrMaps: starshipDeckMaps,
            brushedMetalMaps,
            darkAnodizedMat,
            rimSlateMat,
            chestGoldMat,
            silverClaspMat,
          });
          boardGroup.add(starship.group);
          boardDisposables.push(...starship.disposables);
          animatedTimeUniforms.push(starship.timeUniform);
          starshipAccentMatRef = starship.accentMat;
          starshipUpdateCutawayRef = starship.updateCameraCutaway;
          env.setArenaRadius(starship.boardRadius);
        }
      };

      // Modern Semi-Transparent Holographic AR Floor Path Builder (sleek ribbons + chevrons + beacons)
      let ghostDisposables: { dispose: () => void }[] = [];
      const rebuildGhost = () => {
        ghostDisposables.forEach((d) => d.dispose());
        ghostDisposables = [];
        animatedGhostBeacons.length = 0;
        ghostGroup.clear();

        const { ghostPath, showGhostPath, isSimulating, victoryActive, level } = propsRef.current;
        if (
          !showGhostPath ||
          isSimulating ||
          victoryActive ||
          !ghostPath ||
          ghostPath.points.length === 0
        ) {
          return;
        }

        const pts = ghostPath.points;
        const hasFailEnd =
          pts[pts.length - 1]?.status === 'FAIL' || Boolean(ghostPath.failureCoord);
        const trailHex = ghostPath.success ? 0x34d399 : hasFailEnd ? 0xfb7185 : 0x38bdf8;
        const chevronHex = ghostPath.success ? 0xd1fae5 : hasFailEnd ? 0xffe4e6 : 0xe0f2fe;

        const ribbonMat = new THREE.MeshBasicMaterial({
          map: holoRibbonTex,
          color: trailHex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
          side: THREE.DoubleSide,
        });
        const chevronMat = new THREE.MeshBasicMaterial({
          map: holoChevronTex,
          color: chevronHex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const waypointMat = new THREE.MeshBasicMaterial({
          color: trailHex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const waypointGeo = new THREE.RingGeometry(0.11, 0.17, 20);
        waypointGeo.rotateX(-Math.PI / 2);
        const chevronGeo = new THREE.PlaneGeometry(0.38, 0.38);
        chevronGeo.rotateX(-Math.PI / 2);
        ghostDisposables.push(ribbonMat, chevronMat, waypointMat, waypointGeo, chevronGeo);

        const portalNodes: THREE.Vector3[] = [];
        const p0 = new THREE.Vector3();
        const p1 = new THREE.Vector3();

        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          gridToWorld(prev.x, prev.y, prev.height, level.gridWidth, level.gridHeight, p0);
          gridToWorld(curr.x, curr.y, curr.height, level.gridWidth, level.gridHeight, p1);
          p0.y += 0.068;
          p1.y += 0.068;

          const isTeleportJump = Math.abs(curr.x - prev.x) + Math.abs(curr.y - prev.y) > 1;
          if (isTeleportJump) {
            portalNodes.push(p0.clone(), p1.clone());
            continue;
          }

          const heightChanged = prev.height !== curr.height;
          const subSteps = heightChanged ? 4 : 1;

          for (let s = 0; s < subSteps; s++) {
            const t0 = s / subSteps;
            const t1 = (s + 1) / subSteps;
            const a = new THREE.Vector3().lerpVectors(p0, p1, t0);
            const b = new THREE.Vector3().lerpVectors(p0, p1, t1);
            if (heightChanged) {
              a.y += Math.sin(t0 * Math.PI) * 0.36;
              b.y += Math.sin(t1 * Math.PI) * 0.36;
            }

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dz = b.z - a.z;
            const horizLen = Math.hypot(dx, dz);
            const segLen = Math.hypot(horizLen, dy);
            if (segLen < 0.02) continue;

            const segGeo = new THREE.PlaneGeometry(0.36, segLen * 1.04);
            segGeo.rotateX(-Math.PI / 2);
            ghostDisposables.push(segGeo);

            const segMesh = new THREE.Mesh(segGeo, ribbonMat);
            segMesh.renderOrder = 2;
            segMesh.rotation.order = 'YXZ';
            segMesh.rotation.y = Math.atan2(dx, dz);
            segMesh.rotation.x = -Math.atan2(dy, Math.max(0.001, horizLen));
            segMesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
            ghostGroup.add(segMesh);
          }

          // Directional glowing hologram chevron at midpoint of the tile step
          const mdx = p1.x - p0.x;
          const mdy = p1.y - p0.y;
          const mdz = p1.z - p0.z;
          const mHoriz = Math.hypot(mdx, mdz);
          if (mHoriz > 0.05) {
            const chev = new THREE.Mesh(chevronGeo, chevronMat);
            chev.renderOrder = 3;
            chev.rotation.order = 'YXZ';
            chev.rotation.y = Math.atan2(mdx, mdz);
            chev.rotation.x = -Math.atan2(mdy, mHoriz);
            chev.position.set(
              (p0.x + p1.x) / 2,
              (p0.y + p1.y) / 2 + (heightChanged ? 0.37 : 0.015),
              (p0.z + p1.z) / 2
            );
            ghostGroup.add(chev);
          }

          // Subtle translucent waypoint ring on intermediate tile
          if (i < pts.length - 1) {
            const wp = new THREE.Mesh(waypointGeo, waypointMat);
            wp.renderOrder = 3;
            wp.position.set(p1.x, p1.y + 0.01, p1.z);
            ghostGroup.add(wp);
          }
        }

        // Translucent violet teleport warp rings on portal entry & exit waypoints
        if (portalNodes.length > 0) {
          const pWarpGeo = new THREE.RingGeometry(0.24, 0.34, 24);
          pWarpGeo.rotateX(-Math.PI / 2);
          const pWarpMat = new THREE.MeshBasicMaterial({
            color: 0xc084fc,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          ghostDisposables.push(pWarpGeo, pWarpMat);
          for (const pn of portalNodes) {
            const ring = new THREE.Mesh(pWarpGeo, pWarpMat);
            ring.renderOrder = 4;
            ring.position.set(pn.x, pn.y + 0.024, pn.z);
            ghostGroup.add(ring);
            animatedGhostBeacons.push(ring);
          }
        }

        // Final endpoint hologram beacon ring + directional chevron (above Goal bullseye ring)
        const lastPt = pts[pts.length - 1];
        const endPos = new THREE.Vector3();
        gridToWorld(lastPt.x, lastPt.y, lastPt.height, level.gridWidth, level.gridHeight, endPos);
        endPos.y += 0.105;

        const beaconColor =
          lastPt.status === 'FAIL'
            ? 0xfb7185
            : ghostPath.success
            ? 0x34d399
            : 0x38bdf8;
        const endRingGeo = new THREE.RingGeometry(0.22, 0.32, 28);
        endRingGeo.rotateX(-Math.PI / 2);
        const endRingMat = new THREE.MeshBasicMaterial({
          color: beaconColor,
          transparent: true,
          opacity: 0.86,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const endFillGeo = new THREE.CircleGeometry(0.22, 24);
        endFillGeo.rotateX(-Math.PI / 2);
        const endFillMat = new THREE.MeshBasicMaterial({
          color: beaconColor,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        ghostDisposables.push(endRingGeo, endRingMat, endFillGeo, endFillMat);

        const endRing = new THREE.Mesh(endRingGeo, endRingMat);
        endRing.renderOrder = 4;
        endRing.position.copy(endPos);
        ghostGroup.add(endRing);
        animatedGhostBeacons.push(endRing);

        const endFill = new THREE.Mesh(endFillGeo, endFillMat);
        endFill.renderOrder = 3;
        endFill.position.copy(endPos);
        ghostGroup.add(endFill);

        if (lastPt.status !== 'FAIL') {
          const endChev = new THREE.Mesh(chevronGeo, chevronMat);
          endChev.renderOrder = 5;
          endChev.position.set(endPos.x, endPos.y + 0.015, endPos.z);
          endChev.rotation.y = DIR_YAW[lastPt.dir];
          ghostGroup.add(endChev);
        }

        if (!ghostPath.success && ghostPath.failureCoord) {
          const fc = ghostPath.failureCoord;
          const failTile = propsRef.current.tiles[fc.y]?.[fc.x];
          const failPos = new THREE.Vector3();
          gridToWorld(
            fc.x,
            fc.y,
            failTile ? failTile.height : 0,
            level.gridWidth,
            level.gridHeight,
            failPos
          );
          const fGeo = new THREE.RingGeometry(0.24, 0.35, 24);
          fGeo.rotateX(-Math.PI / 2);
          const fMat = new THREE.MeshBasicMaterial({
            color: 0xfb7185,
            transparent: true,
            opacity: 0.82,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          ghostDisposables.push(fGeo, fMat);
          const fMesh = new THREE.Mesh(fGeo, fMat);
          fMesh.renderOrder = 5;
          fMesh.position.set(failPos.x, failPos.y + 0.11, failPos.z);
          ghostGroup.add(fMesh);
          animatedGhostBeacons.push(fMesh);
        }
      };

      // Odibot 3D Model Holder + Tactical Tile Frame & Forward Facing Arrow + Gentle Accent Light
      let robotHandles: Odibot3DHandles | null = null;
      const robotAnchor = new THREE.Group();
      scene.add(robotAnchor);
      const robotPointLight = new THREE.PointLight(0x38bdf8, 0.36, 2.2, 2);
      robotPointLight.position.set(0, 0.38, 0);
      robotAnchor.add(robotPointLight);

      const robotTileFrameGeo = trackShared(new THREE.RingGeometry(0.4, 0.445, 4));
      robotTileFrameGeo.rotateX(-Math.PI / 2);
      robotTileFrameGeo.rotateY(Math.PI / 4);
      const robotTileFrameMat = trackShared(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      const robotTileFrame = new THREE.Mesh(robotTileFrameGeo, robotTileFrameMat);
      robotTileFrame.position.y = -0.006;
      robotTileFrame.renderOrder = 4;
      robotAnchor.add(robotTileFrame);

      const robotDirShape = new THREE.Shape();
      robotDirShape.moveTo(0, 0.14);
      robotDirShape.lineTo(0.115, -0.06);
      robotDirShape.lineTo(0, -0.015);
      robotDirShape.lineTo(-0.115, -0.06);
      robotDirShape.closePath();
      const robotDirArrowGeo = trackShared(new THREE.ShapeGeometry(robotDirShape));
      robotDirArrowGeo.rotateX(Math.PI / 2);
      const robotDirArrowMat = trackShared(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        })
      );
      const robotDirArrow = new THREE.Mesh(robotDirArrowGeo, robotDirArrowMat);
      robotDirArrow.position.set(0, -0.004, 0.37);
      robotDirArrow.renderOrder = 5;
      robotAnchor.add(robotDirArrow);

      const rebuildRobot = () => {
        if (robotHandles) {
          robotAnchor.remove(robotHandles.root);
          robotHandles.dispose();
        }
        const skin =
          ROBOT_SKINS.find((s) => s.id === propsRef.current.skinId) || ROBOT_SKINS[0];
        robotHandles = buildOdibot3D(skin, propsRef.current.equippedItems);
        robotPointLight.color.set(skin.visorColor);
        robotTileFrameMat.color.set(skin.visorColor);
        robotDirArrowMat.color.set(skin.visorColor);
        robotAnchor.add(robotHandles.root);
      };

      // 3D Particle Burst System
      const activeParticles: Particle3D[] = [];
      const particleGeo = trackShared(new THREE.OctahedronGeometry(0.065, 0));

      // 3D Impact Shockwave Rings (for wall crash, laser zap, and fall edge rings)
      interface Shockwave3D {
        mesh: THREE.Mesh;
        life: number;
        maxLife: number;
        maxScale: number;
      }
      const activeShockwaves: Shockwave3D[] = [];
      const shockGeo = trackShared(new THREE.RingGeometry(0.14, 0.24, 28));

      const spawnShockwave = (
        x: number,
        y: number,
        z: number,
        colorHex: number,
        dir?: Direction,
        vertical = false
      ) => {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(shockGeo, mat);
        mesh.position.set(x, y, z);
        if (vertical && dir) {
          mesh.rotation.y = dir === 'EAST' || dir === 'WEST' ? Math.PI / 2 : 0;
        } else {
          mesh.rotation.x = -Math.PI / 2;
        }
        mesh.scale.setScalar(0.35);
        mesh.renderOrder = 10;
        particlesGroup.add(mesh);
        activeShockwaves.push({
          mesh,
          life: 0,
          maxLife: 0.42,
          maxScale: vertical ? 2.6 : 3.0,
        });
      };

      const spawnBurst = (x: number, y: number, z: number, colorHex: number, count: number) => {
        for (let i = 0; i < count; i++) {
          if (activeParticles.length > 110) break;
          const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 1,
          });
          const mesh = new THREE.Mesh(particleGeo, mat);
          mesh.position.set(x, y, z);
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.2 + Math.random() * 2.4;
          particlesGroup.add(mesh);
          activeParticles.push({
            mesh,
            vx: Math.cos(ang) * spd,
            vy: 1.5 + Math.random() * 2.5,
            vz: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.4,
            gravity: 5.5,
          });
        }
      };

      const renderOnce = () => {
        if (disposed) return;
        const cur = propsRef.current;
        const ra = robotAnimRef.current;
        gridToWorld(
          ra.gridX,
          ra.gridY,
          ra.gridH,
          cur.level.gridWidth,
          cur.level.gridHeight,
          _tmpVec
        );
        robotAnchor.position.set(_tmpVec.x, _tmpVec.y + 0.04, _tmpVec.z);
        robotAnchor.rotation.y = ra.currentYaw;
        const skin = ROBOT_SKINS.find((s) => s.id === cur.skinId) || ROBOT_SKINS[0];
        robotHandles?.updatePose({
          elapsed: 0,
          dt: 0,
          mood: 'idle',
          visorColor: skin.visorColor,
          isBlinking: false,
          isMoving: false,
          isJumping: false,
          isCelebrating: cur.victoryActive,
          leanAngle: ra.leanAngle,
          squashX: 1,
          squashY: 1,
          jumpArc: 0,
          actionPulse: 0,
        });
        env.update(0, 0);
        controls.update();
        starshipUpdateCutawayRef?.(camera.position, 0, true);
        renderScene();
      };

      let disposed = false;

      // Build initial board, ghost, robot & draw Frame 1 immediately (even if paused behind a guide/briefing modal)
      rebuildBoard();
      rebuildGhost();
      rebuildRobot();

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      renderOnce();

      sceneApiRef.current = {
        ...sceneApiRef.current,
        camera,
        controls,
        rebuildBoard,
        rebuildGhost,
        rebuildRobot,
        renderOnce,
        updateBiome: (zoneId: string, isNeon: boolean) => {
          const biome = getSectorBiome(zoneId);
          env.updateBiome(biome, isNeon);
          if (starshipAccentMatRef) {
            starshipAccentMatRef.color.set(biome.accentHex);
            starshipAccentMatRef.emissive.set(biome.accentHex);
          }
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.setHex(isNeon ? 0x04091a : 0x060f26);
          }
        },
        spawnBurst,
        spawnShockwave,
        computeIdealCamera,
      };

      // Raycasting for tile hover & click
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };
      let lastHoverCheck = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        pointerDownPos = { x: ev.clientX, y: ev.clientY };
      };

      const onPointerMove = (ev: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverCheck < 50) return;
        lastHoverCheck = now;
        updatePointer(ev);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          const { gx, gy } = hitObj.userData as { gx: number; gy: number };
          const tile = propsRef.current.tiles[gy]?.[gx];
          if (tile) {
            gridToWorld(
              gx,
              gy,
              tile.height,
              propsRef.current.level.gridWidth,
              propsRef.current.level.gridHeight,
              _tmpVec
            );
            hoverRing.position.set(_tmpVec.x, _tmpVec.y + 0.055, _tmpVec.z);
            hoverRing.visible = true;
            renderer.domElement.style.cursor = 'pointer';
            const rect = container.getBoundingClientRect();
            propsRef.current.onTileHover?.({
              gx,
              gy,
              clientX: ev.clientX - rect.left,
              clientY: ev.clientY - rect.top,
            });
            return;
          }
        }
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'grab';
        propsRef.current.onTileHover?.(null);
      };

      const onPointerLeave = () => {
        hoverRing.visible = false;
        propsRef.current.onTileHover?.(null);
      };

      const onPointerUp = (ev: PointerEvent) => {
        const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (moved > 8) return;
        updatePointer(ev);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const { gx, gy } = hits[0].object.userData as { gx: number; gy: number };
          const rect = container.getBoundingClientRect();
          propsRef.current.onTileHover?.({
            gx,
            gy,
            clientX: ev.clientX - rect.left,
            clientY: ev.clientY - rect.top,
          });
          propsRef.current.onTileClick?.(gx, gy);
        } else {
          propsRef.current.onTileHover?.(null);
        }
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        propsRef.current.onWebglUnavailable?.();
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);

      // Resize observer
      const handleResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h);
        if (composer) {
          composer.setPixelRatio(pr);
          composer.setSize(w, h);
          bloomPass?.resolution.set(w, h);
        }
        renderOnce();
      };

      const resizeObs =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
      resizeObs?.observe(container);
      window.addEventListener('resize', handleResize);

      // Main 60fps Game Loop with Software-WebGL GPU Fence Guard
      const startTimeMs = performance.now();
      let lastTimeMs = startTimeMs;
      let rafId = 0;
      let timerId = 0;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          timerId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;

        const nowMs = performance.now();
        const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.05);
        lastTimeMs = nowMs;
        const elapsed = (nowMs - startTimeMs) / 1000;
        const cur = propsRef.current;

        if (!cur.isPaused && !document.hidden) {
          // 1. Update Cosmic Sky, Planet, Clouds, Asteroids
          env.update(elapsed, dt);

          // 2. Calm, serene animations for Crystals, Portals, Goal Halos, Shaders, Waving Flag, Hover Ring
          for (const u of animatedTimeUniforms) {
            u.value = elapsed;
          }
          for (const c of animatedCrystals) {
            c.group.position.y = c.baseY + Math.sin(elapsed * 1.6 + c.phase) * 0.055;
            c.group.rotation.y = elapsed * 0.9 + c.phase;
            if (c.orbitRing) {
              c.orbitRing.rotation.z = elapsed * 1.15 + c.phase;
              c.orbitRing.rotation.y = Math.sin(elapsed * 0.9 + c.phase) * 0.28;
            }
          }
          if (hoverRing.visible) {
            const hPulse = 0.98 + Math.sin(elapsed * 2.8) * 0.025;
            hoverRing.scale.set(hPulse, hPulse, 1);
          }
          for (const p of animatedPortals) {
            p.outer.rotation.y += dt * 0.85;
            p.outer.rotation.x = Math.sin(elapsed * 1.1) * 0.07;
            p.inner.rotation.y -= dt * 1.15;
            p.inner.rotation.z += dt * 0.65;
            p.disc.rotation.y = p.outer.rotation.y;
            const pulse = 0.97 + Math.sin(elapsed * 2.2) * 0.03;
            p.disc.scale.setScalar(pulse);
          }
          for (const gHalo of animatedGoalHalos) {
            gHalo.rotation.z += dt * 1.15;
          }
          if (flagMeshRef) {
            const posAttr = flagMeshRef.geometry.attributes.position;
            for (let i = 0; i < posAttr.count; i++) {
              const fx = posAttr.getX(i);
              const waveAmt = Math.max(0, (fx + 0.19) * 0.18);
              posAttr.setZ(i, Math.sin(elapsed * 3.8 - fx * 7) * waveAmt);
            }
            posAttr.needsUpdate = true;
          }
          if (errorHaloRef) {
            const pulse = 1 + Math.sin(elapsed * 5.0) * 0.08;
            errorHaloRef.scale.set(pulse, pulse, 1);
          }
          // Flowing holographic trail UV animation & gentle beacon/laser sheen
          holoRibbonTex.offset.y = (holoRibbonTex.offset.y + dt * 0.85) % 1;
          for (const b of animatedGhostBeacons) {
            const s = 1 + Math.sin(elapsed * 2.6) * 0.05;
            b.scale.set(s, s, 1);
          }
          for (const halo of animatedLaserBeams) {
            const lp = 0.93 + Math.sin(elapsed * 4.5) * 0.08;
            halo.scale.set(lp, 1, lp);
          }

          // 3. Advance Odibot Movement, Turning, Portal Warp & Victory Spin Kinematics
          const ra = robotAnimRef.current;
          if (ra.landingBounce > 0) ra.landingBounce = Math.max(0, ra.landingBounce - dt * 4.5);
          if (ra.actionPulse > 0) ra.actionPulse = Math.max(0, ra.actionPulse - dt * 2.2);
          if (ra.warpProgress < 1) ra.warpProgress = Math.min(1, ra.warpProgress + dt * 3.0);

          ra.blinkTimer -= dt;
          if (ra.blinkTimer <= 0) {
            ra.isBlinking = !ra.isBlinking;
            ra.blinkTimer = ra.isBlinking ? 0.13 : 2.3 + Math.random() * 2.8;
          }

          if (ra.animProgress < 1) {
            const speedMult = cur.isSimulating
              ? Math.max(0.55, Math.min(2.1, cur.simulationSpeed || 1))
              : 1;
            const animSpeed =
              (ra.isJumping ? (cur.isSimulating ? 4.4 : 5.4) : cur.isSimulating ? 5.6 : 7.2) *
              speedMult;
            ra.animProgress = Math.min(1, ra.animProgress + dt * animSpeed);

            const t = ra.animProgress;
            const ease = 1 - Math.pow(1 - t, 3);

            if (ra.isMoving) {
              if (!ra.isTurning) {
                ra.currentYaw = ra.targetYaw;
              }
              if (ra.isJumping) {
                ra.jumpArc = Math.sin(t * Math.PI) * 0.72;
                const stretch = Math.sin(t * Math.PI);
                ra.squashY = 1 + stretch * 0.22;
                ra.squashX = 1 - stretch * 0.1;
                ra.leanAngle = Math.cos(t * Math.PI) * 0.2;
              } else {
                ra.jumpArc = Math.abs(Math.sin(t * Math.PI * 2)) * 0.1;
                ra.squashY = 1 + Math.sin(t * Math.PI * 2) * 0.05;
                ra.squashX = 1 - Math.sin(t * Math.PI * 2) * 0.03;
                ra.leanAngle = Math.sin(t * Math.PI) * 0.15;
              }
            }

            if (ra.isTurning) {
              ra.currentYaw = ra.fromYaw + (ra.targetYaw - ra.fromYaw) * ease;
              const turnDelta = ra.targetYaw - ra.fromYaw;
              if (!ra.isMoving) {
                ra.leanAngle = Math.sin(t * Math.PI) * Math.sign(turnDelta || 1) * 0.15;
              }
            }

            if (ra.animProgress >= 1) {
              if (ra.isJumping) {
                ra.landingBounce = 1;
                gridToWorld(
                  ra.gridX,
                  ra.gridY,
                  ra.gridH,
                  cur.level.gridWidth,
                  cur.level.gridHeight,
                  _tmpVec
                );
                spawnBurst(_tmpVec.x, _tmpVec.y + 0.08, _tmpVec.z, 0x38bdf8, 4);
              } else if (ra.isMoving) {
                ra.landingBounce = 0.4;
              }
              ra.isMoving = false;
              ra.isJumping = false;
              ra.isTurning = false;
              ra.currentYaw = ra.targetYaw;
              ra.jumpArc = 0;
              ra.squashX = 1;
              ra.squashY = 1;
              ra.leanAngle = 0;
            }
          }

          const t = ra.animProgress;
          const ease = 1 - Math.pow(1 - t, 3);
          const curGX = ra.fromX + (ra.gridX - ra.fromX) * ease;
          const curGY = ra.fromY + (ra.gridY - ra.fromY) * ease;
          const curGH = ra.fromH + (ra.gridH - ra.fromH) * ease;
          gridToWorld(
            curGX,
            curGY,
            curGH,
            cur.level.gridWidth,
            cur.level.gridHeight,
            _tmpVec
          );
          robotAnchor.position.set(_tmpVec.x, _tmpVec.y + 0.04, _tmpVec.z);

          // Advance Fall / Wall Crash / Zap Physics
          const imp = robotImpactRef.current;
          let extraLocalX = 0;
          let extraLocalY = 0;
          let extraLocalZ = 0;
          let extraRotX = 0;
          let extraRotY = 0;
          let extraRotZ = 0;
          let impactScale = 1;
          let impactSquashX = 1;
          let impactSquashY = 1;
          let hideGroundGuides = false;

          if (imp.shake > 0) {
            imp.shake = Math.max(0, imp.shake - dt * 1.15);
          }

          if (imp.type === 'FALL') {
            imp.t += dt;
            hideGroundGuides = !imp.recover || imp.t < 0.78;
            if (imp.recover) {
              // Manual off-track slip: dip downward & tumble briefly, then emergency thruster boost back!
              const totalDur = 0.96;
              if (imp.t < 0.46) {
                const p = imp.t / 0.46;
                const slip = p * 0.44;
                extraLocalZ = slip;
                extraLocalY = -1.55 * p * p;
                extraRotX = p * 1.45;
                extraRotZ = Math.sin(p * Math.PI * 2.2) * 0.55;
                impactScale = 1 - p * 0.14;
                imp.trailCooldown -= dt;
                if (imp.trailCooldown <= 0) {
                  imp.trailCooldown = 0.09;
                  const dv = DIR_WORLD_VEC[imp.dir];
                  spawnBurst(
                    _tmpVec.x + dv.dx * slip,
                    _tmpVec.y + 0.25 + extraLocalY,
                    _tmpVec.z + dv.dz * slip,
                    0xfbbf24,
                    3
                  );
                }
              } else if (imp.t < totalDur) {
                if (!imp.recoverBurstFired) {
                  imp.recoverBurstFired = true;
                  const dv = DIR_WORLD_VEC[imp.dir];
                  spawnBurst(_tmpVec.x + dv.dx * 0.42, _tmpVec.y - 1.15, _tmpVec.z + dv.dz * 0.42, 0x22d3ee, 14);
                  spawnShockwave(_tmpVec.x + dv.dx * 0.42, _tmpVec.y - 1.0, _tmpVec.z + dv.dz * 0.42, 0x22d3ee);
                }
                const p = (imp.t - 0.46) / (totalDur - 0.46);
                const easeOut = 1 - Math.pow(1 - p, 3);
                extraLocalZ = 0.44 * (1 - easeOut);
                extraLocalY = -1.55 * (1 - easeOut) + Math.sin(p * Math.PI) * 0.28;
                extraRotX = 1.45 * (1 - easeOut);
                extraRotZ = Math.sin((1 - p) * Math.PI * 2) * 0.22 * (1 - p);
                impactScale = 0.86 + 0.14 * easeOut;
              } else {
                imp.type = 'NONE';
                imp.t = 0;
              }
            } else {
              // Automated simulation FALLEN: dramatic tumble plunge into the abyss!
              const ft = Math.min(imp.t, 1.55);
              extraLocalY = -3.9 * ft * ft;
              extraRotX = ft * 4.8;
              extraRotZ = ft * 3.4;
              extraRotY = ft * 2.9;
              impactScale = Math.max(0.06, 1 - ft * 0.56);
              if (imp.t < 1.1) {
                imp.trailCooldown -= dt;
                if (imp.trailCooldown <= 0) {
                  imp.trailCooldown = 0.085;
                  spawnBurst(
                    _tmpVec.x,
                    Math.max(_tmpVec.y - 4.2, _tmpVec.y + 0.35 + extraLocalY),
                    _tmpVec.z,
                    ft < 0.45 ? 0xfbbf24 : 0x38bdf8,
                    3
                  );
                }
              }
            }
          } else if (imp.type === 'CRASH' || imp.type === 'ZAP') {
            imp.t += dt;
            const totalDur = imp.type === 'ZAP' ? 0.68 : 0.62;
            const isZap = imp.type === 'ZAP';
            if (imp.t < 0.1) {
              // Lunge forward sharply into the wall / laser
              const p = imp.t / 0.1;
              extraLocalZ = p * 0.34;
              extraRotX = p * 0.24;
            } else if (imp.t < 0.19) {
              // Impact crunch squash!
              if (!imp.sparkFired) {
                imp.sparkFired = true;
                const dv = DIR_WORLD_VEC[imp.dir];
                const ix = _tmpVec.x + dv.dx * 0.42;
                const iy = _tmpVec.y + 0.44;
                const iz = _tmpVec.z + dv.dz * 0.42;
                spawnBurst(ix, iy, iz, isZap ? 0xf43f5e : 0xfb923c, isZap ? 20 : 16);
                spawnBurst(ix, iy, iz, isZap ? 0xfef08a : 0xfde047, 8);
                spawnShockwave(ix, iy, iz, isZap ? 0xf43f5e : 0xfb923c, imp.dir, true);
              }
              const p = (imp.t - 0.1) / 0.09;
              extraLocalZ = 0.34 - p * 0.05;
              impactSquashX = 1 + 0.26 * (1 - p * 0.3);
              impactSquashY = 1 - 0.26 * (1 - p * 0.3);
              extraRotX = 0.24 - p * 0.42;
            } else if (imp.t < totalDur) {
              // Recoil bounce + dizzy wobble settle
              const p = (imp.t - 0.19) / (totalDur - 0.19);
              const decay = Math.pow(1 - p, 1.5);
              extraLocalZ = -0.15 * Math.sin(p * Math.PI) * decay;
              extraLocalY = Math.sin(p * Math.PI) * 0.22 * decay;
              extraRotX = -0.24 * decay;
              extraRotZ = Math.sin(p * Math.PI * 3.8) * 0.32 * decay;
              if (isZap && p < 0.55) {
                extraLocalX = Math.sin(imp.t * 78) * 0.055 * (1 - p);
              }
              impactSquashX = 1 + Math.sin(p * Math.PI * 2) * 0.08 * decay;
              impactSquashY = 1 - Math.sin(p * Math.PI * 2) * 0.08 * decay;
            } else {
              imp.type = 'NONE';
              imp.t = 0;
            }
          }

          robotTileFrame.visible = !hideGroundGuides;
          robotDirArrow.visible = !hideGroundGuides;

          const warpSpiral = ra.warpProgress < 1 ? (1 - ra.warpProgress) * Math.PI * 2 : 0;
          const victorySpin = cur.victoryActive ? Math.sin(elapsed * 2.2) * 0.38 : 0;
          robotAnchor.rotation.y = ra.currentYaw + warpSpiral + victorySpin;

          const skin = ROBOT_SKINS.find((s) => s.id === cur.skinId) || ROBOT_SKINS[0];
          const bounceSquash =
            ra.landingBounce > 0 ? Math.sin(ra.landingBounce * Math.PI) * 0.16 : 0;
          const warpEase =
            ra.warpProgress < 1
              ? 0.2 + 0.8 * (1 - Math.pow(1 - ra.warpProgress, 3))
              : 1;

          robotPointLight.intensity =
            imp.type === 'FALL' && !imp.recover
              ? Math.max(0.05, 0.34 * impactScale)
              : imp.type === 'CRASH' || imp.type === 'ZAP'
              ? 0.72
              : 0.34 + ra.jumpArc * 0.2 + ra.actionPulse * 0.28 + (cur.victoryActive ? 0.14 : 0);

          let visorMood: VisorMood = 'idle';
          if (cur.victoryActive || cur.isGreetingVoice) visorMood = 'celebrating';
          else if (
            imp.type !== 'NONE' ||
            cur.impactEvent ||
            cur.errorTile ||
            (cur.batteryLevel !== null && cur.batteryLevel !== undefined && cur.batteryLevel <= 1)
          )
            visorMood = 'shocked';
          else if (cur.isThinking) visorMood = 'thinking';
          else if (ra.isJumping) visorMood = 'excited';
          else if (ra.isMoving) visorMood = 'happy';

          if (robotHandles) {
            robotHandles.root.position.set(extraLocalX, extraLocalY, extraLocalZ);
            robotHandles.root.rotation.set(extraRotX, extraRotY, extraRotZ);
            robotHandles.root.visible = !(imp.type === 'FALL' && !imp.recover && imp.t > 1.38);
          }

          robotHandles?.updatePose({
            elapsed,
            dt,
            mood: visorMood,
            visorColor: skin.visorColor,
            isBlinking: ra.isBlinking && imp.type === 'NONE',
            isMoving: ra.isMoving && imp.type === 'NONE',
            isJumping: ra.isJumping && imp.type === 'NONE',
            isCelebrating: cur.victoryActive && imp.type === 'NONE',
            leanAngle: ra.leanAngle,
            squashX: (ra.squashX + bounceSquash * 0.85) * impactSquashX,
            squashY: (ra.squashY - bounceSquash) * impactSquashY,
            jumpArc: ra.jumpArc,
            actionPulse: ra.actionPulse,
            warpScale: warpEase * impactScale,
          });

          // 4. Update 3D Particle Bursts & Shockwave Rings
          for (let i = activeParticles.length - 1; i >= 0; i--) {
            const p = activeParticles[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
              particlesGroup.remove(p.mesh);
              (p.mesh.material as THREE.Material).dispose();
              activeParticles.splice(i, 1);
              continue;
            }
            p.vy -= p.gravity * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.mesh.rotation.x += dt * 6;
            p.mesh.rotation.y += dt * 6;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            (p.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
            p.mesh.scale.setScalar(alpha);
          }

          for (let i = activeShockwaves.length - 1; i >= 0; i--) {
            const sw = activeShockwaves[i];
            sw.life += dt;
            if (sw.life >= sw.maxLife) {
              particlesGroup.remove(sw.mesh);
              (sw.mesh.material as THREE.Material).dispose();
              activeShockwaves.splice(i, 1);
              continue;
            }
            const sp = sw.life / sw.maxLife;
            const sEase = 1 - Math.pow(1 - sp, 3);
            sw.mesh.scale.setScalar(0.35 + sEase * sw.maxScale);
            (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - sp) * 0.92;
          }

          // 5. Restore previous zero-drift camera shake before damping / OrbitControls update
          camera.position.sub(_prevShakeOffset);
          _prevShakeOffset.set(0, 0, 0);

          // Smooth Camera Commands or Follow-Robot Tracking
          if (camCommandRef.current.active) {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              camCommandRef.current.targetPos.x,
              lambda,
              dt
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              camCommandRef.current.targetPos.y,
              lambda,
              dt
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              camCommandRef.current.targetPos.z,
              lambda,
              dt
            );
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              camCommandRef.current.targetLook.x,
              lambda,
              dt
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              camCommandRef.current.targetLook.y,
              lambda,
              dt
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              camCommandRef.current.targetLook.z,
              lambda,
              dt
            );
            if (
              camera.position.distanceTo(camCommandRef.current.targetPos) < 0.04 &&
              controls.target.distanceTo(camCommandRef.current.targetLook) < 0.04
            ) {
              camCommandRef.current.active = false;
            }
          } else if (cur.followRobot) {
            _tmpCamOffset.subVectors(camera.position, controls.target);
            const targetY = robotAnchor.position.y + 0.35;
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              robotAnchor.position.x,
              5.5,
              dt
            );
            controls.target.y = THREE.MathUtils.damp(controls.target.y, targetY, 5.5, dt);
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              robotAnchor.position.z,
              5.5,
              dt
            );
            camera.position.copy(controls.target).add(_tmpCamOffset);
          }

          controls.update();
          starshipUpdateCutawayRef?.(camera.position, dt, false);

          // Apply zero-drift damped camera shake during fall / wall crash / zap
          const shakeAmt = robotImpactRef.current.shake;
          if (shakeAmt > 0.004) {
            _prevShakeOffset.set(
              (Math.random() - 0.5) * shakeAmt * 0.72,
              (Math.random() - 0.5) * shakeAmt * 0.58,
              (Math.random() - 0.5) * shakeAmt * 0.72
            );
            camera.position.add(_prevShakeOffset);
          }

          renderScene();
        }

        if (isSoftwareGl) afterDraw(tick);
        else rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        resizeObs?.disconnect();
        window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        controls.dispose();
        boardDisposables.forEach((d) => d.dispose());
        ghostDisposables.forEach((d) => d.dispose());
        sharedDisposables.forEach((d) => d.dispose());
        activeParticles.forEach((p) => (p.mesh.material as THREE.Material).dispose());
        activeShockwaves.forEach((sw) => (sw.mesh.material as THREE.Material).dispose());
        robotHandles?.dispose();
        env.dispose();
        composerRT?.dispose();
        composer?.dispose();
        bloomPass?.dispose();
        smaaPass?.dispose();
        outputPass?.dispose();
        envTex?.dispose();
        renderer.dispose();
      };
    }, []);

    // Rebuild 3D island whenever tiles, level, colorblindMode, or errorTile changes
    useEffect(() => {
      sceneApiRef.current.rebuildBoard?.();
      sceneApiRef.current.renderOnce?.();
    }, [props.level, props.tiles, props.colorblindMode, props.errorTile]);

    // Reset camera smoothly when changing levels
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api.camera || !api.controls || !api.computeIdealCamera) return;
      api.azimuthStep = 0;
      const { pos, look } = api.computeIdealCamera(0);
      api.camera.position.copy(pos);
      api.controls.target.copy(look);
      api.controls.update();
      camCommandRef.current.active = false;
      api.renderOnce?.();
    }, [props.level.id]);

    // Rebuild ghost hologram preview
    useEffect(() => {
      sceneApiRef.current.rebuildGhost?.();
      sceneApiRef.current.renderOnce?.();
    }, [props.ghostPath, props.showGhostPath, props.level.id, props.isSimulating, props.victoryActive]);

    // Rebuild 3D Odibot on skin / shop gear change
    useEffect(() => {
      sceneApiRef.current.rebuildRobot?.();
      sceneApiRef.current.renderOnce?.();
    }, [props.skinId, props.equippedItems]);

    // Sync sector biome and UI theme changes into 3D environment
    useEffect(() => {
      sceneApiRef.current.updateBiome?.(props.level.zoneId, props.uiTheme === 'neon');
      sceneApiRef.current.renderOnce?.();
    }, [props.level.zoneId, props.uiTheme]);

    // Sync robot state changes to 3D kinematics + burst particles
    useEffect(() => {
      const prev = prevRobotPropRef.current;
      const curr = props.robotState;
      prevRobotPropRef.current = curr;
      const ra = robotAnimRef.current;

      if (props.activeAction === 'RESET') {
        ra.fromX = curr.x;
        ra.fromY = curr.y;
        ra.fromH = curr.height;
        ra.gridX = curr.x;
        ra.gridY = curr.y;
        ra.gridH = curr.height;
        ra.dir = curr.dir;
        ra.currentYaw = DIR_YAW[curr.dir];
        ra.targetYaw = DIR_YAW[curr.dir];
        ra.animProgress = 1;
        ra.isMoving = false;
        ra.isJumping = false;
        ra.isTurning = false;
        ra.jumpArc = 0;
        ra.squashX = 1;
        ra.squashY = 1;
        ra.leanAngle = 0;
        ra.actionPulse = 0;
        ra.warpProgress = 1;
        const imp = robotImpactRef.current;
        imp.type = 'NONE';
        imp.t = 0;
        imp.shake = 0;
        imp.sparkFired = false;
        imp.recoverBurstFired = false;
        return;
      }

      const prevEase = 1 - Math.pow(1 - ra.animProgress, 3);
      const liveX = ra.fromX + (ra.gridX - ra.fromX) * prevEase;
      const liveY = ra.fromY + (ra.gridY - ra.fromY) * prevEase;
      const liveH = ra.fromH + (ra.gridH - ra.fromH) * prevEase;

      if (prev.dir !== curr.dir || ra.dir !== curr.dir) {
        ra.dir = curr.dir;
        ra.isTurning = true;
        ra.fromYaw = ra.currentYaw;
        let diff = DIR_YAW[curr.dir] - (ra.currentYaw % (Math.PI * 2));
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        ra.targetYaw = ra.currentYaw + diff;
        ra.animProgress = 0;
      }

      if (
        prev.x !== curr.x ||
        prev.y !== curr.y ||
        prev.height !== curr.height ||
        ra.gridX !== curr.x ||
        ra.gridY !== curr.y ||
        ra.gridH !== curr.height
      ) {
        const manhattanDist = Math.abs(curr.x - prev.x) + Math.abs(curr.y - prev.y);
        const isPortalWarp = manhattanDist > 1.5;

        if (isPortalWarp) {
          // Teleport cleanly with energetic portal pop-in spiral
          ra.fromX = curr.x;
          ra.fromY = curr.y;
          ra.fromH = curr.height;
          ra.gridX = curr.x;
          ra.gridY = curr.y;
          ra.gridH = curr.height;
          ra.isMoving = false;
          ra.isJumping = false;
          ra.animProgress = 1;
          ra.actionPulse = 1;
          ra.warpProgress = 0;
        } else {
          ra.fromX = liveX;
          ra.fromY = liveY;
          ra.fromH = liveH;
          ra.gridX = curr.x;
          ra.gridY = curr.y;
          ra.gridH = curr.height;
          ra.isMoving = true;
          ra.isJumping = props.activeAction === 'JUMP';
          ra.animProgress = 0;
        }

        gridToWorld(
          curr.x,
          curr.y,
          curr.height,
          props.level.gridWidth,
          props.level.gridHeight,
          _tmpVec
        );
        sceneApiRef.current.spawnBurst?.(
          _tmpVec.x,
          _tmpVec.y + 0.2,
          _tmpVec.z,
          isPortalWarp ? 0xa855f7 : ra.isJumping ? 0xfacc15 : 0x22d3ee,
          isPortalWarp ? 18 : ra.isJumping ? 12 : 6
        );
      }

      if (props.activeAction === 'COLLECT') {
        ra.actionPulse = 1;
        gridToWorld(
          curr.x,
          curr.y,
          curr.height,
          props.level.gridWidth,
          props.level.gridHeight,
          _tmpVec
        );
        sceneApiRef.current.spawnBurst?.(_tmpVec.x, _tmpVec.y + 0.55, _tmpVec.z, 0x38bdf8, 18);
      }
    }, [props.robotState, props.activeAction, props.level.gridWidth, props.level.gridHeight]);

    // Trigger dramatic 3D Fall / Wall Crash / Zap impact animation
    useEffect(() => {
      const evt = props.impactEvent;
      const imp = robotImpactRef.current;
      if (!evt) {
        if (imp.type !== 'NONE') {
          imp.type = 'NONE';
          imp.t = 0;
          imp.shake = 0;
          imp.sparkFired = false;
          imp.recoverBurstFired = false;
        }
        return;
      }
      if (evt.tick === imp.lastTick) return;
      imp.lastTick = evt.tick;
      imp.type = evt.type;
      imp.t = 0;
      imp.dir = evt.dir;
      imp.recover = Boolean(evt.recover);
      imp.trailCooldown = 0;
      imp.sparkFired = false;
      imp.recoverBurstFired = false;
      imp.shake = evt.type === 'ZAP' ? 0.3 : evt.type === 'FALL' ? 0.22 : 0.26;

      if (evt.type === 'FALL') {
        gridToWorld(
          props.robotState.x,
          props.robotState.y,
          props.robotState.height,
          props.level.gridWidth,
          props.level.gridHeight,
          _tmpVec
        );
        sceneApiRef.current.spawnBurst?.(_tmpVec.x, _tmpVec.y + 0.3, _tmpVec.z, 0xfbbf24, 10);
        sceneApiRef.current.spawnShockwave?.(_tmpVec.x, _tmpVec.y + 0.08, _tmpVec.z, 0xfbbf24);
      }
    }, [
      props.impactEvent,
      props.robotState.x,
      props.robotState.y,
      props.robotState.height,
      props.level.gridWidth,
      props.level.gridHeight,
    ]);

    // Trigger celebratory fireworks burst on victory
    useEffect(() => {
      if (!props.victoryActive) return;
      gridToWorld(
        props.robotState.x,
        props.robotState.y,
        props.robotState.height,
        props.level.gridWidth,
        props.level.gridHeight,
        _tmpVec
      );
      sceneApiRef.current.spawnBurst?.(_tmpVec.x, _tmpVec.y + 1.0, _tmpVec.z, 0xfacc15, 24);
      sceneApiRef.current.spawnBurst?.(_tmpVec.x - 0.6, _tmpVec.y + 1.2, _tmpVec.z, 0x22d3ee, 18);
      sceneApiRef.current.spawnBurst?.(_tmpVec.x + 0.6, _tmpVec.y + 1.2, _tmpVec.z, 0xf472b6, 18);
    }, [props.victoryActive, props.robotState, props.level.gridWidth, props.level.gridHeight]);

    return <div ref={mountRef} className="w-full h-full touch-none select-none" />;
  }
);

ThreeArenaCanvas.displayName = 'ThreeArenaCanvas';
