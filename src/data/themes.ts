import { StudioThemeId } from '../types/studio';

export interface StudioThemeDef {
  id: StudioThemeId;
  name: string;
  emoji: string;
  swatch: string;
  isLight?: boolean;
}

export const STUDIO_THEMES: StudioThemeDef[] = [
  {
    id: 'obsidian-gold',
    name: 'أوبسيديان ذهبي ملكي',
    emoji: '👑',
    swatch: 'linear-gradient(135deg, #12141c 0%, #f5b942 100%)',
  },
  {
    id: 'cyber-violet',
    name: 'سايبربانك نيون بنفسجي',
    emoji: '🌌',
    swatch: 'linear-gradient(135deg, #160c2e 0%, #c084fc 50%, #22d3ee 100%)',
  },
  {
    id: 'emerald-royal',
    name: 'زمرد ملكي تراثي',
    emoji: '🕌',
    swatch: 'linear-gradient(135deg, #071e19 0%, #10b981 60%, #fbbf24 100%)',
  },
  {
    id: 'crimson-cinema',
    name: 'روبي سينمائي درامي',
    emoji: '🎬',
    swatch: 'linear-gradient(135deg, #1c0b10 0%, #f43f5e 60%, #fb923c 100%)',
  },
  {
    id: 'sapphire-ocean',
    name: 'سافاير محيطي أزرق',
    emoji: '🌊',
    swatch: 'linear-gradient(135deg, #091326 0%, #38bdf8 100%)',
  },
  {
    id: 'titanium-light',
    name: 'تيتانيوم فاتح معماري',
    emoji: '🏛️',
    swatch: 'linear-gradient(135deg, #f1f5f9 0%, #6366f1 100%)',
    isLight: true,
  },
];
