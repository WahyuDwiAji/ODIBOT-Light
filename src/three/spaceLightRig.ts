import * as THREE from 'three';

/**
 * Generates an HDR PMREM environment texture from a custom cosmic/studio light-rig scene.
 * Replaces flat gray RoomEnvironment reflections with realistic HDR solar key lobes,
 * cool cyan orbital rim strips, and deep cosmic gradients.
 */
export function createSpaceHdriEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  // 1. Deep Cosmic Gradient Sky Shell
  const skyGeo = new THREE.SphereGeometry(20, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 nadir = vec3(0.02, 0.04, 0.09);
        vec3 horizon = vec3(0.06, 0.14, 0.30);
        vec3 zenith = vec3(0.02, 0.05, 0.14);
        vec3 col = mix(nadir, horizon, smoothstep(0.2, 0.52, h));
        col = mix(col, zenith, smoothstep(0.52, 0.95, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  disposables.push(skyGeo, skyMat);

  const addHdrPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    r: number,
    g: number,
    b: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(r, g, b),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // 2. Balanced Solar Key Softbox aligned with main keyLight (7, 13, 8)
  addHdrPanel(6.5, 6.5, [7, 13, 8], 2.35, 2.1, 1.75);
  // Soft secondary solar specular strip for curved visor & bevel highlights
  addHdrPanel(10.0, 2.2, [9, 6, 4], 1.25, 1.18, 1.05);

  // 3. Cool Cyan Orbital Rim Softbox (-9, 6, -10)
  addHdrPanel(9.0, 4.0, [-9, 6, -10], 0.55, 1.45, 2.15);

  // 4. Soft Indigo/Sky Fill Panel (-6, 5, 8)
  addHdrPanel(8.0, 4.5, [-6, 5, 8], 0.55, 0.85, 1.55);

  // 5. Subtle Lower Orbital Bounce Strip
  addHdrPanel(12.0, 12.0, [0, -10, 0], 0.2, 0.36, 0.65);

  const envRT = pmremGenerator.fromScene(envScene, 0.035);
  disposables.forEach((d) => d.dispose());
  pmremGenerator.dispose();

  return envRT.texture;
}
