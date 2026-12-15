export type SurfaceTextureType =
  | 'smooth'
  | 'brushed'
  | 'carbon'
  | 'glitter'
  | 'water'
  | 'diamond'
  | 'islamic'
  | 'hammered'
  | 'roughStone'
  | 'marble'
  | 'wood'
  | 'leather'
  | 'concrete'
  | 'fabric'
  | 'circuit'
  | 'dots'
  | 'waves'
  | 'scratches'
  | 'snakeSkin'
  | 'honeycomb'
  | 'bricks'
  | 'denim';

export type WarpMode = 'none' | 'arc' | 'skew' | 'wave' | 'twist' | 'flag' | 'bulge';

export type FloorType = 'marble' | 'podium' | 'shadowCatcher' | 'none';

export type StudioBgType =
  | 'obsidian'
  | 'royalGradient'
  | 'cyberDark'
  | 'studioLight'
  | 'goldenSunset'
  | 'emeraldPalace'
  | 'crimsonStage'
  | 'oceanDepth'
  | 'violetHolo'
  | 'silverArch'
  | 'goldenRays'
  | 'dreamyPink'
  | 'saleRays'
  | 'aurora'
  | 'proSpotlight'
  | 'goldenBokeh'
  | 'starryNight'
  | 'dreamySky'
  | 'emeraldRays'
  | 'redSpotlight'
  | 'neonBokeh'
  | 'midnightBlue'
  | 'sunsetBeach'
  | 'royalPurple'
  | 'steelStudio'
  | 'tealGlow'
  | 'warmConcrete'
  | 'desertGold'
  | 'iceCrystal'
  | 'mochaStudio'
  | 'electricLime'
  | 'transparent';

export type PresetCategory =
  | 'luxury'
  | 'metallic'
  | 'rough'
  | 'retail'
  | 'gaming'
  | 'candy'
  | 'corporate'
  | 'neon'
  | 'extrusion'
  | 'glass'
  | 'creative'
  | 'user';

export type StudioThemeId =
  | 'obsidian-gold'
  | 'cyber-violet'
  | 'emerald-royal'
  | 'crimson-cinema'
  | 'sapphire-ocean'
  | 'titanium-light';

export interface MaterialConfig {
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  emissiveColor: string;
  emissiveIntensity: number;
  texture: SurfaceTextureType;
  textureScale: number;
  bumpScale: number;
}

export interface GeometryConfig {
  depth: number;
  bevelThickness: number;
  bevelSize: number;
  bevelSegments: number; // 1 to 16
  bevelOffset?: number;
  curveSegments?: number;
  outerRimEnabled: boolean;
  outerRimWidth: number;
  outerRimDepth: number;
  outerRimOffsetZ: number;
}

export interface WarpConfig {
  mode: WarpMode;
  amount: number;
  frequency: number;
}

export interface TextLayer {
  id: string;
  text: string;
  fontFamily: string;
  fontWeight: number;
  visible: boolean;
  position: [number, number, number];
  rotation: [number, number, number]; // degrees
  scale: number;
  letterSpacing: number;
  geometry: GeometryConfig;
  faceMaterial: MaterialConfig;
  sideMaterial: MaterialConfig;
  rimMaterial: MaterialConfig;
  warp: WarpConfig;
}

export interface LightConfig {
  color: string;
  intensity: number;
  angle: number; // degrees around Y
  elevation: number; // degrees
}

export interface StudioLighting {
  keyLight: LightConfig;
  fillLight: LightConfig;
  rimLight: LightConfig;
  ambientIntensity: number;
  aoDepth: number; // Cavity darkness / AO strength
  envIntensity: number;
  bloomEnabled: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  shadowIntensity?: number;
  exposure?: number;
}

export interface SceneSettings {
  floor: FloorType;
  floorColor: string;
  floorReflectivity: number;
  background: StudioBgType;
  cameraFov: number;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  shineSweep: boolean;
  shineSpeed?: number;
  sceneRotation: [number, number, number];
}

export interface StudioProject {
  version: string;
  layers: TextLayer[];
  activeLayerId: string;
  lighting: StudioLighting;
  scene: SceneSettings;
}

export interface CustomFontItem {
  id: string;
  name: string;
  family: string;
  weight: number;
  category: 'arabic' | 'latin' | 'custom';
  sample: string;
}

export interface StudioPreset {
  id: string;
  name: string;
  nameEn: string;
  category: PresetCategory;
  previewGradient: string;
  accentColor: string;
  badge: string;
  isPro?: boolean;
  sampleLayers: Array<{
    text: string;
    fontFamily: string;
    fontWeight: number;
    position: [number, number, number];
    rotation?: [number, number, number];
    scale: number;
    geometry: GeometryConfig;
    faceMaterial: MaterialConfig;
    sideMaterial: MaterialConfig;
    rimMaterial: MaterialConfig;
    warp: WarpConfig;
  }>;
  lighting: StudioLighting;
  scene: Partial<SceneSettings>;
}

export interface ReadyScenePreset {
  id: string;
  name: string;
  desc: string;
  previewGradient: string;
  isPro?: boolean;
  scene: Partial<SceneSettings>;
  lightingPatch?: Partial<StudioLighting>;
}
