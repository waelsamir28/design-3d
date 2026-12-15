import React, { useState } from 'react';
import { Box, ImageIcon, Palette, Sun, Waves } from 'lucide-react';
import {
  FloorType,
  MaterialConfig,
  ReadyScenePreset,
  SceneSettings,
  StudioBgType,
  StudioLighting,
  SurfaceTextureType,
  TextLayer,
  WarpMode,
} from '../types/studio';
import { READY_SCENE_PRESETS } from '../data/presets';
import {
  ColorField,
  SectionCard,
  SliderField,
  ToggleSwitch,
} from './StudioControls';

export type InspectorTab = 'geometry' | 'materials' | 'lighting' | 'warp';

interface LeftInspectorProps {
  activeLayer: TextLayer;
  lighting: StudioLighting;
  scene: SceneSettings;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onUpdateLighting: (patch: Partial<StudioLighting>) => void;
  onUpdateScene: (patch: Partial<SceneSettings>) => void;
  onApplyReadyScene: (preset: ReadyScenePreset) => void;
}

const SURFACE_TEXTURES: Array<{
  id: SurfaceTextureType;
  label: string;
  emoji: string;
  desc: string;
}> = [
  { id: 'smooth', label: 'ناعم مصقول', emoji: '✨', desc: 'لمعان نقي' },
  { id: 'brushed', label: 'معدن مصقول', emoji: '🔩', desc: 'Brushed Metal' },
  { id: 'carbon', label: 'ألياف كربون', emoji: '⬡', desc: 'Carbon Hex' },
  { id: 'glitter', label: 'بريق وجليتر', emoji: '💫', desc: 'Pixel Glitter' },
  { id: 'roughStone', label: 'خشن صخري', emoji: '🪨', desc: 'Rough Stone' },
  { id: 'wood', label: 'خشب منحوت', emoji: '🪵', desc: 'Luxury Wood' },
  { id: 'hammered', label: 'معدن مطروق', emoji: '🔨', desc: 'Hammered Gold' },
  { id: 'marble', label: 'رخام بعروق', emoji: '🏛️', desc: 'Luxury Marble' },
  { id: 'leather', label: 'جلد طبيعي', emoji: '👜', desc: 'Fine Leather' },
  { id: 'water', label: 'قطرات ماء 3D', emoji: '💧', desc: 'Water Drops' },
  { id: 'diamond', label: 'صفائح ألماسية', emoji: '💎', desc: 'Diamond Plate' },
  { id: 'islamic', label: 'زخرفة إسلامية', emoji: '🕌', desc: 'Islamic Pattern' },
  { id: 'concrete', label: 'خرسانة', emoji: '🧱', desc: 'Concrete' },
  { id: 'fabric', label: 'نسيج قماشي', emoji: '🧵', desc: 'Fabric Weave' },
  { id: 'circuit', label: 'دوائر إلكترونية', emoji: '🔌', desc: 'Circuit Board' },
  { id: 'dots', label: 'نقاط هالف تون', emoji: '⚪', desc: 'Halftone Dots' },
  { id: 'waves', label: 'تموجات', emoji: '🌊', desc: 'Waves Pattern' },
  { id: 'scratches', label: 'خدوش معدنية', emoji: '⚙️', desc: 'Scratched Metal' },
  { id: 'snakeSkin', label: 'جلد ثعبان', emoji: '🐍', desc: 'Snake Skin' },
  { id: 'honeycomb', label: 'خلايا نحل', emoji: '🍯', desc: 'Honeycomb' },
  { id: 'bricks', label: 'طوب', emoji: '🧱', desc: 'Brick Wall' },
  { id: 'denim', label: 'دينيم', emoji: '👖', desc: 'Denim Fabric' },
];

const WARP_MODES: Array<{ id: WarpMode; label: string; sub: string }> = [
  { id: 'none', label: 'بدون تشويه', sub: 'عادي' },
  { id: 'arc', label: 'انحناء قوسي', sub: 'Arc Bend' },
  { id: 'skew', label: 'ميلان السرعة', sub: 'Italic Skew' },
  { id: 'wave', label: 'موجة حركية', sub: 'Wave' },
  { id: 'twist', label: 'التواء حلزوني', sub: 'Twist' },
  { id: 'flag', label: 'علم متموج', sub: 'Flag' },
  { id: 'bulge', label: 'تضخم مركزي', sub: 'Bulge' },
];

const FLOOR_OPTIONS: Array<{ id: FloorType; label: string; sub: string }> = [
  { id: 'marble', label: 'رخام عاكس', sub: 'انعكاسات رخامية' },
  { id: 'podium', label: 'مسرح بوديوم', sub: 'منصة عرض 3D' },
  { id: 'shadowCatcher', label: 'ظل ملامس مفرغ', sub: 'Shadow Catcher' },
  { id: 'none', label: 'بدون أرضية', sub: 'حر بالفراغ' },
];

