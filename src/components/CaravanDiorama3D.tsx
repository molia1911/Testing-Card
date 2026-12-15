// [ARCHIVED] Three.js 3D Caravan Diorama — preserved intact for future reference; active UI uses CaravanDiorama25D.tsx.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CaravanSchematicSvg } from './GameVisuals';
import { WeatherType } from '../engine/types';
import { createCaravanTextures } from './caravan3dTextures';
import {
  buildCampAndEnvironment,
  buildCommandWagon,
  buildForgeWagon,
  buildInfirmaryWagon,
  buildWheelFactory,
  BuildContext,
  ExplodablePart,
  MaterialPalette,
} from './caravan3dBuilders';
import { ChevronDown, ChevronUp, Maximize2, X } from 'lucide-react';

export interface CaravanDioramaProps {
  hull: number;
  maxHull: number;
  wagonsLevel: number;
  forgeLevel: number;
  infirmaryLevel: number;
  hour?: number;
  weather?: WeatherType;
  nodeName?: string;
  nodeBackdrop?: string;
  compact?: boolean;
  paused?: boolean;
  onExpand?: () => void;
}

type CameraPreset = 'overview' | 'forge' | 'infirmary' | 'command';
type RenderStyle = 'pbr' | 'exploded' | 'wireframe';
type LightingMode = 'auto' | 'campfire' | 'dusk' | 'day';

