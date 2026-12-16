import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  MaterialConfig,
  SceneSettings,
  StudioLighting,
  TextLayer,
} from '../types/studio';
import { extractTextTo3DShapes } from '../engine/textToShapes';
import { getProceduralTexturePack } from '../engine/proceduralTextures';
import { applyWarpAndNormalizeGeometry } from '../engine/warpGeometry';
import { PsdPassCanvases } from '../engine/exporters';
import { ensureFontLoaded } from '../data/fonts';

export type CameraPresetView = 'hero' | 'front' | 'top' | 'side' | 'reset';

export interface ViewportStats {
  fps: number;
  triangles: number;
  vertices: number;
}

export interface Viewport3DHandle {
  setCameraView: (view: CameraPresetView) => void;
  renderPngBlob: (width: number, height: number, transparent: boolean) => Promise<Blob>;
  renderPsdPasses: (width: number, height: number) => Promise<PsdPassCanvases>;
  exportObjString: () => string;
  exportGlbBlob: () => Promise<Blob>;
  renderTurntableSheet: (frames: number, frameSize: number) => Promise<string>;
}

interface Viewport3DProps {
  layers: TextLayer[];
  activeLayerId: string;
  lighting: StudioLighting;
  sceneSettings: SceneSettings;
  fontVersion: number;
  logoDataUrl?: string;
  onSelectLayer: (id: string) => void;
  onStatsUpdate?: (stats: ViewportStats) => void;
}

function createMarbleFloorTexture(baseColorHex: string): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle marble clouding & gold/ivory veins
  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.6);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let v = 0; v < 28; v++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.35) * 140;
      y += (rand() - 0.5) * 110;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      v % 4 === 0 ? 'rgba(245, 185, 66, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 8;
  return tex;
}

function buildPbrMaterial(
  cfg: MaterialConfig,
  envIntensity: number,
  wireframe: boolean
): THREE.MeshPhysicalMaterial {
  const pack = getProceduralTexturePack(cfg.texture, cfg.textureScale);

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cfg.color),
    metalness: cfg.metalness,
    roughness: cfg.roughness,
    clearcoat: cfg.clearcoat,
    clearcoatRoughness: cfg.clearcoatRoughness,
    emissive: new THREE.Color(cfg.emissiveColor),
    emissiveIntensity: cfg.emissiveIntensity,
    envMapIntensity: envIntensity,
    vertexColors: true,
    wireframe,
  });

  if (pack.bumpMap) {
    mat.bumpMap = pack.bumpMap;
    mat.bumpScale = cfg.bumpScale;
  }
  if (pack.roughnessMap) {
    mat.roughnessMap = pack.roughnessMap;
  }
  if (pack.colorMap) {
    mat.map = pack.colorMap;
  }

  return mat;
}

function sphericalToPosition(angleDeg: number, elevationDeg: number, dist: number): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(angleDeg);
  const el = THREE.MathUtils.degToRad(elevationDeg);
  const y = Math.sin(el) * dist;
  const r = Math.cos(el) * dist;
  const x = Math.sin(az) * r;
  const z = Math.cos(az) * r;
  return new THREE.Vector3(x, y, z);
}

