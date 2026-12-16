import { CustomFontItem } from '../types/studio';

export const BUILTIN_FONTS: CustomFontItem[] = [
  // Curated Arabic Luxury & Display Fonts
  {
    id: 'cairo',
    name: 'كايرو (Cairo Black)',
    family: 'Cairo',
    weight: 900,
    category: 'arabic',
    sample: 'تصميم ثلاثي الأبعاد',
  },
  {
    id: 'lalezar',
    name: 'لاليزار إعلاني (Lalezar)',
    family: 'Lalezar',
    weight: 400,
    category: 'arabic',
    sample: 'عروض ضخمة',
  },
  {
    id: 'changa',
    name: 'شانجا هندسي (Changa)',
    family: 'Changa',
    weight: 800,
    category: 'arabic',
    sample: 'قوة وفخامة',
  },
  {
    id: 'amiri',
    name: 'أميري كلاسيك (Amiri)',
    family: 'Amiri',
    weight: 700,
    category: 'arabic',
    sample: 'أصالة وتراث',
  },
  {
    id: 'marhey',
    name: 'مرحي كرتوني (Marhey)',
    family: 'Marhey',
    weight: 700,
    category: 'arabic',
    sample: 'مرح وحلويات',
  },
  {
    id: 'reem-kufi',
    name: 'ريم كوفي (Reem Kufi)',
    family: 'Reem Kufi',
    weight: 700,
    category: 'arabic',
    sample: 'هوية كوفية',
  },
  {
    id: 'rubik',
    name: 'روبيك عريض (Rubik Black)',
    family: 'Rubik',
    weight: 900,
    category: 'arabic',
    sample: 'عنوان عريض قوي',
  },
  {
    id: 'el-messiri',
    name: 'المسيري مزخرف (El Messiri)',
    family: 'El Messiri',
    weight: 700,
    category: 'arabic',
    sample: 'لمسة فنية أنيقة',
  },
  {
    id: 'almarai',
    name: 'المراعي عصري (Almarai)',
    family: 'Almarai',
    weight: 800,
    category: 'arabic',
    sample: 'عنوان حديث',
  },
  {
    id: 'tajawal',
    name: 'تجول أنيق (Tajawal)',
    family: 'Tajawal',
    weight: 900,
    category: 'arabic',
    sample: 'بساطة راقية',
  },
  {
    id: 'noto-kufi',
    name: 'نوتو كوفي (Noto Kufi)',
    family: 'Noto Kufi Arabic',
    weight: 900,
    category: 'arabic',
    sample: 'شعارات شركات',
  },
  // Global Latin Display Fonts
  {
    id: 'anton',
    name: 'Anton Impact',
    family: 'Anton',
    weight: 400,
    category: 'latin',
    sample: 'MEGA SALE',
  },
  {
    id: 'montserrat',
    name: 'Montserrat Black',
    family: 'Montserrat',
    weight: 900,
    category: 'latin',
    sample: 'BOLD IMPACT',
  },
  {
    id: 'oswald',
    name: 'Oswald Wide Bold',
    family: 'Oswald',
    weight: 700,
    category: 'latin',
    sample: 'POWER TITLE',
  },
  {
    id: 'russo-one',
    name: 'Russo One Tech',
    family: 'Russo One',
    weight: 400,
    category: 'latin',
    sample: 'FUTURE TECH',
  },
  {
    id: 'bebas',
    name: 'Bebas Neue Cinema',
    family: 'Bebas Neue',
    weight: 400,
    category: 'latin',
    sample: 'CINEMA 3D',
  },
  {
    id: 'righteous',
    name: 'Righteous Cyber',
    family: 'Righteous',
    weight: 400,
    category: 'latin',
    sample: 'ESPORTS PRO',
  },
  {
    id: 'cinzel',
    name: 'Cinzel Royal Serif',
    family: 'Cinzel',
    weight: 900,
    category: 'latin',
    sample: 'ROYAL GOLD',
  },
  {
    id: 'outfit',
    name: 'Outfit Modern Brand',
    family: 'Outfit',
    weight: 900,
    category: 'latin',
    sample: 'STUDIO 3D',
  },
];

// Expand the curated browser library to a 50-entry Arabic/Latin selection.
const EXTRA_FONT_FAMILIES = [
  ['Cairo', 'كايرو هندسي'], ['Tajawal', 'تجول عصري'], ['Changa', 'شانجا قوي'], ['Amiri', 'أميري كلاسيكي'],
  ['Rubik', 'روبيك دائري'], ['Outfit', 'أوتفت حديث'], ['Anton', 'أنتون عريض'], ['Cinzel', 'سينزل ملكي'],
  ['Lalezar', 'لاليزار إعلاني'], ['Noto Sans Arabic', 'نوتو عربي'], ['Noto Serif Arabic', 'نوتو عربي سيريف'],
  ['El Messiri', 'المسيري أنيق'], ['Almarai', 'المراعي واضح'], ['Reem Kufi', 'ريم كوفي'], ['Marhey', 'مرحي مرح'],
  ['Playfair Display', 'بلاي فير كلاسيكي'], ['Montserrat', 'مونتسيرات عصري'], ['Oswald', 'أوزوالد مكثف'],
  ['Righteous', 'رايتيوس هندسي'], ['Merriweather', 'مريويذر سيريف'], ['Roboto', 'روبوتو نظيف'],
  ['Lora', 'لورا تحريري'], ['Space Grotesk', 'سبيس جروتسك تقني'], ['DM Sans', 'دي إم سانس'],
  ['Fira Sans', 'فيرا سانس'], ['Archivo Black', 'أرشيفو ثقيل'], ['Bebas Neue', 'بيباس إعلاني'],
  ['Cormorant Garamond', 'كورمورانت فاخر'], ['Exo 2', 'إكسو تقني'], ['Ubuntu', 'أوبونتو ودي'],
  ['Noto Naskh Arabic', 'نوتو نسخ'],
] as const;
for (const [family, label] of EXTRA_FONT_FAMILIES) {
  if (BUILTIN_FONTS.length >= 50) break;
  BUILTIN_FONTS.push({ id: `catalog-${BUILTIN_FONTS.length + 1}`, name: `${label} (${family})`, family, weight: 700, category: /Arabic|Cairo|Tajawal|Changa|Amiri|Rubik|Lalezar|Messiri|Almarai|Kufi|Marhey/.test(family) ? 'arabic' : 'latin', sample: 'تصميم 3D • BRAND' });
}

export async function loadCustomFontFile(file: File): Promise<CustomFontItem> {
  const buffer = await file.arrayBuffer();
  const cleanName = file.name.replace(/\.(ttf|otf|woff2?|TTF|OTF)$/i, '').replace(/[^a-zA-Z0-9\u0600-\u06FF\s_-]/g, '');
  const uniqueFamily = `CustomFont_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const fontFace = new FontFace(uniqueFamily, buffer);
  const loaded = await fontFace.load();
  document.fonts.add(loaded);

  return {
    id: uniqueFamily,
    name: `${cleanName} (مخصص)`,
    family: uniqueFamily,
    weight: 700,
    category: 'custom',
    sample: 'خط مخصص ABC',
  };
}

export async function ensureFontLoaded(family: string, weight: number): Promise<void> {
  try {
    await document.fonts.load(`${weight} 64px "${family}"`, 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي ABC 123');
  } catch {
    // Fallback silently if browser rejects font load check
  }
}