const _vecTarget = new THREE.Vector3();
const _vecCam = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function CaravanDioramaViewport({
  hull,
  maxHull,
  wagonsLevel,
  forgeLevel,
  infirmaryLevel,
  hour = 20,
  weather = '冷雾',
  nodeBackdrop,
  compact = false,
  preset = 'overview',
  renderStyle = 'pbr',
  lightingMode = 'auto',
  onUserInteract,
}: CaravanDioramaProps & {
  preset?: CameraPreset;
  renderStyle?: RenderStyle;
  lightingMode?: LightingMode;
  onUserInteract?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const cycloramaRef = useRef<{
    mat: THREE.MeshBasicMaterial | null;
    tex: THREE.Texture | null;
    maxAniso: number;
    alive: boolean;
  }>({ mat: null, tex: null, maxAniso: 1, alive: false });

  const stateRef = useRef({
    preset,
    renderStyle,
    lightingMode,
    hour,
    weather,
    presetDirty: true,
    onUserInteract,
  });

  useEffect(() => {
    const prevPreset = stateRef.current.preset;
    stateRef.current.preset = preset;
    stateRef.current.renderStyle = renderStyle;
    stateRef.current.lightingMode = lightingMode;
    stateRef.current.hour = hour;
    stateRef.current.weather = weather;
    stateRef.current.onUserInteract = onUserInteract;
    if (prevPreset !== preset) {
      stateRef.current.presetDirty = true;
    }
  }, [preset, renderStyle, lightingMode, hour, weather, onUserInteract]);

  // Dynamically update the 360° painted oil cyclorama whenever the node changes
  useEffect(() => {
    const cyc = cycloramaRef.current;
    if (!cyc.alive || !cyc.mat || !nodeBackdrop) return;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      nodeBackdrop,
      (tex) => {
        if (cancelled || !cyc.alive || !cyc.mat) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(2, 1);
        tex.anisotropy = cyc.maxAniso;
        if (cyc.tex) cyc.tex.dispose();
        cyc.tex = tex;
        cyc.mat.map = tex;
        cyc.mat.needsUpdate = true;
      },
      undefined,
      () => {
        // Ignore image load errors gracefully; dark horizon fog backdrop remains
      }
    );
    return () => {
      cancelled = true;
    };
  }, [nodeBackdrop]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(120, Math.floor(rect.width));
    const initH = Math.max(120, Math.floor(rect.height));
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0b0e');
    scene.fog = new THREE.FogExp2('#0c0b0e', 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(compact ? 36 : 35, initW / initH, 0.1, 80);
    camera.position.set(6.7, 4.15, 7.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = !compact;
    controls.minDistance = 3.0;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minPolarAngle = 0.22;
    controls.target.set(0, 0.85, 0.15);
    controls.addEventListener('start', () => {
      stateRef.current.presetDirty = false;
      stateRef.current.onUserInteract?.();
    });

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const texSet = createCaravanTextures(maxAniso);

    // Painted Frontier Location Panoramic Cyclorama
    const cycloramaMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x9b9286,
        side: THREE.BackSide,
        fog: true,
      })
    );
    const cyclorama = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(18.2, 18.2, 11.2, 48, 1, true)),
      cycloramaMat
    );
    cyclorama.position.y = 4.1;
    scene.add(cyclorama);

    cycloramaRef.current = {
      mat: cycloramaMat,
      tex: null,
      maxAniso,
      alive: true,
    };

    if (nodeBackdrop) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      loader.load(
        nodeBackdrop,
        (tex) => {
          if (!cycloramaRef.current.alive) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.MirroredRepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.repeat.set(2, 1);
          tex.anisotropy = maxAniso;
          cycloramaRef.current.tex = tex;
          cycloramaMat.map = tex;
          cycloramaMat.needsUpdate = true;
        },
        undefined,
        () => {
          // Graceful fallback if texture fails
        }
      );
    }

    // Calibrated Multi-Finish PBR Materials
    const mats: MaterialPalette = {
      oak: trackMat(
        new THREE.MeshStandardMaterial({
          map: texSet.woodAlbedo,
          bumpMap: texSet.woodBump,
          bumpScale: 0.025,
          color: 0x9b795c,
          roughness: 0.82,
          metalness: 0.04,
        })
      ),
      darkTimber: trackMat(
        new THREE.MeshStandardMaterial({
          map: texSet.woodAlbedo,
          bumpMap: texSet.woodBump,
          bumpScale: 0.028,
          color: 0x564133,
          roughness: 0.88,
          metalness: 0.05,
        })
      ),
      wroughtIron: trackMat(
        new THREE.MeshStandardMaterial({
          bumpMap: texSet.ironBump,
          bumpScale: 0.018,
          color: 0x35373e,
          roughness: 0.34,
          metalness: 0.88,
        })
      ),
      agedBrass: trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xcfa055,
          roughness: 0.2,
          metalness: 0.94,
          clearcoat: 0.35,
          anisotropy: 0.55,
        })
      ),
      canvasCloth: trackMat(
        new THREE.MeshPhysicalMaterial({
          map: texSet.canvasAlbedo,
          bumpMap: texSet.canvasBump,
          bumpScale: 0.022,
          color: 0xc2b59e,
          roughness: 0.94,
          metalness: 0.02,
          sheen: 0.55,
          sheenColor: new THREE.Color('#e2d7c2'),
          side: THREE.DoubleSide,
        })
      ),
      leather: trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x4b2f21,
          roughness: 0.62,
          metalness: 0.08,
        })
      ),
      crimsonCloth: trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x8e3332,
          roughness: 0.86,
          metalness: 0.04,
          sheen: 0.5,
          sheenColor: new THREE.Color('#c76662'),
          side: THREE.DoubleSide,
        })
      ),
      stone: trackMat(
        new THREE.MeshStandardMaterial({
          map: texSet.stoneAlbedo,
          bumpMap: texSet.stoneBump,
          bumpScale: 0.035,
          color: 0x6b656b,
          roughness: 0.95,
          metalness: 0.04,
        })
      ),
      ember: trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff8330,
          emissive: 0xff5a18,
          emissiveIntensity: 2.35,
          roughness: 0.38,
        })
      ),
      lanternGlass: trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffe4a3,
          emissive: 0xffb347,
          emissiveIntensity: 1.9,
          roughness: 0.15,
        })
      ),
      potionAmber: trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xe69535,
          emissive: 0x5c3008,
          emissiveIntensity: 0.5,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 1.0,
        })
      ),
      potionEmerald: trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x4ca674,
          emissive: 0x124028,
          emissiveIntensity: 0.55,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 1.0,
        })
      ),
      contactShadow: trackMat(
        new THREE.MeshBasicMaterial({
          map: texSet.shadowDisc,
          transparent: true,
          depthWrite: false,
          opacity: 0.62,
        })
      ),
    };

    const groundMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: texSet.roadAlbedo,
        bumpMap: texSet.roadBump,
        bumpScale: 0.04,
        roughness: 0.94,
        metalness: 0.03,
      })
    );

    const pbrMeshes: Array<{ mesh: THREE.Mesh; baseMat: THREE.Material }> = [];
    const wireMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xc89b54,
        wireframe: true,
        transparent: true,
        opacity: 0.72,
      })
    );

    const makeMesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      castShadow = true,
      receiveShadow = true
    ): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      pbrMeshes.push({ mesh: m, baseMat: mat });
      return m;
    };

    const explodables: ExplodablePart[] = [];
    const registerExplode = (mesh: THREE.Object3D, ox: number, oy: number, oz: number) => {
      explodables.push({
        mesh,
        basePos: mesh.position.clone(),
        explodeOffset: new THREE.Vector3(ox, oy, oz),
      });
    };

    const lanternPivots: THREE.Group[] = [];
    const rivetMatrices: THREE.Matrix4[] = [];
    const ctx: BuildContext = {
      trackGeo,
      makeMesh,
      registerExplode,
      mats,
      lanternPivots,
      rivetMatrices,
      addRivet: (worldPos, scale = 1) => {
        const m = new THREE.Matrix4().makeTranslation(worldPos.x, worldPos.y, worldPos.z);
        if (scale !== 1) m.scale(new THREE.Vector3(scale, scale, scale));
        rivetMatrices.push(m);
      },
    };

    // Ground Disc
    const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(18, 56)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build Three High-Detail Caravan Wagons + Camp Props
    const wheelBuilder = buildWheelFactory(ctx);
    scene.add(buildForgeWagon(ctx, wheelBuilder, forgeLevel));
    scene.add(buildInfirmaryWagon(ctx, wheelBuilder, infirmaryLevel));
    scene.add(
      buildCommandWagon(ctx, wheelBuilder, wagonsLevel, hull / Math.max(1, maxHull))
    );
    buildCampAndEnvironment(ctx, scene);

    // Instanced Roadside Pebbles for Organic Grounding
    const pebbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.06, 0));
    const pebbleCount = 42;
    const pebbles = new THREE.InstancedMesh(pebbleGeo, mats.stone, pebbleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pebbleCount; i++) {
      const ang = (i / pebbleCount) * Math.PI * 2 + (i % 3) * 0.4;
      const rad = 3.1 + ((i * 19) % 7) * 0.72;
      dummy.position.set(Math.cos(ang) * rad * 1.35, 0.025, Math.sin(ang) * rad * 0.72);
      dummy.rotation.set(i, i * 0.7, i * 0.3);
      const s = 0.65 + (i % 5) * 0.22;
      dummy.scale.set(s * 1.2, s * 0.65, s);
      dummy.updateMatrix();
      pebbles.setMatrixAt(i, dummy.matrix);
    }
    pebbles.instanceMatrix.needsUpdate = true;
    pebbles.computeBoundingSphere();
    pebbles.receiveShadow = true;
    scene.add(pebbles);

    // Rising Campfire & Forge Chimney Ember Particles (zero-GC pre-allocated Float32Array)
    const emberCount = 44;
    const emberPos = new Float32Array(emberCount * 3);
    const emberLife = new Float32Array(emberCount);
    const resetEmber = (idx: number, randomProgress = false) => {
      const isForge = idx % 2 === 0;
      const ox = isForge ? -4.01 : 0.45;
      const oy = isForge ? 2.95 : 0.25;
      const oz = isForge ? 0.0 : 2.45;
      const life = randomProgress ? Math.random() : 0;
      emberLife[idx] = life;
      emberPos[idx * 3] = ox + (Math.sin(idx * 17.3) * 0.12);
      emberPos[idx * 3 + 1] = oy + life * 1.45;
      emberPos[idx * 3 + 2] = oz + (Math.cos(idx * 23.1) * 0.12);
    };
    for (let i = 0; i < emberCount; i++) resetEmber(i, true);

    const emberGeo = trackGeo(new THREE.BufferGeometry());
    const emberAttr = new THREE.BufferAttribute(emberPos, 3);
    emberGeo.setAttribute('position', emberAttr);
    const emberPtsMat = trackMat(
      new THREE.PointsMaterial({
        map: texSet.emberSprite,
        size: 0.15,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        color: 0xffaa55,
      })
    );
    const emberPoints = new THREE.Points(emberGeo, emberPtsMat);
    emberPoints.frustumCulled = false;
    scene.add(emberPoints);

    // 3-Point + Campfire + Forge Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#7890b3', '#291e19', 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffdfb0', 2.05);
    keyLight.position.set(7.5, 10.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#86a9cf', 1.2);
    rimLight.position.set(-8.5, 5.5, -6.5);
    scene.add(rimLight);

    const campLight = new THREE.PointLight('#ff8c3d', 3.6, 9.5, 1.65);
    campLight.position.set(0.45, 0.72, 2.45);
    scene.add(campLight);

    const forgeLight = new THREE.PointLight('#ff6f2e', 2.6, 6.2, 1.75);
    forgeLight.position.set(-3.15, 1.2, 0);
    scene.add(forgeLight);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      const r = container.getBoundingClientRect();
      const w = Math.max(120, Math.floor(r.width));
      const h = Math.max(120, Math.floor(r.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const PRESETS: Record<
      CameraPreset,
      { cam: [number, number, number]; tgt: [number, number, number] }
    > = {
      overview: { cam: [6.7, 4.15, 7.65], tgt: [0, 0.85, 0.15] },
      forge: { cam: [-5.8, 2.35, 3.55], tgt: [-3.4, 1.05, 0] },
      infirmary: { cam: [1.55, 2.15, 3.85], tgt: [0, 1.0, 0] },
      command: { cam: [6.3, 2.35, 3.5], tgt: [3.35, 1.1, 0] },
    };

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let prevWire = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // Toggle wireframe / PBR cleanly
      const wantWire = st.renderStyle === 'wireframe';
      if (wantWire !== prevWire) {
        prevWire = wantWire;
        for (let i = 0; i < pbrMeshes.length; i++) {
          pbrMeshes[i].mesh.material = wantWire ? wireMat : pbrMeshes[i].baseMat;
        }
      }

      // Smoothly damp exploded layers
      const explodeFactor = st.renderStyle === 'exploded' ? 1 : 0;
      for (let i = 0; i < explodables.length; i++) {
        const part = explodables[i];
        const tx = part.basePos.x + part.explodeOffset.x * explodeFactor;
        const ty = part.basePos.y + part.explodeOffset.y * explodeFactor;
        const tz = part.basePos.z + part.explodeOffset.z * explodeFactor;
        if (reducedMotion) {
          part.mesh.position.set(tx, ty, tz);
        } else {
          part.mesh.position.x = THREE.MathUtils.damp(part.mesh.position.x, tx, 6, delta);
          part.mesh.position.y = THREE.MathUtils.damp(part.mesh.position.y, ty, 6, delta);
          part.mesh.position.z = THREE.MathUtils.damp(part.mesh.position.z, tz, 6, delta);
        }
      }

      // Smoothly damp camera preset when active
      if (st.presetDirty) {
        const p = PRESETS[st.preset];
        _vecCam.set(p.cam[0], p.cam[1], p.cam[2]);
        _vecTarget.set(p.tgt[0], p.tgt[1], p.tgt[2]);
        if (reducedMotion) {
          camera.position.copy(_vecCam);
          controls.target.copy(_vecTarget);
          st.presetDirty = false;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _vecCam.x, 5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _vecCam.y, 5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _vecCam.z, 5, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _vecTarget.x, 5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _vecTarget.y, 5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _vecTarget.z, 5, delta);
          if (camera.position.distanceTo(_vecCam) < 0.04) {
            st.presetDirty = false;
          }
        }
      }

      // Swaying oil lanterns + drifting campfire/forge ember motes
      if (!reducedMotion) {
        for (let i = 0; i < lanternPivots.length; i++) {
          lanternPivots[i].rotation.z = Math.sin(elapsed * 2.1 + i * 1.4) * 0.065;
          lanternPivots[i].rotation.x = Math.cos(elapsed * 1.6 + i * 0.9) * 0.04;
        }
        for (let i = 0; i < emberCount; i++) {
          emberLife[i] += delta * (0.45 + (i % 4) * 0.1);
          if (emberLife[i] >= 1) {
            resetEmber(i, false);
          } else {
            emberPos[i * 3 + 1] += delta * (0.68 + (i % 3) * 0.18);
            emberPos[i * 3] += Math.sin(elapsed * 3.5 + i) * delta * 0.14;
            emberPos[i * 3 + 2] += Math.cos(elapsed * 2.9 + i) * delta * 0.11;
          }
        }
        emberAttr.needsUpdate = true;
      }

      // Lighting mood based on mode / hour
      const mode =
        st.lightingMode !== 'auto'
          ? st.lightingMode
          : st.hour >= 8 && st.hour < 17
          ? 'day'
          : st.hour >= 17 && st.hour < 20
          ? 'dusk'
          : 'campfire';

      if (mode === 'day') {
        keyLight.color.set('#fff0d4');
        keyLight.intensity = 2.6;
        hemiLight.intensity = 1.15;
        campLight.intensity = 1.4;
        cycloramaMat.color.set('#c4bbad');
      } else if (mode === 'dusk') {
        keyLight.color.set('#e88a58');
        keyLight.intensity = 1.8;
        hemiLight.intensity = 0.82;
        campLight.intensity = 3.3;
        cycloramaMat.color.set('#ad8775');
      } else {
        keyLight.color.set('#93a9cf');
        keyLight.intensity = 1.1;
        hemiLight.intensity = 0.68;
        campLight.intensity = reducedMotion ? 3.5 : 3.35 + Math.sin(elapsed * 7.3) * 0.45;
        cycloramaMat.color.set('#7a8194');
      }

      forgeLight.intensity = reducedMotion ? 2.5 : 2.25 + Math.sin(elapsed * 5.1 + 1.2) * 0.42;
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cycloramaRef.current.alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      envTarget.dispose();
      if (cycloramaRef.current.tex) cycloramaRef.current.tex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texSet.all.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [hull, maxHull, wagonsLevel, forgeLevel, infirmaryLevel, compact]);

  if (webglFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded">
        {nodeBackdrop && (
          <img
            src={nodeBackdrop}
            alt="驻扎地全景插画"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="relative z-10 p-2">
          <CaravanSchematicSvg
            hull={hull}
            maxHull={maxHull}
            wagonsLevel={wagonsLevel}
            forgeLevel={forgeLevel}
            infirmaryLevel={infirmaryLevel}
          />
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full relative select-none" />;
}

export function CaravanCompact3DCard(props: CaravanDioramaProps) {
  const hullPct = Math.max(0, Math.min(100, Math.round((props.hull / props.maxHull) * 100)));
  const hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';

  return (
    <div className="rounded-lg border border-[#322b33] bg-[#0e0c10] overflow-hidden">
      <div className="px-3 py-2 border-b border-[#252028] flex items-center justify-between gap-2 text-[11px] text-[#a59b8b]">
        <span className="truncate">
          3D 实景沙盘{props.nodeName ? ` · ${props.nodeName}` : ''}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-data" style={{ color: hullColor }}>
            耐久 {props.hull}/{props.maxHull} ({hullPct}%)
          </span>
          {props.onExpand && (
            <button
              type="button"
              onClick={props.onExpand}
              className="flex items-center gap-1 text-[13px] text-[#e6c27a] hover:text-[#f4ecda] cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>放大绘卷</span>
            </button>
          )}
        </div>
      </div>
      <div className={props.paused ? 'relative p-2.5 overflow-hidden' : 'h-48 w-full relative'}>
        {props.paused ? (
          <>
            {props.nodeBackdrop && (
              <img
                src={props.nodeBackdrop}
                alt={props.nodeName || '驻扎地实景'}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-25"
              />
            )}
            <div className="relative z-10">
              <CaravanSchematicSvg
                hull={props.hull}
                maxHull={props.maxHull}
                wagonsLevel={props.wagonsLevel}
                forgeLevel={props.forgeLevel}
                infirmaryLevel={props.infirmaryLevel}
              />
            </div>
          </>
        ) : (
          <>
            <CaravanDioramaViewport {...props} compact />
            <div className="pointer-events-none absolute bottom-2 left-2.5 text-[10px] font-data text-[#b8ae9c]">
              实景画卷环绕 · 拖拽旋转 · 滚轮缩放
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function CaravanDioramaModal({
  onClose,
  ...props
}: CaravanDioramaProps & { onClose: () => void }) {
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [renderStyle, setRenderStyle] = useState<RenderStyle>('pbr');
  const [lightingMode, setLightingMode] = useState<LightingMode>('auto');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key.toLowerCase() === 'h') setDockCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0a0d] flex flex-col">
      {/* Unobstructed 3D Viewport */}
      <div className="flex-1 min-h-0 relative">
        <CaravanDioramaViewport
          {...props}
          preset={preset}
          renderStyle={renderStyle}
          lightingMode={lightingMode}
        />

        {/* Minimal Top-Left Spec Overlay with Painted Location Thumbnail (solid dark rgba, zero backdrop-blur) */}
        <div className="absolute top-4 left-4 right-4 flex items-start justify-between pointer-events-none gap-3">
          <div className="p-2.5 pr-4 rounded-md bg-[#110f14]/92 border border-[#3a323b] pointer-events-auto flex items-center gap-3">
            {props.nodeBackdrop && (
              <div className="w-16 h-10 rounded overflow-hidden border border-[#4a3e31] shrink-0 hidden sm:block">
                <img
                  src={props.nodeBackdrop}
                  alt={props.nodeName || '当前据点'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            )}
            <div>
              <div className="font-display text-sm md:text-base font-bold text-[#f4ecda] tracking-wide">
                灰轮行会 · 三驾武装车队 3D 实景沙盘
              </div>
              <div className="mt-0.5 text-[11px] font-data text-[#b8ae9c]">
                {props.nodeName || '碎疆走廊'} · 车体 {props.hull}/{props.maxHull} · 主帅 Lv.
                {props.wagonsLevel} / 铁炉 Lv.{props.forgeLevel} / 医疗 Lv.{props.infirmaryLevel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="退出 3D 沙盘"
            className="pointer-events-auto py-2 px-3.5 rounded-md bg-[#110f14]/92 border border-[#4a3d33] hover:border-[#c89b54] text-xs text-[#f4ecda] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>返回编年史</span>
          </button>
        </div>

        {/* Collapsible Bottom Control Dock (per Three.js ergonomic HUD spec) */}
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 max-w-[min(920px,94vw)] z-20 flex flex-col items-center transition-transform duration-200"
          style={{
            transform: dockCollapsed ? 'translate(-50%, calc(100% - 24px))' : 'translate(-50%, 0)',
          }}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="px-3 py-1 rounded-t-md bg-[#141218]/95 border border-b-0 border-[#3a323c] text-[11px] text-[#c89b54] hover:text-[#f4ecda] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>展开控制栏 (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>收起控制栏 (H)</span>
              </>
            )}
          </button>

          <div className="w-full px-4 py-3 rounded-lg bg-[#141218]/95 border border-[#3d353e] flex flex-wrap items-center justify-center gap-4 text-xs">
            {/* Camera Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#8e8475] mr-1 whitespace-nowrap">机位</span>
              {(
                [
                  { id: 'overview', label: '全列编队' },
                  { id: 'forge', label: '铁匠炉车' },
                  { id: 'infirmary', label: '医疗篷车' },
                  { id: 'command', label: '主帅厢车' },
                ] as Array<{ id: CameraPreset; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPreset(c.id)}
                  className={`py-1 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap transition-colors ${
                    preset === c.id
                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                      : 'bg-[#0e0c10] border-[#2e2830] text-[#a59b8b] hover:text-[#e6dec8]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-[#2e2830] hidden sm:block" />

            {/* Render Concept Mode */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#8e8475] mr-1 whitespace-nowrap">构型</span>
              {(
                [
                  { id: 'pbr', label: '实体材质' },
                  { id: 'exploded', label: '拆解爆炸图' },
                  { id: 'wireframe', label: '线框图纸' },
                ] as Array<{ id: RenderStyle; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRenderStyle(m.id)}
                  className={`py-1 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap transition-colors ${
                    renderStyle === m.id
                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                      : 'bg-[#0e0c10] border-[#2e2830] text-[#a59b8b] hover:text-[#e6dec8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-[#2e2830] hidden sm:block" />

            {/* Lighting */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#8e8475] mr-1 whitespace-nowrap">光照</span>
              {(
                [
                  { id: 'auto', label: '随游戏时辰' },
                  { id: 'campfire', label: '夜巡篝火' },
                  { id: 'dusk', label: '暮色行军' },
                  { id: 'day', label: '白昼检视' },
                ] as Array<{ id: LightingMode; label: string }>
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLightingMode(l.id)}
                  className={`py-1 px-2.5 rounded border text-xs cursor-pointer whitespace-nowrap transition-colors ${
                    lightingMode === l.id
                      ? 'bg-[#c89b54]/20 border-[#c89b54] text-[#f4ecda]'
                      : 'bg-[#0e0c10] border-[#2e2830] text-[#a59b8b] hover:text-[#e6dec8]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
