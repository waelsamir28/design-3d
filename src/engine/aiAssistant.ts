import {
  MaterialConfig,
  SceneSettings,
  StudioLighting,
  SurfaceTextureType,
  TextLayer,
  WarpConfig,
} from '../types/studio';
import { DEFAULT_LIGHTING, makeMat } from '../data/presets';

export interface AiGenerationResult {
  summary: string;
  tags: string[];
  layerPatch: Partial<TextLayer>;
  lighting: StudioLighting;
  scenePatch: Partial<SceneSettings>;
  suggestedText?: string;
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function generateOfflineSmartStyle(promptRaw: string, currentText: string): AiGenerationResult {
  const p = promptRaw.toLowerCase().trim();
  const tags: string[] = [];

  // Defaults
  let fontFamily = 'Cairo';
  let fontWeight = 900;
  let faceColor = '#ffd166';
  let sideColor = '#b45309';
  let rimColor = '#181a24';
  let metalness = 0.9;
  let roughness = 0.16;
  let clearcoat = 0.85;
  let emissiveColor = '#000000';
  let emissiveIntensity = 0;
  let texture: SurfaceTextureType = 'smooth';
  let rimTexture: SurfaceTextureType = 'smooth';
  let outerRimEnabled = true;
  let outerRimWidth = 0.14;
  let depth = 0.62;
  let bevelThickness = 0.1;
  let bevelSize = 0.065;
  let bevelSegments = 8;
  let warp: WarpConfig = { mode: 'none', amount: 0, frequency: 1.1 };
  let lighting: StudioLighting = { ...DEFAULT_LIGHTING };
  let scenePatch: Partial<SceneSettings> = {
    floor: 'marble',
    background: 'royalGradient',
    floorColor: '#12141c',
  };
  let suggestedText: string | undefined;

  // Theme matching
  const isFire = hasAny(p, ['نار', 'ناري', 'حريق', 'لهب', 'fire', 'flame', 'magma', 'inferno']);
  const isNeon = hasAny(p, ['نيون', 'سايبر', 'مستقبل', 'ألعاب', 'بطولة', 'قيمنق', 'جيم', 'cyber', 'neon', 'esports', 'gaming']);
  const isGold = hasAny(p, ['ذهب', 'ذهبي', 'ملكي', 'فاخر', 'فخم', 'فخامة', 'gold', 'luxury', 'royal', 'vip']);
  const isSale = hasAny(p, ['تخفيض', 'خصم', 'عرض', 'عروض', 'مبيعات', 'تسوق', 'جمعة', 'sale', 'offer', 'discount', 'shop']);
  const isCandy = hasAny(p, ['كاندي', 'حلوى', 'حلويات', 'أطفال', 'مرح', 'وردي', 'بمبي', 'طفل', 'candy', 'pink', 'sweet', 'kids', 'playful']);
  const isIslamic = hasAny(p, ['رمضان', 'عيد', 'إسلامي', 'تراث', 'زخرف', 'قرآن', 'مسجد', 'خط عربي', 'islamic', 'ramadan', 'eid', 'heritage']);
  const isWater = hasAny(p, ['ماء', 'مائي', 'بحر', 'صيف', 'منعش', 'ثلج', 'جليد', 'أزرق سماوي', 'water', 'aqua', 'ice', 'fresh', 'summer']);
  const isCorporate = hasAny(p, ['شركة', 'شركات', 'هوية', 'شعار', 'أعمال', 'معماري', 'احترافي', 'بزنس', 'corporate', 'brand', 'business', 'clean', 'minimal']);
  const isCarbon = hasAny(p, ['كربون', 'سيارات', 'سباق', 'رياضي', 'أسود', 'carbon', 'racing', 'sport', 'dark', 'black']);
  const isSilver = hasAny(p, ['فضي', 'فضة', 'كروم', 'ألماس', 'بلاتين', 'معدن', 'silver', 'chrome', 'diamond', 'platinum', 'steel']);
  const isGlitter = hasAny(p, ['جليتر', 'بريق', 'لامع', 'احتفال', 'حفل', 'زفاف', 'glitter', 'sparkle', 'party']);

  // Priority combination builder
  if (isNeon && !isFire) {
    fontFamily = 'Changa';
    fontWeight = 800;
    faceColor = '#00f5ff';
    sideColor = '#1e1b4b';
    rimColor = '#ff008c';
    metalness = 0.5;
    roughness = 0.16;
    emissiveColor = '#00e5ff';
    emissiveIntensity = 1.3;
    warp = { mode: 'skew', amount: 0.24, frequency: 1 };
    lighting = {
      keyLight: { color: '#38bdf8', intensity: 2.6, angle: 38, elevation: 36 },
      fillLight: { color: '#ec4899', intensity: 2.2, angle: -52, elevation: 20 },
      rimLight: { color: '#a855f7', intensity: 3.1, angle: 165, elevation: 28 },
      ambientIntensity: 0.26,
      aoDepth: 0.48,
      envIntensity: 1.0,
      bloomEnabled: true,
      bloomStrength: 0.78,
      bloomRadius: 0.65,
      bloomThreshold: 0.54,
    };
    scenePatch = { floor: 'marble', background: 'cyberDark', floorColor: '#090717' };
    tags.push('توهج نيون سايبربانك', 'إضاءة ليلية مزدوجة', 'ميلان سرعة');
    suggestedText = 'بطولة الأبطال';
  } else if (isFire) {
    fontFamily = 'Lalezar';
    fontWeight = 400;
    faceColor = '#ff5100';
    sideColor = '#fbbf24';
    rimColor = '#18181b';
    metalness = 0.72;
    roughness = 0.2;
    emissiveColor = '#ff2a00';
    emissiveIntensity = 0.95;
    texture = 'diamond';
    rimTexture = 'carbon';
    depth = 0.74;
    outerRimWidth = 0.16;
    warp = { mode: 'bulge', amount: 0.38, frequency: 1 };
    lighting = {
      keyLight: { color: '#ffedd5', intensity: 3.2, angle: 35, elevation: 40 },
      fillLight: { color: '#ef4444', intensity: 1.9, angle: -50, elevation: 15 },
      rimLight: { color: '#f97316', intensity: 3.2, angle: 165, elevation: 28 },
      ambientIntensity: 0.3,
      aoDepth: 0.52,
      envIntensity: 1.1,
      bloomEnabled: true,
      bloomStrength: 0.65,
      bloomRadius: 0.55,
      bloomThreshold: 0.6,
    };
    scenePatch = { floor: 'podium', background: 'obsidian', floorColor: '#1b0a08' };
    tags.push('تأثير ناري مشع', 'خامة ألماسية وكربون', 'تضخم سينمائي');
    suggestedText = 'بطولة النار';
  } else if (isCandy) {
    fontFamily = 'Marhey';
    fontWeight = 700;
    faceColor = '#ff4da6';
    sideColor = '#38bdf8';
    rimColor = '#ffffff';
    metalness = 0.05;
    roughness = 0.08;
    clearcoat = 1.0;
    bevelThickness = 0.15;
    bevelSize = 0.09;
    bevelSegments = 10;
    outerRimWidth = 0.16;
    warp = { mode: 'wave', amount: 0.4, frequency: 1.1 };
    lighting = {
      ...DEFAULT_LIGHTING,
      keyLight: { color: '#ffffff', intensity: 3.1, angle: 35, elevation: 48 },
      fillLight: { color: '#fbcfe8', intensity: 1.7, angle: -45, elevation: 25 },
      rimLight: { color: '#7dd3fc', intensity: 2.3, angle: 165, elevation: 35 },
      ambientIntensity: 0.62,
      bloomEnabled: true,
      bloomStrength: 0.25,
    };
    scenePatch = { floor: 'podium', background: 'studioLight', floorColor: '#fce7f3' };
    tags.push('طلاء كاندي زجاجي', 'حواف ناعمة 10 درجات', 'موجة مرحة');
    suggestedText = 'عالم الحلويات';
  } else if (isIslamic) {
    fontFamily = 'Amiri';
    fontWeight = 700;
    faceColor = '#f7c844';
    sideColor = '#047857';
    rimColor = '#064e3b';
    metalness = 0.92;
    roughness = 0.18;
    texture = 'islamic';
    rimTexture = 'islamic';
    bevelSegments = 9;
    warp = { mode: 'arc', amount: 0.26, frequency: 1 };
    lighting = {
      ...DEFAULT_LIGHTING,
      fillLight: { color: '#34d399', intensity: 1.35, angle: -55, elevation: 22 },
      rimLight: { color: '#fbbf24', intensity: 2.7, angle: 165, elevation: 30 },
    };
    scenePatch = { floor: 'podium', background: 'obsidian', floorColor: '#07221b' };
    tags.push('زخرفة إسلامية هندسية', 'ذهب وزمرد تراثي', 'انحناء قوسي');
    suggestedText = 'رمضان كريم';
  } else if (isWater) {
    fontFamily = 'Marhey';
    fontWeight = 700;
    faceColor = '#06b6d4';
    sideColor = '#0284c7';
    rimColor = '#e0f2fe';
    metalness = 0.18;
    roughness = 0.08;
    clearcoat = 1.0;
    texture = 'water';
    bevelThickness = 0.13;
    bevelSegments = 10;
    warp = { mode: 'flag', amount: 0.34, frequency: 1.0 };
    lighting = {
      ...DEFAULT_LIGHTING,
      fillLight: { color: '#67e8f9', intensity: 1.6, angle: -50, elevation: 22 },
      rimLight: { color: '#bae6fd', intensity: 2.6, angle: 165, elevation: 34 },
    };
    scenePatch = { floor: 'marble', background: 'royalGradient', floorColor: '#082032' };
    tags.push('قطرات ماء 3D', 'لمعان زجاجي نقي', 'تموج مائي');
    suggestedText = 'انتعاش الصيف';
  } else if (isSale && !isGold) {
    fontFamily = 'Lalezar';
    fontWeight = 400;
    faceColor = '#ef4444';
    sideColor = '#facc15';
    rimColor = '#fde047';
    metalness = 0.25;
    roughness = 0.15;
    clearcoat = 1.0;
    depth = 0.72;
    outerRimWidth = 0.17;
    warp = { mode: 'bulge', amount: 0.42, frequency: 1 };
    lighting = {
      ...DEFAULT_LIGHTING,
      fillLight: { color: '#fca5a5', intensity: 1.3, angle: -48, elevation: 18 },
      rimLight: { color: '#facc15', intensity: 2.8, angle: 165, elevation: 28 },
    };
    scenePatch = { floor: 'podium', background: 'royalGradient', floorColor: '#1f0b0e' };
    tags.push('إطار إعلاني سينمائي', 'ألوان عروض خاطفة', 'بروز عميق');
    suggestedText = 'خصم 70%';
  } else if (isCorporate) {
    fontFamily = 'Noto Kufi Arabic';
    fontWeight = 900;
    faceColor = '#e2e8f0';
    sideColor = '#2563eb';
    rimColor = '#0f172a';
    metalness = 0.92;
    roughness = 0.22;
    texture = 'brushed';
    outerRimEnabled = false;
    depth = 0.5;
    bevelThickness = 0.07;
    bevelSize = 0.045;
    bevelSegments = 8;
    lighting = {
      ...DEFAULT_LIGHTING,
      keyLight: { color: '#ffffff', intensity: 3.1, angle: 40, elevation: 45 },
      fillLight: { color: '#60a5fa', intensity: 1.4, angle: -55, elevation: 25 },
      rimLight: { color: '#93c5fd', intensity: 2.1, angle: 170, elevation: 30 },
      bloomEnabled: false,
    };
    scenePatch = { floor: 'marble', background: 'obsidian', floorColor: '#0c1425' };
    tags.push('معدن تيتانيوم مصقول', 'هوية شركات نظيفة', 'إضاءة استوديو متوازنة');
    suggestedText = 'رؤية المستقبل';
  } else {
    // Luxury Royal Gold default & combined Gold + Sale
    fontFamily = isSale ? 'Lalezar' : 'Cairo';
    fontWeight = isSale ? 400 : 900;
    faceColor = '#ffd466';
    sideColor = '#b4690e';
    rimColor = '#181512';
    metalness = 0.95;
    roughness = 0.13;
    clearcoat = 0.95;
    texture = 'brushed';
    rimTexture = 'carbon';
    depth = isSale ? 0.68 : 0.6;
    bevelThickness = 0.11;
    bevelSize = 0.068;
    bevelSegments = 9;
    if (isSale) {
      warp = { mode: 'arc', amount: 0.28, frequency: 1 };
      suggestedText = 'عروض ذهبية';
      tags.push('تخفيضات فاخرة', 'انحناء إعلاني قوسي');
    } else {
      suggestedText = 'فخامة ملكية';
    }
    tags.push('ذهب مصقول 24K', 'إطار خارجي كربوني', 'رخام استوديو عاكس');
  }

  // Secondary texture & material modifiers that stack intelligently!
  if (isCarbon) {
    texture = 'carbon';
    faceColor = '#27272a';
    metalness = 0.82;
    tags.push('ألياف كربونية سداسية');
  }
  if (isSilver) {
    faceColor = '#f1f5f9';
    sideColor = '#94a3b8';
    metalness = 0.98;
    roughness = 0.09;
    texture = hasAny(p, ['ألماس', 'diamond']) ? 'diamond' : 'brushed';
    tags.push('كروم وبلاتينيوم لامع');
  }
  if (isGlitter) {
    texture = 'glitter';
    tags.push('بريق جليتر متلألئ');
  }
  if (hasAny(p, ['قوس', 'منحني', 'arc'])) {
    warp = { mode: 'arc', amount: 0.38, frequency: 1 };
    tags.push('انحناء قوسي 3D');
  } else if (hasAny(p, ['موج', 'متموج', 'wave'])) {
    warp = { mode: 'wave', amount: 0.45, frequency: 1.2 };
    tags.push('موجة حركية');
  } else if (hasAny(p, ['التواء', 'حلزوني', 'twist'])) {
    warp = { mode: 'twist', amount: 0.4, frequency: 1 };
    tags.push('التواء ثلاثي الأبعاد');
  }

  // Extract explicit color overrides if requested
  if (hasAny(p, ['أحمر', 'red']) && !isFire && !isSale) {
    faceColor = '#ef4444';
    sideColor = '#991b1b';
  } else if (hasAny(p, ['أخضر', 'زمرد', 'green', 'emerald']) && !isIslamic) {
    faceColor = '#10b981';
    sideColor = '#047857';
  } else if (hasAny(p, ['بنفسجي', 'أرجواني', 'purple', 'violet'])) {
    faceColor = '#a855f7';
    sideColor = '#581c87';
    lighting.rimLight.color = '#e879f9';
  } else if (hasAny(p, ['أزرق', 'blue']) && !isWater && !isCorporate) {
    faceColor = '#3b82f6';
    sideColor = '#1d4ed8';
  }

  const faceMaterial: MaterialConfig = makeMat({
    color: faceColor,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: Math.max(0.03, roughness * 0.5),
    emissiveColor,
    emissiveIntensity,
    texture,
    textureScale: texture === 'glitter' ? 2.2 : 1.5,
    bumpScale: texture === 'water' || texture === 'islamic' ? 0.055 : 0.035,
  });

  const sideMaterial: MaterialConfig = makeMat({
    color: sideColor,
    metalness: Math.min(0.96, metalness + 0.05),
    roughness: Math.min(0.4, roughness + 0.06),
    clearcoat: 0.7,
    emissiveColor: isNeon ? '#4f46e5' : isFire ? '#f97316' : '#000000',
    emissiveIntensity: isNeon ? 0.4 : isFire ? 0.45 : 0,
  });

  const rimMaterial: MaterialConfig = makeMat({
    color: rimColor,
    metalness: isCandy ? 0.08 : 0.85,
    roughness: isCandy ? 0.1 : 0.2,
    clearcoat: 0.92,
    emissiveColor: isNeon ? '#ff007f' : '#000000',
    emissiveIntensity: isNeon ? 1.05 : 0,
    texture: rimTexture,
    textureScale: 1.8,
    bumpScale: 0.04,
  });

  const summary = `تم توليد تصميم مخصص بنجاح باستخدام المحرك الذكي (${tags.slice(0, 3).join(' • ')}) مع ضبط الإضاءة ثلاثية النقاط وتنعيم الحواف (${bevelSegments} درجات) وتطبيق الخامات الفيزيائية على "${currentText}".`;

  return {
    summary,
    tags,
    suggestedText,
    layerPatch: {
      fontFamily,
      fontWeight,
      geometry: {
        depth,
        bevelThickness,
        bevelSize,
        bevelSegments,
        outerRimEnabled,
        outerRimWidth,
        outerRimDepth: Math.max(0.28, depth * 0.8),
        outerRimOffsetZ: -depth * 0.45,
      },
      faceMaterial,
      sideMaterial,
      rimMaterial,
      warp,
    },
    lighting,
    scenePatch,
  };
}