const BG_OPTIONS: Array<{ id: StudioBgType; label: string; swatch: string }> = [
  {
    id: 'goldenRays',
    label: 'أشعة ذهبية',
    swatch:
      'conic-gradient(from 200deg at 50% 120%, #6b3a08 0deg, #f5c84a 18deg, #4a2606 36deg, #ffd86a 54deg, #5a3008 72deg, #f0c040 90deg, #3d1f04 108deg, #f7d060 126deg, #6b3a08 144deg, #f5c84a 162deg, #4a2606 180deg, #ffd86a 198deg, #5a3008 216deg, #f0c040 234deg, #3d1f04 252deg, #f7d060 270deg, #6b3a08 288deg, #f5c84a 306deg, #4a2606 324deg, #ffd86a 342deg, #6b3a08 360deg)',
  },
  {
    id: 'studioLight',
    label: 'ستوديو أبيض',
    swatch: 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 55%, #dbe4ee 100%)',
  },
  {
    id: 'obsidian',
    label: 'أسود فاخر',
    swatch: 'radial-gradient(ellipse at 50% 30%, #2a2a2a 0%, #111111 45%, #000000 100%)',
  },
  {
    id: 'royalGradient',
    label: 'ليل ملكي',
    swatch: 'linear-gradient(180deg, #1a1635 0%, #0e1022 45%, #05050c 100%)',
  },
  {
    id: 'dreamyPink',
    label: 'وردي حالم',
    swatch: 'linear-gradient(180deg, #f9b8d0 0%, #ec6fa8 45%, #d44b8a 100%)',
  },
  {
    id: 'oceanDepth',
    label: 'عمق المحيط',
    swatch: 'linear-gradient(180deg, #0c4a7a 0%, #083a66 45%, #041f3a 100%)',
  },
  {
    id: 'goldenSunset',
    label: 'غروب دافئ',
    swatch: 'linear-gradient(180deg, #f2a14a 0%, #e06a3a 45%, #a83a2a 100%)',
  },
  {
    id: 'saleRays',
    label: 'أشعة العروض',
    swatch:
      'conic-gradient(from 200deg at 50% 120%, #7a1212 0deg, #ef4444 20deg, #991b1b 40deg, #f97316 60deg, #7f1d1d 80deg, #ef4444 100deg, #b91c1c 120deg, #fb923c 140deg, #7a1212 160deg, #ef4444 180deg, #991b1b 200deg, #f97316 220deg, #7f1d1d 240deg, #ef4444 260deg, #b91c1c 280deg, #fb923c 300deg, #7a1212 320deg, #ef4444 340deg, #7a1212 360deg)',
  },
  {
    id: 'aurora',
    label: 'شفق قطبي',
    swatch:
      'linear-gradient(180deg, #3b2a7a 0%, #1a7a6a 28%, #2fb88a 45%, #1a6a8a 65%, #2a1a5a 100%)',
  },
  {
    id: 'proSpotlight',
    label: 'سبوت لايت احترافي',
    swatch:
      'radial-gradient(ellipse 55% 45% at 50% 18%, #e8e8ee 0%, #9a9aa8 18%, #3a3a48 40%, #14141c 72%, #050508 100%)',
  },
  {
    id: 'goldenBokeh',
    label: 'بوكيه ذهبي',
    swatch:
      'radial-gradient(circle at 25% 30%, rgba(255,210,90,0.75) 0%, rgba(255,190,60,0.15) 14%, transparent 22%), radial-gradient(circle at 72% 35%, rgba(255,200,80,0.65) 0%, transparent 18%), radial-gradient(circle at 55% 65%, rgba(255,220,120,0.55) 0%, transparent 20%), radial-gradient(circle at 18% 72%, rgba(240,170,40,0.5) 0%, transparent 16%), linear-gradient(180deg, #5a3a10 0%, #2a1806 100%)',
  },
  {
    id: 'starryNight',
    label: 'ليلة النجوم',
    swatch:
      'radial-gradient(1px 1px at 15% 25%, #fff 0%, transparent 100%), radial-gradient(1.5px 1.5px at 55% 30%, #fff 0%, transparent 100%), radial-gradient(1px 1px at 80% 20%, #dbeafe 0%, transparent 100%), radial-gradient(1px 1px at 30% 60%, #fff 0%, transparent 100%), radial-gradient(1.5px 1.5px at 70% 65%, #e0e7ff 0%, transparent 100%), radial-gradient(ellipse at 50% 70%, #14204a 0%, #0a122e 50%, #030612 100%)',
  },
  {
    id: 'dreamySky',
    label: 'سماء حالمة',
    swatch:
      'radial-gradient(ellipse at 30% 35%, #c4b5fd 0%, transparent 40%), radial-gradient(ellipse at 70% 55%, #f9a8d4 0%, transparent 38%), linear-gradient(180deg, #ddd6fe 0%, #a5b4fc 35%, #c4b5fd 65%, #f0abfc 100%)',
  },
  {
    id: 'emeraldRays',
    label: 'أشعة زمردية',
    swatch:
      'conic-gradient(from 200deg at 50% 120%, #063d24 0deg, #34d399 20deg, #065f46 40deg, #6ee7b7 60deg, #064e3b 80deg, #10b981 100deg, #065f46 120deg, #5eead4 140deg, #063d24 160deg, #34d399 180deg, #065f46 200deg, #6ee7b7 220deg, #064e3b 240deg, #10b981 260deg, #065f46 280deg, #5eead4 300deg, #063d24 320deg, #34d399 340deg, #063d24 360deg)',
  },
  {
    id: 'redSpotlight',
    label: 'سبوت أحمر',
    swatch:
      'radial-gradient(ellipse 60% 50% at 50% 25%, #ef4444 0%, #b91c1c 28%, #5a0f0f 58%, #1a0404 100%)',
  },
  {
    id: 'neonBokeh',
    label: 'بوكيه نيون',
    swatch:
      'radial-gradient(circle at 22% 30%, rgba(236,72,153,0.85) 0%, transparent 20%), radial-gradient(circle at 75% 28%, rgba(168,85,247,0.75) 0%, transparent 18%), radial-gradient(circle at 55% 65%, rgba(236,72,153,0.65) 0%, transparent 22%), radial-gradient(circle at 82% 72%, rgba(34,211,238,0.55) 0%, transparent 16%), radial-gradient(circle at 18% 75%, rgba(139,92,246,0.6) 0%, transparent 18%), linear-gradient(180deg, #2a1045 0%, #12061f 100%)',
  },
  { id: 'midnightBlue', label: 'أزرق ليلي', swatch: 'radial-gradient(ellipse at 50% 35%, #1e3a8a 0%, #0b1e4a 45%, #030814 100%)' },
  { id: 'sunsetBeach', label: 'غروب شاطئ', swatch: 'linear-gradient(180deg, #fb923c 0%, #f97316 22%, #ec4899 48%, #7c2d12 75%, #1a0a05 100%)' },
  { id: 'royalPurple', label: 'بنفسجي ملكي', swatch: 'radial-gradient(ellipse at 50% 35%, #7c3aed 0%, #3b0764 45%, #12051f 100%)' },
  { id: 'steelStudio', label: 'فولاذي', swatch: 'radial-gradient(ellipse at 50% 30%, #9aa3b2 0%, #5b6472 35%, #2f3540 70%, #15181d 100%)' },
  { id: 'tealGlow', label: 'تركواز متوهج', swatch: 'radial-gradient(ellipse at 50% 40%, #2dd4bf 0%, #0f766e 35%, #042f2e 75%, #021414 100%)' },
  { id: 'warmConcrete', label: 'خرسانة دافئة', swatch: 'radial-gradient(ellipse at 50% 35%, #d6ccc2 0%, #a8a29e 35%, #57534e 70%, #1c1917 100%)' },
  { id: 'desertGold', label: 'ذهب صحراوي', swatch: 'linear-gradient(180deg, #fde68a 0%, #f59e0b 30%, #b45309 60%, #451a03 100%)' },
  { id: 'iceCrystal', label: 'جليد كريستالي', swatch: 'radial-gradient(ellipse at 50% 35%, #ffffff 0%, #dbeafe 30%, #93c5fd 65%, #60a5fa 100%)' },
  { id: 'mochaStudio', label: 'موكا استوديو', swatch: 'radial-gradient(ellipse at 50% 35%, #7c5a45 0%, #3f2d23 45%, #1a120e 100%)' },
  { id: 'electricLime', label: 'ليموني كهربائي', swatch: 'radial-gradient(ellipse at 50% 35%, #d9f99d 0%, #65a30d 35%, #1a2e05 75%, #0a1202 100%)' },
];