function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const pm = m as THREE.MeshPhysicalMaterial;
        pm.map?.dispose();
        pm.bumpMap?.dispose();
        pm.roughnessMap?.dispose();
        pm.dispose();
      }
    }
  });
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  (
    {
      layers,
      activeLayerId,
      lighting,
      sceneSettings,
      fontVersion,
      logoDataUrl,
      onSelectLayer,
      onStatsUpdate,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [fontsReadyTick, setFontsReadyTick] = useState(0);

    // Three.js mutable refs
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const composerRef = useRef<EffectComposer | null>(null);
    const bloomPassRef = useRef<UnrealBloomPass | null>(null);

    const textRootRef = useRef<THREE.Group | null>(null);
    const floorGroupRef = useRef<THREE.Group | null>(null);
    const gridHelperRef = useRef<THREE.GridHelper | null>(null);

    const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
    const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
    const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
    const ambientLightRef = useRef<THREE.HemisphereLight | null>(null);

    // Keep latest props in refs for the animation loop & export calls
    const lightingRef = useRef(lighting);
    lightingRef.current = lighting;
    const sceneSettingsRef = useRef(sceneSettings);
    sceneSettingsRef.current = sceneSettings;

    // Trigger font readiness check whenever layers or custom fonts change
    useEffect(() => {
      let cancelled = false;
      Promise.all(layers.map((l) => ensureFontLoaded(l.fontFamily, l.fontWeight))).then(() => {
        if (!cancelled) {
          setFontsReadyTick((t) => t + 1);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [layers.map((l) => `${l.fontFamily}:${l.fontWeight}`).join('|'), fontVersion]);

    // Build an actual textured, beveled 3D logo slab in the Three.js scene.
    useEffect(() => {
      const root = textRootRef.current;
      if (!root || !logoDataUrl) return;
      let disposed = false;
      const image = new Image();
      image.onload = () => {
        if (disposed) return;
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth || 512;
        canvas.height = image.naturalHeight || 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(image, 0, 0);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = rendererRef.current?.capabilities.getMaxAnisotropy() || 1;
        const ratio = canvas.width / Math.max(1, canvas.height);
        const width = ratio >= 1 ? 2.15 : 1.65 * ratio;
        const height = width / ratio;
        const box = new THREE.BoxGeometry(width, height, 0.16, 1, 1, 1);
        const side = new THREE.MeshPhysicalMaterial({ color: '#17202e', metalness: 0.82, roughness: 0.22, clearcoat: 0.9 });
        const face = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false });
        const materials = [side, side, side, side, face, side];
        const mesh = new THREE.Mesh(box, materials);
        mesh.name = 'Imported_3D_Logo';
        mesh.position.set(2.0, -0.6, 0.25);
        mesh.rotation.y = -0.16;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.logoAsset = true;
        root.add(mesh);
      };
      image.src = logoDataUrl;
      return () => {
        disposed = true;
        const old = root.getObjectByName('Imported_3D_Logo');
        if (old) { root.remove(old); disposeObjectTree(old); }
      };
    }, [logoDataUrl, fontsReadyTick]);

    // Initialize WebGL Scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 600;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      // Studio Softbox Environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 150);
      camera.position.set(1.4, 0.85, 8.8);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.minDistance = 2.5;
      controls.maxDistance = 26;
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.target.set(0, 0, 0);
      controlsRef.current = controls;

      // 3-Point Studio Lights
      const ambient = new THREE.HemisphereLight('#ffffff', '#181c2e', 0.45);
      scene.add(ambient);
      ambientLightRef.current = ambient;

      const keyLight = new THREE.DirectionalLight('#fff5e0', 3.1);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 35;
      const d = 9;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.radius = 4;
      scene.add(keyLight);
      keyLightRef.current = keyLight;

      const fillLight = new THREE.DirectionalLight('#7dd3fc', 1.15);
      scene.add(fillLight);
      fillLightRef.current = fillLight;

      const rimLight = new THREE.DirectionalLight('#fbbf24', 2.4);
      scene.add(rimLight);
      rimLightRef.current = rimLight;

      // Root containers
      const textRoot = new THREE.Group();
      textRoot.name = 'Design3DStudio_Typography';
      scene.add(textRoot);
      textRootRef.current = textRoot;

      const floorGroup = new THREE.Group();
      floorGroup.name = 'Studio_Floor';
      scene.add(floorGroup);
      floorGroupRef.current = floorGroup;

      const grid = new THREE.GridHelper(24, 24, '#f5b942', '#262b3d');
      grid.position.y = -2.18;
      grid.visible = false;
      scene.add(grid);
      gridHelperRef.current = grid;

      // Post-processing Composer with UnrealBloomPass
      const composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.35,
        0.45,
        0.82
      );
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      composerRef.current = composer;
      bloomPassRef.current = bloomPass;

      // Raycasting to click-select 3D layers directly inside viewport
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist > 5) return; // was orbiting, not clicking
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(textRoot.children, true);
        if (hits.length > 0) {
          let curr: THREE.Object3D | null = hits[0].object;
          while (curr && !curr.userData?.layerId) {
            curr = curr.parent;
          }
          if (curr?.userData?.layerId) {
            onSelectLayer(curr.userData.layerId);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // ResizeObserver for crisp panel resizing
      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloomPass.setSize(w, h);
      });
      resizeObserver.observe(container);

      // Animation loop with real FPS measurement
      let animId = 0;
      let frames = 0;
      let lastFpsTime = performance.now();

      const animate = () => {
        animId = requestAnimationFrame(animate);
        controls.autoRotate = sceneSettingsRef.current.autoRotate;
        controls.autoRotateSpeed = 2.0;
        controls.update();

        // Shine Sweep: animated cinematic light pass over the 3D text
        if (keyLightRef.current) {
          if (sceneSettingsRef.current.shineSweep) {
            const speed = sceneSettingsRef.current.shineSpeed ?? 1;
            const t = performance.now() * 0.0011 * speed;
            const baseAngle = lightingRef.current.keyLight.angle;
            const sweep = Math.sin(t) * 65;
            const elev = lightingRef.current.keyLight.elevation + Math.sin(t * 0.7) * 10;
            keyLightRef.current.position.copy(sphericalToPosition(baseAngle + sweep, elev, 12));
            keyLightRef.current.intensity = lightingRef.current.keyLight.intensity * (1.0 + Math.max(0, Math.sin(t * 1.2)) * 0.45);
          } else {
            keyLightRef.current.position.copy(
              sphericalToPosition(lightingRef.current.keyLight.angle, lightingRef.current.keyLight.elevation, 12)
            );
            keyLightRef.current.intensity = lightingRef.current.keyLight.intensity;
          }
        }

        const useComposer =
          lightingRef.current.bloomEnabled &&
          sceneSettingsRef.current.background !== 'transparent';

        if (useComposer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }

        frames++;
        const now = performance.now();
        if (now - lastFpsTime >= 600) {
          const fps = Math.round((frames * 1000) / (now - lastFpsTime));
          frames = 0;
          lastFpsTime = now;
          if (onStatsUpdate && textRootRef.current) {
            let tris = 0;
            let verts = 0;
            textRootRef.current.traverse((obj) => {
              const m = obj as THREE.Mesh;
              if (m.isMesh && m.geometry) {
                const pos = m.geometry.attributes.position;
                if (pos) verts += pos.count;
                tris += m.geometry.index
                  ? m.geometry.index.count / 3
                  : (pos?.count || 0) / 3;
              }
            });
            onStatsUpdate({ fps, triangles: Math.round(tris), vertices: verts });
          }
        }
      };
      animate();

      return () => {
        cancelAnimationFrame(animId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        disposeObjectTree(scene);
        envRT.dispose();
        composer.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Update 3-Point Studio Lighting & Bloom
    useEffect(() => {
      const key = keyLightRef.current;
      const fill = fillLightRef.current;
      const rim = rimLightRef.current;
      const amb = ambientLightRef.current;
      const bloom = bloomPassRef.current;
      const renderer = rendererRef.current;
      if (!key || !fill || !rim || !amb || !bloom) return;

      key.color.set(lighting.keyLight.color);
      key.intensity = lighting.keyLight.intensity;
      key.position.copy(
        sphericalToPosition(lighting.keyLight.angle, lighting.keyLight.elevation, 12)
      );

      fill.color.set(lighting.fillLight.color);
      fill.intensity = lighting.fillLight.intensity;
      fill.position.copy(
        sphericalToPosition(lighting.fillLight.angle, lighting.fillLight.elevation, 11)
      );

      rim.color.set(lighting.rimLight.color);
      rim.intensity = lighting.rimLight.intensity;
      rim.position.copy(
        sphericalToPosition(lighting.rimLight.angle, lighting.rimLight.elevation, 11)
      );

      amb.intensity = lighting.ambientIntensity;
      bloom.strength = lighting.bloomStrength;
      bloom.radius = lighting.bloomRadius;
      bloom.threshold = lighting.bloomThreshold;

      if (renderer) {
        renderer.toneMappingExposure = lighting.exposure ?? 1.15;
      }
      // Shadow softness/intensity control
      (key.shadow as unknown as { intensity?: number }).intensity = lighting.shadowIntensity ?? 0.85;
    }, [lighting]);

    // Update Camera FOV, Grid, Scene Rotation, and Interactive Studio Floors
    useEffect(() => {
      const camera = cameraRef.current;
      const floorGroup = floorGroupRef.current;
      const grid = gridHelperRef.current;
      const textRoot = textRootRef.current;
      if (!camera || !floorGroup || !grid || !textRoot) return;

      camera.fov = sceneSettings.cameraFov;
      camera.updateProjectionMatrix();

      grid.visible = sceneSettings.showGrid;

      textRoot.rotation.set(
        THREE.MathUtils.degToRad(sceneSettings.sceneRotation[0]),
        THREE.MathUtils.degToRad(sceneSettings.sceneRotation[1]),
        THREE.MathUtils.degToRad(sceneSettings.sceneRotation[2])
      );

      // Rebuild interactive studio floor
      disposeObjectTree(floorGroup);
      floorGroup.clear();

      const floorY = -2.2;

      if (sceneSettings.floor === 'marble') {
        const marbleTex = createMarbleFloorTexture(sceneSettings.floorColor);
        const geo = new THREE.CircleGeometry(18, 64);
        const mat = new THREE.MeshPhysicalMaterial({
          map: marbleTex,
          color: new THREE.Color('#ffffff'),
          metalness: 0.25,
          roughness: Math.max(0.06, 1 - sceneSettings.floorReflectivity * 0.88),
          clearcoat: sceneSettings.floorReflectivity,
          clearcoatRoughness: 0.08,
          envMapIntensity: lighting.envIntensity * 0.9,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = floorY;
        mesh.receiveShadow = true;
        mesh.name = 'StudioFloor_Marble';
        floorGroup.add(mesh);
      } else if (sceneSettings.floor === 'podium') {
        // Multi-tiered cinema podium stage with metallic accent ring
        const topGeo = new THREE.CylinderGeometry(5.6, 5.9, 0.45, 72);
        const topMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(sceneSettings.floorColor),
          metalness: 0.35,
          roughness: 0.22,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
        });
        const topMesh = new THREE.Mesh(topGeo, topMat);
        topMesh.position.y = floorY - 0.22;
        topMesh.receiveShadow = true;
        topMesh.castShadow = true;
        floorGroup.add(topMesh);

        const ringGeo = new THREE.TorusGeometry(5.62, 0.045, 16, 84);
        const ringMat = new THREE.MeshStandardMaterial({
          color: '#f5b942',
          metalness: 0.95,
          roughness: 0.18,
          emissive: '#f5b942',
          emissiveIntensity: 0.28,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.position.y = floorY - 0.01;
        floorGroup.add(ringMesh);

        const baseGeo = new THREE.CylinderGeometry(6.5, 6.8, 0.35, 72);
        const baseMat = new THREE.MeshStandardMaterial({
          color: '#0d0f16',
          metalness: 0.5,
          roughness: 0.4,
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.y = floorY - 0.62;
        baseMesh.receiveShadow = true;
        floorGroup.add(baseMesh);
      } else if (sceneSettings.floor === 'shadowCatcher') {
        const planeGeo = new THREE.PlaneGeometry(26, 26);
        const shadowMat = new THREE.ShadowMaterial({
          color: '#000000',
          opacity: Math.max(0.05, Math.min(0.95, (lighting.shadowIntensity ?? 0.85) * 0.55)),
        });
        const mesh = new THREE.Mesh(planeGeo, shadowMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = floorY;
        mesh.receiveShadow = true;
        mesh.name = 'StudioFloor_ShadowCatcher';
        floorGroup.add(mesh);
      }
    }, [
      sceneSettings.floor,
      sceneSettings.floorColor,
      sceneSettings.floorReflectivity,
      sceneSettings.cameraFov,
      sceneSettings.showGrid,
      sceneSettings.sceneRotation,
      lighting.envIntensity,
    ]);

    // Rebuild 3D Typography Layers whenever layers, AO depth, envIntensity, wireframe, or fonts change
    useEffect(() => {
      const textRoot = textRootRef.current;
      if (!textRoot) return;

      disposeObjectTree(textRoot);
      textRoot.clear();

      for (const layer of layers) {
        if (!layer.visible || !layer.text.trim()) continue;

        const extracted = extractTextTo3DShapes({
          text: layer.text,
          fontFamily: layer.fontFamily,
          fontWeight: layer.fontWeight,
          letterSpacing: layer.letterSpacing,
          outerRimEnabled: layer.geometry.outerRimEnabled,
          outerRimWidth: layer.geometry.outerRimWidth,
        });

        if (extracted.mainShapes.length === 0) continue;

        const layerGroup = new THREE.Group();
        layerGroup.name = `Layer_${layer.id}`;
        layerGroup.userData = { layerId: layer.id };
        layerGroup.position.set(layer.position[0], layer.position[1], layer.position[2]);
        layerGroup.rotation.set(
          THREE.MathUtils.degToRad(layer.rotation[0]),
          THREE.MathUtils.degToRad(layer.rotation[1]),
          THREE.MathUtils.degToRad(layer.rotation[2])
        );
        layerGroup.scale.setScalar(layer.scale);

        // Main Extruded 3D Text Geometry
        const mainGeo = new THREE.ExtrudeGeometry(extracted.mainShapes, {
          depth: Math.max(0.05, layer.geometry.depth),
          bevelEnabled: layer.geometry.bevelSize > 0.002 && layer.geometry.bevelThickness > 0.002,
          bevelThickness: layer.geometry.bevelThickness,
          bevelSize: layer.geometry.bevelSize,
          bevelOffset: 0,
          bevelSegments: Math.max(1, Math.min(10, Math.round(layer.geometry.bevelSegments))),
          curveSegments: 8,
          steps: layer.warp.mode !== 'none' ? 3 : 1,
        });

        applyWarpAndNormalizeGeometry(mainGeo, layer.warp, 0, lighting.aoDepth);

        const faceMat = buildPbrMaterial(
          layer.faceMaterial,
          lighting.envIntensity,
          sceneSettings.wireframe
        );
        const sideMat = buildPbrMaterial(
          layer.sideMaterial,
          lighting.envIntensity,
          sceneSettings.wireframe
        );

        const mainMesh = new THREE.Mesh(mainGeo, [faceMat, sideMat]);
        mainMesh.castShadow = true;
        mainMesh.receiveShadow = true;
        mainMesh.userData = { role: 'main', layerId: layer.id };
        layerGroup.add(mainMesh);

        // Double-Layered Casing / Outer Rim
        if (layer.geometry.outerRimEnabled && extracted.rimShapes.length > 0) {
          const rimGeo = new THREE.ExtrudeGeometry(extracted.rimShapes, {
            depth: Math.max(0.06, layer.geometry.outerRimDepth),
            bevelEnabled: true,
            bevelThickness: Math.min(0.08, layer.geometry.bevelThickness * 0.8),
            bevelSize: Math.min(0.05, layer.geometry.bevelSize * 0.75),
            bevelOffset: layer.geometry.bevelOffset ?? 0,
            bevelSegments: Math.max(2, Math.min(16, Math.round(layer.geometry.bevelSegments))),
            curveSegments: Math.max(2, Math.min(24, Math.round(layer.geometry.curveSegments ?? 8))),
            steps: layer.warp.mode !== 'none' ? 3 : 1,
          });

          applyWarpAndNormalizeGeometry(
            rimGeo,
            layer.warp,
            layer.geometry.outerRimOffsetZ,
            lighting.aoDepth
          );

          const rimMat = buildPbrMaterial(
            layer.rimMaterial,
            lighting.envIntensity,
            sceneSettings.wireframe
          );

          const rimMesh = new THREE.Mesh(rimGeo, rimMat);
          rimMesh.castShadow = true;
          rimMesh.receiveShadow = true;
          rimMesh.userData = { role: 'rim', layerId: layer.id };
          layerGroup.add(rimMesh);
        }

        textRoot.add(layerGroup);
      }
    }, [
      layers,
      lighting.aoDepth,
      lighting.envIntensity,
      sceneSettings.wireframe,
      fontsReadyTick,
    ]);

    // Imperative Export & Camera Handle
    useImperativeHandle(ref, () => ({
      setCameraView(view: CameraPresetView) {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls) return;
        controls.target.set(0, 0, 0);
        switch (view) {
          case 'front':
            camera.position.set(0, 0, 9.2);
            break;
          case 'hero':
          case 'reset':
            camera.position.set(1.5, 0.85, 8.8);
            break;
          case 'top':
            camera.position.set(0, 8.2, 3.2);
            break;
          case 'side':
            camera.position.set(6.8, 0.8, 6.0);
            break;
        }
        controls.update();
      },

      async renderPngBlob(width: number, height: number, transparent: boolean): Promise<Blob> {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        const floorGroup = floorGroupRef.current;
        const grid = gridHelperRef.current;
        if (!renderer || !scene || !camera) {
          throw new Error('WebGL Renderer not ready');
        }

        const prevSize = new THREE.Vector2();
        renderer.getSize(prevSize);
        const prevPixelRatio = renderer.getPixelRatio();
        const prevAspect = camera.aspect;
        const prevBg = scene.background;
        const prevGridVis = grid?.visible ?? false;
        const prevFloorVis = floorGroup?.visible ?? true;

        try {
          renderer.setPixelRatio(1);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();

          if (grid) grid.visible = false;
          if (transparent) {
            scene.background = null;
            renderer.setClearColor(0x000000, 0);
            if (floorGroup && sceneSettingsRef.current.floor !== 'shadowCatcher') {
              floorGroup.visible = false;
            }
          } else {
            const bgMap: Record<string, string> = {
              studioLight: '#edf1f7',
              silverArch: '#cbd5e1',
              goldenSunset: '#1c1008',
              emeraldPalace: '#051c16',
              crimsonStage: '#1b080d',
              oceanDepth: '#07172b',
              violetHolo: '#150a29',
              cyberDark: '#090717',
              royalGradient: '#10121f',
              obsidian: '#0b0d14',
              goldenRays: '#2a1a05',
              dreamyPink: '#2a1020',
              saleRays: '#2a0a0a',
              aurora: '#071a1a',
              proSpotlight: '#0a0a0f',
              goldenBokeh: '#1a1206',
              starryNight: '#060b1a',
              dreamySky: '#1a1a2e',
              emeraldRays: '#041a10',
              redSpotlight: '#1a0508',
              neonBokeh: '#12061a',
              midnightBlue: '#08142a',
              sunsetBeach: '#2a1208',
              royalPurple: '#1a0a2e',
              steelStudio: '#2a2f38',
              tealGlow: '#062224',
              warmConcrete: '#2a2520',
              desertGold: '#2a1c08',
              iceCrystal: '#d7e8f5',
              mochaStudio: '#1f1612',
              electricLime: '#121a06',
            };
            const bgColor = bgMap[sceneSettingsRef.current.background] || '#0b0d14';
            scene.background = new THREE.Color(bgColor);
          }

          renderer.clear();
          renderer.render(scene, camera);

          const blob = await new Promise<Blob>((resolve, reject) => {
            renderer.domElement.toBlob(
              (b) => (b ? resolve(b) : reject(new Error('PNG export failed'))),
              'image/png',
              1.0
            );
          });
          return blob;
        } finally {
          scene.background = prevBg;
          if (grid) grid.visible = prevGridVis;
          if (floorGroup) floorGroup.visible = prevFloorVis;
          renderer.setPixelRatio(prevPixelRatio);
          renderer.setSize(prevSize.x, prevSize.y, false);
          camera.aspect = prevAspect;
          camera.updateProjectionMatrix();
        }
      },

      async renderPsdPasses(width: number, height: number): Promise<PsdPassCanvases> {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        const textRoot = textRootRef.current;
        const floorGroup = floorGroupRef.current;
        const grid = gridHelperRef.current;
        if (!renderer || !scene || !camera || !textRoot) {
          throw new Error('WebGL scene not ready');
        }

        const prevSize = new THREE.Vector2();
        renderer.getSize(prevSize);
        const prevPixelRatio = renderer.getPixelRatio();
        const prevAspect = camera.aspect;
        const prevBg = scene.background;
        const prevGridVis = grid?.visible ?? false;
        const prevFloorVis = floorGroup?.visible ?? true;

        const capturePass = (): HTMLCanvasElement => {
          renderer.clear();
          renderer.render(scene, camera);
          const out = document.createElement('canvas');
          out.width = width;
          out.height = height;
          const ctx = out.getContext('2d')!;
          ctx.drawImage(renderer.domElement, 0, 0, width, height);
          return out;
        };

        // Track original materials & visibility to restore cleanly
        const mainMeshes: THREE.Mesh[] = [];
        const rimMeshes: THREE.Mesh[] = [];
        textRoot.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          if (m.userData.role === 'main') mainMeshes.push(m);
          if (m.userData.role === 'rim') rimMeshes.push(m);
        });

        const holdoutMat = new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: true,
        });

        try {
          renderer.setPixelRatio(1);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          scene.background = null;
          renderer.setClearColor(0x000000, 0);
          if (grid) grid.visible = false;
          if (floorGroup) floorGroup.visible = false;

          // 1. Face Plate Pass (face visible, bevel/side invisible holdout, rim hidden)
          rimMeshes.forEach((m) => (m.visible = false));
          const savedMainMats = mainMeshes.map((m) => m.material);
          mainMeshes.forEach((m, idx) => {
            const arr = savedMainMats[idx] as THREE.Material[];
            m.material = [arr[0], holdoutMat];
          });
          const facePlate = capturePass();

          // 2. Bevel & 3D Depth Pass (face holdout, bevel/side visible)
          mainMeshes.forEach((m, idx) => {
            const arr = savedMainMats[idx] as THREE.Material[];
            m.material = [holdoutMat, arr[1]];
          });
          const bevelDepth = capturePass();

          // Restore main materials
          mainMeshes.forEach((m, idx) => {
            m.material = savedMainMats[idx];
          });

          // 3. Outer Rim Casing Pass
          let outerRim: HTMLCanvasElement | null = null;
          if (rimMeshes.length > 0) {
            mainMeshes.forEach((m) => (m.visible = false));
            rimMeshes.forEach((m) => (m.visible = true));
            outerRim = capturePass();
            mainMeshes.forEach((m) => (m.visible = true));
          }

          // 4. Neon Glow Pass (rendered blurred on black for Photoshop Screen Blend!)
          let neonGlow: HTMLCanvasElement | null = null;
          if (lightingRef.current.bloomEnabled) {
            const fullTransparent = capturePass();
            const glowCanvas = document.createElement('canvas');
            glowCanvas.width = width;
            glowCanvas.height = height;
            const gctx = glowCanvas.getContext('2d')!;
            gctx.fillStyle = '#000000';
            gctx.fillRect(0, 0, width, height);
            gctx.filter = `blur(${Math.max(12, Math.round(width * 0.014))}px) brightness(1.45) saturate(1.4)`;
            gctx.globalAlpha = Math.min(1, 0.45 + lightingRef.current.bloomStrength * 0.6);
            gctx.drawImage(fullTransparent, 0, 0);
            gctx.filter = 'none';
            neonGlow = glowCanvas;
          }

          // 5. Contact Shadow Pass (Multiply)
          const shadowCanvas = document.createElement('canvas');
          shadowCanvas.width = width;
          shadowCanvas.height = height;
          const sctx = shadowCanvas.getContext('2d')!;
          const sg = sctx.createRadialGradient(
            width * 0.5,
            height * 0.78,
            width * 0.04,
            width * 0.5,
            height * 0.78,
            width * 0.34
          );
          sg.addColorStop(0, 'rgba(0,0,0,0.58)');
          sg.addColorStop(0.55, 'rgba(0,0,0,0.22)');
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          sctx.save();
          sctx.translate(width * 0.5, height * 0.78);
          sctx.scale(1, 0.24);
          sctx.translate(-width * 0.5, -height * 0.78);
          sctx.fillStyle = sg;
          sctx.fillRect(0, 0, width, height);
          sctx.restore();

          return {
            width,
            height,
            facePlate,
            bevelDepth,
            outerRim,
            neonGlow,
            shadowPass: shadowCanvas,
          };
        } finally {
          holdoutMat.dispose();
          rimMeshes.forEach((m) => (m.visible = true));
          mainMeshes.forEach((m) => (m.visible = true));
          scene.background = prevBg;
          if (grid) grid.visible = prevGridVis;
          if (floorGroup) floorGroup.visible = prevFloorVis;
          renderer.setPixelRatio(prevPixelRatio);
          renderer.setSize(prevSize.x, prevSize.y, false);
          camera.aspect = prevAspect;
          camera.updateProjectionMatrix();
        }
      },

      exportObjString(): string {
        const textRoot = textRootRef.current;
        if (!textRoot) return '';
        const exporter = new OBJExporter();
        return exporter.parse(textRoot);
      },
      async exportGlbBlob(): Promise<Blob> {
        const textRoot = textRootRef.current;
        if (!textRoot) throw new Error('محرك العرض غير جاهز');
        const exporter = new GLTFExporter();
        const result = await exporter.parseAsync(textRoot, { binary: true, onlyVisible: true });
        if (!(result instanceof ArrayBuffer)) throw new Error('تعذر إنشاء ملف GLB');
        return new Blob([result], { type: 'model/gltf-binary' });
      },

      async renderTurntableSheet(frames: number, frameSize: number): Promise<string> {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        const textRoot = textRootRef.current;
        const floorGroup = floorGroupRef.current;
        const grid = gridHelperRef.current;
        if (!renderer || !scene || !camera || !textRoot) {
          throw new Error('WebGL scene not ready');
        }

        const cols = Math.ceil(Math.sqrt(frames));
        const rows = Math.ceil(frames / cols);
        const sheet = document.createElement('canvas');
        sheet.width = cols * frameSize;
        sheet.height = rows * frameSize;
        const sctx = sheet.getContext('2d')!;

        const prevSize = new THREE.Vector2();
        renderer.getSize(prevSize);
        const prevPixelRatio = renderer.getPixelRatio();
        const prevAspect = camera.aspect;
        const prevRotY = textRoot.rotation.y;
        const prevBg = scene.background;
        const prevFloorVis = floorGroup?.visible ?? true;
        const prevGridVis = grid?.visible ?? false;

        try {
          renderer.setPixelRatio(1);
          renderer.setSize(frameSize, frameSize, false);
          camera.aspect = 1;
          camera.updateProjectionMatrix();
          scene.background = null;
          renderer.setClearColor(0x000000, 0);
          if (floorGroup) floorGroup.visible = false;
          if (grid) grid.visible = false;

          for (let i = 0; i < frames; i++) {
            textRoot.rotation.y = prevRotY + (i / frames) * Math.PI * 2;
            renderer.clear();
            renderer.render(scene, camera);
            const col = i % cols;
            const row = Math.floor(i / cols);
            sctx.drawImage(renderer.domElement, col * frameSize, row * frameSize, frameSize, frameSize);
          }

          return sheet.toDataURL('image/png');
        } finally {
          textRoot.rotation.y = prevRotY;
          scene.background = prevBg;
          if (floorGroup) floorGroup.visible = prevFloorVis;
          if (grid) grid.visible = prevGridVis;
          renderer.setPixelRatio(prevPixelRatio);
          renderer.setSize(prevSize.x, prevSize.y, false);
          camera.aspect = prevAspect;
          camera.updateProjectionMatrix();
        }
      },
    }));

    // Studio background CSS gradients for all ready-made studio scenes
    const bgStyle: React.CSSProperties = (() => {
      switch (sceneSettings.background) {
        case 'royalGradient':
          return {
            background:
              'radial-gradient(ellipse at 50% 38%, #231e36 0%, #0e1018 55%, #07080c 100%)',
          };
        case 'cyberDark':
          return {
            background:
              'radial-gradient(ellipse at 50% 42%, #241046 0%, #090717 55%, #040309 100%)',
          };
        case 'studioLight':
          return {
            background:
              'radial-gradient(ellipse at 50% 40%, #ffffff 0%, #e5e9f2 65%, #cbd5e1 100%)',
          };
        case 'goldenSunset':
          return {
            background:
              'radial-gradient(ellipse at 50% 36%, #57300a 0%, #211206 52%, #0c0704 100%)',
          };
        case 'emeraldPalace':
          return {
            background:
              'radial-gradient(ellipse at 50% 38%, #0a4536 0%, #06211a 54%, #030e0b 100%)',
          };
        case 'crimsonStage':
          return {
            background:
              'radial-gradient(ellipse at 50% 38%, #591421 0%, #20090e 54%, #0c0406 100%)',
          };
        case 'oceanDepth':
          return {
            background:
              'radial-gradient(ellipse at 50% 38%, #0e3d66 0%, #071b33 55%, #030b17 100%)',
          };
        case 'violetHolo':
          return {
            background:
              'radial-gradient(ellipse at 50% 36%, #4c1d95 0%, #1c103b 52%, #090517 100%)',
          };
        case 'silverArch':
          return {
            background:
              'radial-gradient(ellipse at 50% 38%, #e2e8f0 0%, #94a3b8 58%, #334155 100%)',
          };
        case 'goldenRays':
          return {
            background:
              'conic-gradient(from 200deg at 50% 115%, #5a3206 0deg, #d4a017 18deg, #3a1f04 36deg, #f0c85a 54deg, #4a2a06 72deg, #d4a017 90deg, #3a1f04 108deg, #e8b830 126deg, #5a3206 144deg, #f5d06a 162deg, #3a1f04 180deg, #d4a017 198deg, #4a2a06 216deg, #f0c85a 234deg, #3a1f04 252deg, #d4a017 270deg, #5a3206 288deg, #f5d06a 306deg, #3a1f04 324deg, #d4a017 342deg, #5a3206 360deg)',
          };
        case 'dreamyPink':
          return {
            background:
              'radial-gradient(ellipse at 50% 35%, #f9a8d4 0%, #db2777 35%, #831843 70%, #2a0a1a 100%)',
          };
        case 'saleRays':
          return {
            background:
              'conic-gradient(from 200deg at 50% 115%, #4a0808 0deg, #dc2626 20deg, #7f1d1d 40deg, #f97316 60deg, #5a0a0a 80deg, #ef4444 100deg, #7f1d1d 120deg, #fb923c 140deg, #4a0808 160deg, #dc2626 180deg, #7f1d1d 200deg, #f97316 220deg, #5a0a0a 240deg, #ef4444 260deg, #7f1d1d 280deg, #fb923c 300deg, #4a0808 320deg, #dc2626 340deg, #4a0808 360deg)',
          };
        case 'aurora':
          return {
            background:
              'linear-gradient(180deg, #020810 0%, #051a1a 25%, #0a2e2a 40%, #1a3a1a 55%, #2a1a3a 75%, #0a0815 100%), radial-gradient(ellipse at 30% 30%, rgba(52,211,153,0.35) 0%, transparent 50%), radial-gradient(ellipse at 70% 40%, rgba(167,139,250,0.3) 0%, transparent 45%)',
          };
        case 'proSpotlight':
          return {
            background:
              'radial-gradient(ellipse 60% 50% at 50% 20%, #3a3a4a 0%, #1a1a24 30%, #0a0a10 70%, #000000 100%)',
          };
        case 'goldenBokeh':
          return {
            background:
              'radial-gradient(circle at 20% 30%, rgba(251,191,36,0.5) 0%, rgba(251,191,36,0.1) 8%, transparent 15%), radial-gradient(circle at 70% 25%, rgba(245,158,11,0.4) 0%, rgba(245,158,11,0.05) 10%, transparent 18%), radial-gradient(circle at 50% 60%, rgba(252,211,77,0.35) 0%, transparent 12%), radial-gradient(circle at 80% 70%, rgba(251,191,36,0.45) 0%, transparent 14%), radial-gradient(circle at 25% 75%, rgba(217,119,6,0.35) 0%, transparent 10%), radial-gradient(ellipse at 50% 50%, #3d2a0a 0%, #1a1105 50%, #0a0602 100%)',
          };
        case 'starryNight':
          return {
            background:
              'radial-gradient(1px 1px at 15% 25%, #ffffff 0%, transparent 100%), radial-gradient(1px 1px at 35% 15%, #e0e7ff 0%, transparent 100%), radial-gradient(1.5px 1.5px at 55% 35%, #ffffff 0%, transparent 100%), radial-gradient(1px 1px at 75% 20%, #c7d2fe 0%, transparent 100%), radial-gradient(1px 1px at 85% 45%, #ffffff 0%, transparent 100%), radial-gradient(1.5px 1.5px at 25% 55%, #e0e7ff 0%, transparent 100%), radial-gradient(1px 1px at 65% 65%, #ffffff 0%, transparent 100%), radial-gradient(1px 1px at 45% 75%, #c7d2fe 0%, transparent 100%), radial-gradient(1px 1px at 10% 70%, #ffffff 0%, transparent 100%), radial-gradient(1px 1px at 90% 80%, #e0e7ff 0%, transparent 100%), radial-gradient(ellipse at 50% 60%, #162040 0%, #0a1025 45%, #030610 100%)',
          };
        case 'dreamySky':
          return {
            background:
              'radial-gradient(ellipse at 30% 30%, #93c5fd 0%, transparent 45%), radial-gradient(ellipse at 75% 55%, #c4b5fd 0%, transparent 40%), radial-gradient(ellipse at 50% 80%, #fbcfe8 0%, transparent 45%), linear-gradient(180deg, #dbeafe 0%, #bfdbfe 30%, #c4b5fd 65%, #e9d5ff 100%)',
          };
        case 'emeraldRays':
          return {
            background:
              'conic-gradient(from 200deg at 50% 115%, #052e1a 0deg, #10b981 20deg, #064e3b 40deg, #34d399 60deg, #052e1a 80deg, #059669 100deg, #064e3b 120deg, #6ee7b7 140deg, #052e1a 160deg, #10b981 180deg, #064e3b 200deg, #34d399 220deg, #052e1a 240deg, #059669 260deg, #064e3b 280deg, #6ee7b7 300deg, #052e1a 320deg, #10b981 340deg, #052e1a 360deg)',
          };
        case 'redSpotlight':
          return {
            background:
              'radial-gradient(ellipse 65% 55% at 50% 25%, #dc2626 0%, #7f1d1d 30%, #3b0808 60%, #120202 100%)',
          };
        case 'neonBokeh':
          return {
            background:
              'radial-gradient(circle at 20% 35%, rgba(236,72,153,0.55) 0%, transparent 18%), radial-gradient(circle at 75% 30%, rgba(34,211,238,0.5) 0%, transparent 16%), radial-gradient(circle at 55% 65%, rgba(168,85,247,0.45) 0%, transparent 20%), radial-gradient(circle at 85% 75%, rgba(236,72,153,0.4) 0%, transparent 14%), radial-gradient(circle at 15% 75%, rgba(56,189,248,0.35) 0%, transparent 15%), radial-gradient(ellipse at 50% 50%, #1a0a2e 0%, #0d0618 50%, #050209 100%)',
          };
        case 'midnightBlue':
          return { background: 'radial-gradient(ellipse at 50% 35%, #1e3a8a 0%, #0b1e4a 45%, #030814 100%)' };
        case 'sunsetBeach':
          return { background: 'linear-gradient(180deg, #fb923c 0%, #f97316 22%, #ec4899 48%, #7c2d12 72%, #1a0a05 100%)' };
        case 'royalPurple':
          return { background: 'radial-gradient(ellipse at 50% 35%, #7c3aed 0%, #3b0764 45%, #12051f 100%)' };
        case 'steelStudio':
          return { background: 'radial-gradient(ellipse at 50% 30%, #9aa3b2 0%, #5b6472 30%, #2f3540 65%, #15181d 100%)' };
        case 'tealGlow':
          return { background: 'radial-gradient(ellipse at 50% 40%, #2dd4bf 0%, #0f766e 35%, #042f2e 70%, #021414 100%)' };
        case 'warmConcrete':
          return { background: 'radial-gradient(ellipse at 50% 35%, #d6ccc2 0%, #a8a29e 35%, #57534e 70%, #1c1917 100%)' };
        case 'desertGold':
          return { background: 'linear-gradient(180deg, #fde68a 0%, #f59e0b 30%, #b45309 55%, #451a03 100%)' };
        case 'iceCrystal':
          return { background: 'radial-gradient(ellipse at 50% 35%, #ffffff 0%, #dbeafe 30%, #93c5fd 65%, #60a5fa 100%)' };
        case 'mochaStudio':
          return { background: 'radial-gradient(ellipse at 50% 35%, #7c5a45 0%, #3f2d23 45%, #1a120e 100%)' };
        case 'electricLime':
          return { background: 'radial-gradient(ellipse at 50% 35%, #d9f99d 0%, #65a30d 35%, #1a2e05 70%, #0a1202 100%)' };
        case 'transparent':
          return {};
        default:
          return {
            background:
              'radial-gradient(ellipse at 50% 42%, #151924 0%, #0b0d13 65%, #06070a 100%)',
          };
      }
    })();

    const activeLayer = layers.find((l) => l.id === activeLayerId);

    return (
      <div
        className={`relative w-full h-full overflow-hidden ${
          sceneSettings.background === 'transparent' ? 'checker-bg' : ''
        }`}
        style={bgStyle}
      >
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Subtle active layer badge (top-right inside RTL viewport) */}
        {activeLayer && (
          <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded-full bg-[#12141C]/80 backdrop-blur-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 shadow-lg">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            <span className="text-slate-400">الطبقة النشطة:</span>
            <span className="font-bold text-amber-200 max-w-[160px] truncate">
              {activeLayer.text}
            </span>
          </div>
        )}
      </div>
    );
  }
);

Viewport3D.displayName = 'Viewport3D';
