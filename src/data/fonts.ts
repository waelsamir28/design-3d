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