export const LeftInspector: React.FC<LeftInspectorProps> = ({
  activeLayer,
  lighting,
  scene,
  onUpdateLayer,
  onUpdateLighting,
  onUpdateScene,
  onApplyReadyScene,
}) => {
  const [tab, setTab] = useState<InspectorTab>('geometry');
  const [matTarget, setMatTarget] = useState<'face' | 'side' | 'rim'>('face');

  const currentMat: MaterialConfig =
    matTarget === 'face'
      ? activeLayer.faceMaterial
      : matTarget === 'side'
      ? activeLayer.sideMaterial
      : activeLayer.rimMaterial;

  const updateCurrentMat = (patch: Partial<MaterialConfig>) => {
    const key =
      matTarget === 'face'
        ? 'faceMaterial'
        : matTarget === 'side'
        ? 'sideMaterial'
        : 'rimMaterial';
    onUpdateLayer(activeLayer.id, {
      [key]: { ...currentMat, ...patch },
    });
  };

  const updateGeo = (patch: Partial<TextLayer['geometry']>) => {
    onUpdateLayer(activeLayer.id, {
      geometry: { ...activeLayer.geometry, ...patch },
    });
  };

  const updateWarp = (patch: Partial<TextLayer['warp']>) => {
    onUpdateLayer(activeLayer.id, {
      warp: { ...activeLayer.warp, ...patch },
    });
  };

  return (
    <aside className="studio-panel w-full lg:w-[324px] shrink-0 border-r flex flex-col h-full overflow-hidden transition-colors">
      {/* 4 Inspector Tabs */}
      <div className="studio-panel-alt grid grid-cols-4 border-b p-1.5 gap-1 shrink-0">
        {[
          { id: 'geometry', label: 'المجسم', icon: Box },
          { id: 'materials', label: 'الخامات', icon: Palette },
          { id: 'lighting', label: 'المشاهد', icon: Sun },
          { id: 'warp', label: 'التشويه', icon: Waves },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as InspectorTab)}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Controls */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* TAB 1: TRUE 3D GEOMETRY & BEVELS & OUTER RIM */}
        {tab === 'geometry' && (
          <>
            <SectionCard title="نظام البروز والحواف الناعمة (Bevels)" badge="True 3D">
              <SliderField
                label="عمق البروز (Extrude Depth)"
                value={activeLayer.geometry.depth}
                min={0.08}
                max={2.2}
                step={0.02}
                onChange={(depth) => updateGeo({ depth })}
              />
              <SliderField
                label="سُمك الحافة (Bevel Thickness)"
                value={activeLayer.geometry.bevelThickness}
                min={0}
                max={0.35}
                step={0.005}
                onChange={(bevelThickness) => updateGeo({ bevelThickness })}
              />
              <SliderField
                label="اتساع الحافة (Bevel Size)"
                value={activeLayer.geometry.bevelSize}
                min={0}
                max={0.2}
                step={0.005}
                onChange={(bevelSize) => updateGeo({ bevelSize })}
              />
              <SliderField
                label="درجات تنعيم الحواف (Bevel Segments)"
                value={activeLayer.geometry.bevelSegments}
                min={1}
                max={16}
                step={1}
                unit=" / 16"
                onChange={(bevelSegments) => updateGeo({ bevelSegments })}
              />
              <SliderField
                label="إزاحة الحافة (Bevel Offset)"
                value={activeLayer.geometry.bevelOffset ?? 0}
                min={-0.08}
                max={0.08}
                step={0.002}
                onChange={(bevelOffset) => updateGeo({ bevelOffset })}
              />
              <SliderField
                label="نعومة المنحنيات (Curve Segments)"
                value={activeLayer.geometry.curveSegments ?? 8}
                min={4}
                max={24}
                step={1}
                onChange={(curveSegments) => updateGeo({ curveSegments })}
              />
            </SectionCard>

            <SectionCard title="الإطار الخارجي المجسم (Outer Rim)" badge="ميزة حصرية">
              <ToggleSwitch
                label="تفعيل الغلاف المزدوج السينمائي"
                description="Double-Layered Casing لملصقات السينما والعروض"
                checked={activeLayer.geometry.outerRimEnabled}
                onChange={(outerRimEnabled) => updateGeo({ outerRimEnabled })}
              />

              {activeLayer.geometry.outerRimEnabled && (
                <div className="space-y-3 pt-1">
                  <SliderField
                    label="سُمك الإطار الخارجي"
                    value={activeLayer.geometry.outerRimWidth}
                    min={0.04}
                    max={0.28}
                    step={0.005}
                    onChange={(outerRimWidth) => updateGeo({ outerRimWidth })}
                  />
                  <SliderField
                    label="عمق الإطار الخارجي"
                    value={activeLayer.geometry.outerRimDepth}
                    min={0.1}
                    max={1.6}
                    step={0.02}
                    onChange={(outerRimDepth) => updateGeo({ outerRimDepth })}
                  />
                  <SliderField
                    label="إزاحة العمق الخلفي (Z Offset)"
                    value={activeLayer.geometry.outerRimOffsetZ}
                    min={-0.8}
                    max={0.2}
                    step={0.02}
                    onChange={(outerRimOffsetZ) => updateGeo({ outerRimOffsetZ })}
                  />
                  <ColorField
                    label="لون الإطار الخارجي السريع"
                    value={activeLayer.rimMaterial.color}
                    onChange={(color) =>
                      onUpdateLayer(activeLayer.id, {
                        rimMaterial: { ...activeLayer.rimMaterial, color },
                      })
                    }
                  />
                </div>
              )}
            </SectionCard>
          </>
        )}

        {/* TAB 2: PBR MATERIALS & 12 PROCEDURAL SURFACE TEXTURES */}
        {tab === 'materials' && (
          <>
            {/* Target Switcher */}
            <div className="studio-input grid grid-cols-3 gap-1 p-1 rounded-xl border">
              {[
                { id: 'face', label: 'الوجه (Face)' },
                { id: 'side', label: 'الحواف والعمق' },
                { id: 'rim', label: 'الإطار الخارجي' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMatTarget(t.id as typeof matTarget)}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    matTarget === t.id
                      ? 'bg-amber-500 text-[#12141C] shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <SectionCard title="خامات جاهزة سريعة (Material Presets)" badge="1-Click">
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { name: 'ذهب', color: '#f5c84a', metalness: 1, roughness: 0.12, clearcoat: 0.95, emissive: '#000000', ei: 0 },
                  { name: 'فضة', color: '#e5e7eb', metalness: 1, roughness: 0.08, clearcoat: 0.9, emissive: '#000000', ei: 0 },
                  { name: 'كروم', color: '#f8fafc', metalness: 1, roughness: 0.03, clearcoat: 1, emissive: '#000000', ei: 0 },
                  { name: 'نحاس', color: '#d97757', metalness: 0.95, roughness: 0.18, clearcoat: 0.85, emissive: '#000000', ei: 0 },
                  { name: 'برونز', color: '#b87333', metalness: 0.9, roughness: 0.28, clearcoat: 0.6, emissive: '#000000', ei: 0 },
                  { name: 'روز جولد', color: '#f4a4a8', metalness: 0.95, roughness: 0.14, clearcoat: 0.95, emissive: '#000000', ei: 0 },
                  { name: 'زجاج', color: '#dbeafe', metalness: 0.05, roughness: 0.03, clearcoat: 1, emissive: '#000000', ei: 0 },
                  { name: 'بلاستيك', color: '#ef4444', metalness: 0, roughness: 0.1, clearcoat: 1, emissive: '#000000', ei: 0 },
                  { name: 'مطفي', color: '#94a3b8', metalness: 0.1, roughness: 0.75, clearcoat: 0, emissive: '#000000', ei: 0 },
                  { name: 'مطاط', color: '#1f2937', metalness: 0, roughness: 0.9, clearcoat: 0.05, emissive: '#000000', ei: 0 },
                  { name: 'نيون', color: '#22d3ee', metalness: 0.2, roughness: 0.15, clearcoat: 0.8, emissive: '#22d3ee', ei: 1.6 },
                  { name: 'هولو', color: '#c4b5fd', metalness: 0.85, roughness: 0.12, clearcoat: 1, emissive: '#a855f7', ei: 0.2 },
                  { name: 'زمرد', color: '#10b981', metalness: 0.25, roughness: 0.12, clearcoat: 1, emissive: '#065f46', ei: 0.1 },
                  { name: 'ياقوت', color: '#ef4444', metalness: 0.2, roughness: 0.1, clearcoat: 1, emissive: '#7f1d1d', ei: 0.12 },
                  { name: 'سافاير', color: '#3b82f6', metalness: 0.25, roughness: 0.1, clearcoat: 1, emissive: '#1e3a8a', ei: 0.12 },
                  { name: 'أوبسيديان', color: '#18181b', metalness: 0.45, roughness: 0.08, clearcoat: 1, emissive: '#000000', ei: 0 },
                  { name: 'لؤلؤي', color: '#f5f5f4', metalness: 0.35, roughness: 0.22, clearcoat: 0.9, emissive: '#000000', ei: 0 },
                  { name: 'حلوى', color: '#fb7185', metalness: 0.05, roughness: 0.08, clearcoat: 1, emissive: '#be123c', ei: 0.08 },
                  { name: 'جليد', color: '#bae6fd', metalness: 0.15, roughness: 0.05, clearcoat: 1, emissive: '#7dd3fc', ei: 0.25 },
                  { name: 'حمم', color: '#ff6a00', metalness: 0.35, roughness: 0.35, clearcoat: 0.3, emissive: '#ff3b00', ei: 1.4 },
                  { name: 'رملي', color: '#d6b37a', metalness: 0.1, roughness: 0.85, clearcoat: 0, emissive: '#000000', ei: 0 },
                  { name: 'تيتانيوم', color: '#9ca3af', metalness: 0.95, roughness: 0.22, clearcoat: 0.65, emissive: '#000000', ei: 0 },
                ].map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => updateCurrentMat({ color: m.color, metalness: m.metalness, roughness: m.roughness, clearcoat: m.clearcoat, emissiveColor: m.emissive, emissiveIntensity: m.ei })}
                    className="rounded-lg border border-white/10 hover:border-amber-400/60 bg-white/[0.03] hover:bg-white/[0.06] p-1.5 text-center cursor-pointer transition-all"
                    title={m.name}
                  >
                    <span className="block h-5 w-full rounded mb-1 border border-white/10" style={{ background: m.color, boxShadow: m.ei > 0 ? `0 0 10px ${m.emissive}` : 'none' }} />
                    <span className="block text-[9px] font-bold text-slate-300 truncate">{m.name}</span>
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="الخصائص الفيزيائية للخامة (PBR)" badge="سينمائي">
              <ColorField
                label="اللون الأساسي للخامة"
                value={currentMat.color}
                onChange={(color) => updateCurrentMat({ color })}
              />

              <SliderField
                label="نسبة المعدنية (Metalness)"
                value={currentMat.metalness}
                min={0}
                max={1}
                step={0.02}
                onChange={(metalness) => updateCurrentMat({ metalness })}
              />
              <SliderField
                label="خشونة السطح (Roughness)"
                value={currentMat.roughness}
                min={0.02}
                max={1}
                step={0.02}
                onChange={(roughness) => updateCurrentMat({ roughness })}
              />
              <SliderField
                label="طلاء زجاجي لامع (Clearcoat)"
                value={currentMat.clearcoat}
                min={0}
                max={1}
                step={0.02}
                onChange={(clearcoat) => updateCurrentMat({ clearcoat })}
              />
              <SliderField
                label="توهج نيون ذاتي (Emissive Glow)"
                value={currentMat.emissiveIntensity}
                min={0}
                max={2.4}
                step={0.05}
                onChange={(emissiveIntensity) =>
                  updateCurrentMat({
                    emissiveIntensity,
                    emissiveColor:
                      emissiveIntensity > 0 && currentMat.emissiveColor === '#000000'
                        ? currentMat.color
                        : currentMat.emissiveColor,
                  })
                }
              />
              {currentMat.emissiveIntensity > 0 && (
                <ColorField
                  label="لون إشعاع النيون"
                  value={currentMat.emissiveColor}
                  showSwatches={false}
                  onChange={(emissiveColor) => updateCurrentMat({ emissiveColor })}
                />
              )}
            </SectionCard>

            <SectionCard title="خامات سطحية مدمجة بنقرة واحدة" badge={`${SURFACE_TEXTURES.length} خامة`}>
              <div className="grid grid-cols-2 gap-1.5">
                {SURFACE_TEXTURES.map((tex) => {
                  const selected = currentMat.texture === tex.id;
                  return (
                    <button
                      key={tex.id}
                      type="button"
                      onClick={() => updateCurrentMat({ texture: tex.id })}
                      className={`relative flex items-center gap-2 rounded-lg px-2 py-2 border text-right transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500/18 border-amber-400/60 text-amber-200'
                          : 'bg-white/[0.02] border-white/[0.07] hover:bg-white/[0.06] text-slate-300'
                      }`}
                    >
                      <span className="text-base leading-none">{tex.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-bold truncate">{tex.label}</div>
                        <div className="text-[9px] text-slate-400 truncate">{tex.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {currentMat.texture !== 'smooth' && (
                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                  <SliderField
                    label="تكرار النقش (Texture Scale)"
                    value={currentMat.textureScale}
                    min={0.4}
                    max={4.0}
                    step={0.1}
                    onChange={(textureScale) => updateCurrentMat({ textureScale })}
                  />
                  <SliderField
                    label="عمق البروز السطحي (Bump Depth)"
                    value={currentMat.bumpScale}
                    min={0.005}
                    max={0.12}
                    step={0.005}
                    onChange={(bumpScale) => updateCurrentMat({ bumpScale })}
                  />
                </div>
              )}
            </SectionCard>
          </>
        )}

        {/* TAB 3: READY SCENES, BACKGROUNDS, STUDIO LIGHTING & NEON BLOOM */}
        {tab === 'lighting' && (
          <>
            {/* Ready Backgrounds Gallery (styled like the reference screenshot) */}
            <div className="rounded-2xl overflow-hidden border border-[#2a3145] bg-[#121826] shadow-lg">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/[0.07] bg-[#151c2c]">
                <h4 className="text-[13px] font-extrabold text-white force-white tracking-wide">
                  خلفيات جاهزة
                </h4>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <ImageIcon className="h-4 w-4 text-amber-400" />
                </div>
              </div>

              <div className="p-2.5">
                <div className="grid grid-cols-4 gap-2">
                  {BG_OPTIONS.map((bg) => {
                    const selected = scene.background === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        title={bg.label}
                        onClick={() => onUpdateScene({ background: bg.id })}
                        className={`group relative rounded-xl overflow-hidden transition-all duration-200 cursor-pointer ${
                          selected
                            ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#121826] shadow-[0_0_0_1px_rgba(251,191,36,0.6),0_8px_18px_rgba(0,0,0,0.45)] scale-[1.02]'
                            : 'ring-1 ring-white/10 hover:ring-amber-300/70 hover:scale-[1.02]'
                        }`}
                      >
                        <div
                          className="h-[62px] w-full"
                          style={{ background: bg.swatch }}
                        />
                        <div className="bg-[#0f1420]/95 border-t border-white/[0.06] px-1 py-1.5">
                          <span
                            className={`block text-[9px] font-bold text-center truncate leading-tight ${
                              selected ? 'text-amber-300' : 'text-slate-200'
                            }`}
                          >
                            {bg.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Transparent background option (kept as a small utility) */}
                <button
                  type="button"
                  onClick={() => onUpdateScene({ background: 'transparent' })}
                  className={`mt-2.5 w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 border text-[11px] font-bold transition-all cursor-pointer ${
                    scene.background === 'transparent'
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-amber-400/40'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-4 w-4 rounded border border-white/20"
                      style={{
                        background:
                          'repeating-conic-gradient(#64748b 0% 25%, #1e293b 0% 50%) 50%/8px 8px',
                      }}
                    />
                    <span>خلفية شفافة (للتصدير PNG)</span>
                  </span>
                  {scene.background === 'transparent' && (
                    <span className="text-[10px] text-amber-400">مُفعّلة</span>
                  )}
                </button>
              </div>
            </div>

            {/* Ready-made Studio Scenes Gallery (applies lighting + floor mood) */}
            <SectionCard title="مشاهد سينمائية جاهزة (إضاءة + أرضية)" badge={`${READY_SCENE_PRESETS.length} مشهد`}>
              <div className="grid grid-cols-2 gap-2">
                {READY_SCENE_PRESETS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => onApplyReadyScene(sp)}
                    className="group overflow-hidden rounded-xl border border-white/10 hover:border-amber-400/60 text-right transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <div
                      className="h-12 w-full"
                      style={{ background: sp.previewGradient }}
                    />
                    <div className="p-1.5 bg-black/25">
                      <div className="text-[10.5px] font-bold text-slate-100 truncate">
                        {sp.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">{sp.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </SectionCard>

            {/* Studio Floors */}
            <SectionCard title="الأرضيات التفاعلية">
              <div className="grid grid-cols-2 gap-1.5">
                {FLOOR_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onUpdateScene({ floor: f.id })}
                    className={`rounded-lg px-2.5 py-2 border text-right transition-all cursor-pointer ${
                      scene.floor === f.id
                        ? 'bg-amber-500/18 border-amber-400/60 text-amber-200'
                        : 'bg-white/[0.02] border-white/[0.07] hover:bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{f.label}</div>
                    <div className="text-[9px] text-slate-400">{f.sub}</div>
                  </button>
                ))}
              </div>

              {(scene.floor === 'marble' || scene.floor === 'podium') && (
                <div className="space-y-2.5 pt-1">
                  <ColorField
                    label="لون الأرضية / البوديوم"
                    value={scene.floorColor}
                    showSwatches={false}
                    onChange={(floorColor) => onUpdateScene({ floorColor })}
                  />
                  {scene.floor === 'marble' && (
                    <SliderField
                      label="درجة انعكاس الرخام"
                      value={scene.floorReflectivity}
                      min={0.1}
                      max={1}
                      step={0.02}
                      onChange={(floorReflectivity) => onUpdateScene({ floorReflectivity })}
                    />
                  )}
                </div>
              )}
            </SectionCard>

            {/* 3-Point Studio Lighting */}
            <SectionCard title="إضاءة ثلاثية النقاط (3-Point Studio)" badge="استوديو">
              <div className="space-y-2 pb-2 border-b border-white/[0.06]">
                <ColorField
                  label="الضوء الرئيسي (Key Light)"
                  value={lighting.keyLight.color}
                  showSwatches={false}
                  onChange={(color) =>
                    onUpdateLighting({ keyLight: { ...lighting.keyLight, color } })
                  }
                />
                <SliderField
                  label="شدة الضوء الرئيسي"
                  value={lighting.keyLight.intensity}
                  min={0}
                  max={8}
                  step={0.1}
                  onChange={(intensity) =>
                    onUpdateLighting({ keyLight: { ...lighting.keyLight, intensity } })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <SliderField
                    label="زاوية أفقي"
                    value={lighting.keyLight.angle}
                    min={-180}
                    max={180}
                    step={2}
                    unit="°"
                    onChange={(angle) =>
                      onUpdateLighting({ keyLight: { ...lighting.keyLight, angle } })
                    }
                  />
                  <SliderField
                    label="ارتفاع"
                    value={lighting.keyLight.elevation}
                    min={5}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={(elevation) =>
                      onUpdateLighting({ keyLight: { ...lighting.keyLight, elevation } })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2 pb-2 border-b border-white/[0.06]">
                <ColorField
                  label="ضوء التعبئة (Fill Light)"
                  value={lighting.fillLight.color}
                  showSwatches={false}
                  onChange={(color) =>
                    onUpdateLighting({ fillLight: { ...lighting.fillLight, color } })
                  }
                />
                <SliderField
                  label="شدة ضوء التعبئة"
                  value={lighting.fillLight.intensity}
                  min={0}
                  max={6}
                  step={0.1}
                  onChange={(intensity) =>
                    onUpdateLighting({ fillLight: { ...lighting.fillLight, intensity } })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <SliderField
                    label="زاوية أفقي"
                    value={lighting.fillLight.angle}
                    min={-180}
                    max={180}
                    step={2}
                    unit="°"
                    onChange={(angle) =>
                      onUpdateLighting({ fillLight: { ...lighting.fillLight, angle } })
                    }
                  />
                  <SliderField
                    label="ارتفاع"
                    value={lighting.fillLight.elevation}
                    min={0}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={(elevation) =>
                      onUpdateLighting({ fillLight: { ...lighting.fillLight, elevation } })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <ColorField
                  label="ضوء الحواف المعاكس (Rim Light)"
                  value={lighting.rimLight.color}
                  showSwatches={false}
                  onChange={(color) =>
                    onUpdateLighting({ rimLight: { ...lighting.rimLight, color } })
                  }
                />
                <SliderField
                  label="شدة ضوء الحواف الخلفي"
                  value={lighting.rimLight.intensity}
                  min={0}
                  max={8}
                  step={0.1}
                  onChange={(intensity) =>
                    onUpdateLighting({ rimLight: { ...lighting.rimLight, intensity } })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <SliderField
                    label="زاوية أفقي"
                    value={lighting.rimLight.angle}
                    min={-180}
                    max={180}
                    step={2}
                    unit="°"
                    onChange={(angle) =>
                      onUpdateLighting({ rimLight: { ...lighting.rimLight, angle } })
                    }
                  />
                  <SliderField
                    label="ارتفاع"
                    value={lighting.rimLight.elevation}
                    min={0}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={(elevation) =>
                      onUpdateLighting({ rimLight: { ...lighting.rimLight, elevation } })
                    }
                  />
                </div>
              </div>
            </SectionCard>

            {/* AO & Neon Bloom */}
            <SectionCard title="إضاءة ولمعان وظلال (Pro Lighting & Shine)">
              <SliderField
                label="إضاءة محيطية (Ambient)"
                value={lighting.ambientIntensity}
                min={0}
                max={1.2}
                step={0.02}
                onChange={(ambientIntensity) => onUpdateLighting({ ambientIntensity })}
              />
              <SliderField
                label="ظلال التجاويف (Ambient Occlusion)"
                value={lighting.aoDepth}
                min={0}
                max={1}
                step={0.02}
                onChange={(aoDepth) => onUpdateLighting({ aoDepth })}
              />
              <SliderField
                label="شدة الظلال (Shadow Intensity)"
                value={lighting.shadowIntensity ?? 0.85}
                min={0}
                max={1}
                step={0.02}
                onChange={(shadowIntensity) => onUpdateLighting({ shadowIntensity })}
              />
              <SliderField
                label="قوة انعكاسات الاستوديو (HDRI)"
                value={lighting.envIntensity}
                min={0.2}
                max={3}
                step={0.05}
                onChange={(envIntensity) => onUpdateLighting({ envIntensity })}
              />
              <SliderField
                label="تعريض الإضاءة (Exposure)"
                value={lighting.exposure ?? 1.15}
                min={0.5}
                max={2.2}
                step={0.01}
                onChange={(exposure) => onUpdateLighting({ exposure })}
              />

              <ToggleSwitch
                label="توهج نيون مشع (3D Neon Bloom)"
                description="تأثير إشعاع سايبربانك والنيون الليلي"
                checked={lighting.bloomEnabled}
                onChange={(bloomEnabled) => onUpdateLighting({ bloomEnabled })}
              />

              <ToggleSwitch
                label="لمعة متحركة Shine Sweep"
                description="لمعان ضوئي يمر فوق النص بشكل سينمائي"
                checked={scene.shineSweep}
                onChange={(shineSweep) => onUpdateScene({ shineSweep })}
              />

              {scene.shineSweep && (
                <SliderField
                  label="سرعة اللمعة (Shine Speed)"
                  value={scene.shineSpeed ?? 1}
                  min={0.2}
                  max={3}
                  step={0.05}
                  onChange={(shineSpeed) => onUpdateScene({ shineSpeed })}
                />
              )}

              {lighting.bloomEnabled && (
                <div className="space-y-2.5 pt-1 border-t border-white/[0.06]">
                  <SliderField
                    label="قوة التوهج (Bloom Strength)"
                    value={lighting.bloomStrength}
                    min={0}
                    max={2}
                    step={0.05}
                    onChange={(bloomStrength) => onUpdateLighting({ bloomStrength })}
                  />
                  <SliderField
                    label="نطاق الانتشار (Bloom Radius)"
                    value={lighting.bloomRadius}
                    min={0.05}
                    max={1.5}
                    step={0.05}
                    onChange={(bloomRadius) => onUpdateLighting({ bloomRadius })}
                  />
                  <SliderField
                    label="عتبة التوهج (Bloom Threshold)"
                    value={lighting.bloomThreshold}
                    min={0}
                    max={1}
                    step={0.02}
                    onChange={(bloomThreshold) => onUpdateLighting({ bloomThreshold })}
                  />
                </div>
              )}
            </SectionCard>
          </>
        )}

        {/* TAB 4: ARTISTIC 3D WARP & CAMERA */}
        {tab === 'warp' && (
          <>
            <SectionCard title="تشويه وانحناء حركي 3D (Artistic Warp)" badge="تفاعلي">
              <div className="grid grid-cols-2 gap-1.5">
                {WARP_MODES.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      updateWarp({
                        mode: w.id,
                        amount:
                          w.id === 'none'
                            ? 0
                            : activeLayer.warp.amount === 0
                            ? 0.35
                            : activeLayer.warp.amount,
                      })
                    }
                    className={`rounded-lg px-2.5 py-2 border text-right transition-all cursor-pointer ${
                      activeLayer.warp.mode === w.id
                        ? 'bg-amber-500/18 border-amber-400/60 text-amber-200'
                        : 'bg-white/[0.02] border-white/[0.07] hover:bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{w.label}</div>
                    <div className="text-[9px] text-slate-400">{w.sub}</div>
                  </button>
                ))}
              </div>

              {activeLayer.warp.mode !== 'none' && (
                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                  <SliderField
                    label="شدة الانحناء / التشويه"
                    value={activeLayer.warp.amount}
                    min={-1}
                    max={1}
                    step={0.02}
                    onChange={(amount) => updateWarp({ amount })}
                  />
                  {(activeLayer.warp.mode === 'wave' ||
                    activeLayer.warp.mode === 'twist' ||
                    activeLayer.warp.mode === 'flag') && (
                    <SliderField
                      label="تردد الموجة (Frequency)"
                      value={activeLayer.warp.frequency}
                      min={0.4}
                      max={3.0}
                      step={0.1}
                      onChange={(frequency) => updateWarp({ frequency })}
                    />
                  )}
                </div>
              )}
            </SectionCard>

            <SectionCard title="تدوير المشهد وعدسة الكاميرا (X, Y, Z)">
              <SliderField
                label="تدوير المشهد الأفقي (Y)"
                value={scene.sceneRotation[1]}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(y) =>
                  onUpdateScene({
                    sceneRotation: [scene.sceneRotation[0], y, scene.sceneRotation[2]],
                  })
                }
              />
              <SliderField
                label="ميل المشهد الرأسي (X)"
                value={scene.sceneRotation[0]}
                min={-60}
                max={60}
                step={1}
                unit="°"
                onChange={(x) =>
                  onUpdateScene({
                    sceneRotation: [x, scene.sceneRotation[1], scene.sceneRotation[2]],
                  })
                }
              />
              <SliderField
                label="إمالة جانبية (Z)"
                value={scene.sceneRotation[2]}
                min={-45}
                max={45}
                step={1}
                unit="°"
                onChange={(z) =>
                  onUpdateScene({
                    sceneRotation: [scene.sceneRotation[0], scene.sceneRotation[1], z],
                  })
                }
              />

              <div className="pt-2 border-t border-white/[0.06]">
                <SliderField
                  label="زاوية عدسة الكاميرا (Lens FOV)"
                  value={scene.cameraFov}
                  min={20}
                  max={72}
                  step={1}
                  unit="°"
                  onChange={(cameraFov) => onUpdateScene({ cameraFov })}
                />
              </div>
            </SectionCard>
          </>
        )}
      </div>
    </aside>
  );
};
