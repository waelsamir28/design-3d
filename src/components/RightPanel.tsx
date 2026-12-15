import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  CustomFontItem,
  PresetCategory,
  SceneSettings,
  StudioLighting,
  StudioPreset,
  TextLayer,
} from '../types/studio';
import { STUDIO_PRESETS } from '../data/presets';
import { SectionCard, SliderField } from './StudioControls';
import { AiGenerationResult } from '../engine/aiAssistant';

export type RightPanelTab = 'layers' | 'presets' | 'ai';

interface RightPanelProps {
  activeTab: RightPanelTab;
  onChangeTab: (tab: RightPanelTab) => void;
  layers: TextLayer[];
  activeLayer: TextLayer;
  fonts: CustomFontItem[];
  lighting: StudioLighting;
  scene: SceneSettings;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onUploadCustomFont: (file: File) => Promise<void>;
  onApplyPreset: (preset: StudioPreset, keepCurrentText: boolean) => void;
  onRunAiPrompt: (prompt: string, applySuggestedText: boolean) => AiGenerationResult;
}

const PRESET_CATEGORIES: Array<{ id: 'all' | PresetCategory; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'metallic', label: '🪩 معدني' },
  { id: 'luxury', label: '👑 فاخر' },
  { id: 'neon', label: '⚡ نيون' },
  { id: 'extrusion', label: '🧊 3D' },
  { id: 'glass', label: '💎 زجاج' },
  { id: 'creative', label: '🎨 إبداعي' },
  { id: 'retail', label: '🛍 عروض' },
  { id: 'gaming', label: '🎮 ألعاب' },
  { id: 'candy', label: '🍬 كاندي' },
  { id: 'corporate', label: '🏢 شركات' },
  { id: 'rough', label: '🪨 خشن' },
  { id: 'user', label: '⭐ خاص بي' },
];

const AI_QUICK_PROMPTS = [
  'عرض تخفيضات ذهبي فاخر',
  'شعار بطولة ألعاب إلكترونية ناري',
  'تصميم نيون سايبربانك ليلي مشع',
  'كاندي وردي لامع للأطفال والحلويات',
  'رمضان كريم بزخرفة إسلامية ذهبية',
  'انتعاش الصيف بقطرات ماء ثلاثية الأبعاد',
  'هوية شركة احترافية تيتانيوم مصقول',
];

const USER_PRESETS_KEY = 'algammal_user_presets_v1';

function loadUserPresets(): StudioPreset[] {
  try {
    const raw = localStorage.getItem(USER_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as StudioPreset[];
  } catch {
    // ignore
  }
  return [];
}

function persistUserPresets(presets: StudioPreset[]) {
  try {
    localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(presets.slice(0, 40)));
  } catch {
    // ignore
  }
}

export const RightPanel: React.FC<RightPanelProps> = ({
  activeTab,
  onChangeTab,
  layers,
  activeLayer,
  fonts,
  lighting,
  scene,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onUpdateLayer,
  onUploadCustomFont,
  onApplyPreset,
  onRunAiPrompt,
}) => {
  const [fontFilter, setFontFilter] = useState<'all' | 'arabic' | 'latin' | 'custom'>('all');
  const [presetCat, setPresetCat] = useState<'all' | PresetCategory>('all');
  const [uploadingFont, setUploadingFont] = useState(false);
  const [fontUploadNotice, setFontUploadNotice] = useState<string | null>(null);
  const [appliedPresetNotice, setAppliedPresetNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiApplyText, setAiApplyText] = useState(false);
  const [lastAiResult, setLastAiResult] = useState<AiGenerationResult | null>(null);

  // User saved presets (localStorage)
  const [userPresets, setUserPresets] = useState<StudioPreset[]>(() => loadUserPresets());
  const [savePresetName, setSavePresetName] = useState('');
  const [savePresetNotice, setSavePresetNotice] = useState<string | null>(null);

  const handleSaveCurrentAsPreset = () => {
    const name = savePresetName.trim() || activeLayer.text.trim() || 'استايل مخصص';
    const preset: StudioPreset = {
      id: `user-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      name,
      nameEn: 'My Custom Preset',
      category: 'user',
      previewGradient: `linear-gradient(135deg, ${activeLayer.sideMaterial.color} 0%, ${activeLayer.faceMaterial.color} 55%, ${activeLayer.rimMaterial.color} 100%)`,
      accentColor: activeLayer.faceMaterial.color,
      badge: '⭐ مخصص',
      sampleLayers: layers.map((l) => ({
        text: l.text,
        fontFamily: l.fontFamily,
        fontWeight: l.fontWeight,
        position: [...l.position] as [number, number, number],
        rotation: [...l.rotation] as [number, number, number],
        scale: l.scale,
        geometry: structuredClone(l.geometry),
        faceMaterial: structuredClone(l.faceMaterial),
        sideMaterial: structuredClone(l.sideMaterial),
        rimMaterial: structuredClone(l.rimMaterial),
        warp: structuredClone(l.warp),
      })),
      lighting: structuredClone(lighting),
      scene: structuredClone(scene),
    };
    const next = [preset, ...userPresets].slice(0, 40);
    setUserPresets(next);
    persistUserPresets(next);
    setSavePresetName('');
    setSavePresetNotice(`تم حفظ الاستايل "${name}" بنجاح ✅`);
    setPresetCat('user');
    setTimeout(() => setSavePresetNotice(null), 2800);
  };

  const handleDeleteUserPreset = (id: string) => {
    const next = userPresets.filter((p) => p.id !== id);
    setUserPresets(next);
    persistUserPresets(next);
  };

  const handleFontDrop = async (file: File | undefined) => {
    if (!file) return;
    setUploadingFont(true);
    setFontUploadNotice(null);
    try {
      await onUploadCustomFont(file);
      setFontUploadNotice(`تم تحميل الخط "${file.name}" وتطبيقه ثلاثي الأبعاد!`);
      setTimeout(() => setFontUploadNotice(null), 4000);
    } catch {
      setFontUploadNotice('تعذر قراءة ملف الخط. تأكد من أنه بصيغة TTF أو OTF صالحة.');
    } finally {
      setUploadingFont(false);
    }
  };

  const filteredFonts = fonts.filter((f) =>
    fontFilter === 'all' ? true : f.category === fontFilter
  );

  const filteredPresets = STUDIO_PRESETS.filter((p) =>
    presetCat === 'all' ? true : p.category === presetCat
  );

  const triggerAi = (promptText: string) => {
    if (!promptText.trim()) return;
    const res = onRunAiPrompt(promptText, aiApplyText);
    setLastAiResult(res);
  };

  const handlePresetClick = (preset: StudioPreset) => {
    onApplyPreset(preset, false);
    setAppliedPresetNotice(`تم تطبيق "${preset.name}" — يمكنك الآن تعديل طبقاته بحرية!`);
    setTimeout(() => setAppliedPresetNotice(null), 3200);
  };

  return (
    <aside className="studio-panel w-full lg:w-[312px] shrink-0 border-l flex flex-col h-full overflow-hidden transition-colors">
      {/* Panel Mode Tabs */}
      <div className="studio-panel-alt grid grid-cols-3 border-b p-1.5 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onChangeTab('layers')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
            activeTab === 'layers'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>النص والطبقات</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('presets')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
            activeTab === 'presets'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>القوالب ({STUDIO_PRESETS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('ai')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
            activeTab === 'ai'
              ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          <span>ذكاء AI</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'layers' && (
          <>
            {/* Multi-Layer Typography List */}
            <SectionCard title="نظام الطبقات متعدد الكلمات" badge={`${layers.length} طبقات`}>
              <div className="space-y-1.5">
                {layers.map((layer, idx) => {
                  const isActive = layer.id === activeLayer.id;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-amber-500/12 border-amber-500/45 shadow-[0_0_12px_rgba(245,185,66,0.12)]'
                          : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 rounded-sm shrink-0 border border-white/25"
                          style={{ backgroundColor: layer.faceMaterial.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {layer.text || 'طبقة فارغة'}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            طبقة {idx + 1} • {layer.fontFamily}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          title={layer.visible ? 'إخفاء' : 'إظهار'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateLayer(layer.id, { visible: !layer.visible });
                          }}
                          className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                        >
                          {layer.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="تكرار الطبقة"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateLayer(layer.id);
                          }}
                          className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-amber-300 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {layers.length > 1 && (
                          <button
                            type="button"
                            title="حذف الطبقة"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteLayer(layer.id);
                            }}
                            className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onAddLayer}
                className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-amber-500/15 hover:text-amber-300 border border-dashed border-white/15 hover:border-amber-500/40 py-2 text-xs font-bold text-slate-200 transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة كلمة / سطر جديد للمشهد</span>
              </button>
            </SectionCard>

            {/* Active Layer Text Input */}
            <SectionCard title="تحرير نص الطبقة النشطة" badge="مباشر 3D">
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={activeLayer.text}
                  onChange={(e) => onUpdateLayer(activeLayer.id, { text: e.target.value })}
                  placeholder="اكتب النص العربي أو الإنجليزي هنا..."
                  className="studio-input w-full rounded-lg border focus:border-amber-400/70 focus:outline-none px-3 py-2.5 text-sm font-bold placeholder:text-slate-500 transition-colors"
                />
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                  <span>يدعم العربية واللاتينية والأرقام فوراً</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateLayer(activeLayer.id, { text: activeLayer.text.toUpperCase() })}
                      className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/40 text-slate-200 font-bold cursor-pointer"
                      title="تحويل الأحرف الإنجليزية إلى Uppercase"
                    >
                      AA
                    </button>
                    <span className="font-mono-num">{activeLayer.text.length} حرف</span>
                  </div>
                </div>
                <SliderField
                  label="المسافة بين الحروف (Letter Spacing)"
                  value={activeLayer.letterSpacing}
                  min={-0.1}
                  max={0.6}
                  step={0.01}
                  onChange={(letterSpacing) => onUpdateLayer(activeLayer.id, { letterSpacing })}
                />
              </div>
            </SectionCard>

            {/* Curated Arabic & Latin Font Library + Custom TTF/OTF Upload */}
            <SectionCard title="مكتبة الخطوط العربية والعالمية" badge={`${fonts.length} خط`}>
              {/* Filter Pills */}
              <div className="studio-input grid grid-cols-4 gap-1 p-1 rounded-lg border">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'arabic', label: 'عربي' },
                  { id: 'latin', label: 'لاتيني' },
                  { id: 'custom', label: 'مخصص' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFontFilter(f.id as typeof fontFilter)}
                    className={`py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                      fontFilter === f.id
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Custom TTF/OTF Upload Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFontDrop(e.dataTransfer.files[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-500/10 to-cyan-500/10 hover:from-amber-500/20 hover:to-cyan-500/20 border border-dashed border-amber-400/35 px-3 py-2 text-[11px] font-bold text-amber-200 cursor-pointer transition-all"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {uploadingFont ? 'جاري تحميل الخط...' : 'رفع خط مخصص (TTF / OTF)'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".ttf,.otf,.woff,.woff2"
                  className="hidden"
                  onChange={(e) => handleFontDrop(e.target.files?.[0])}
                />
              </div>

              {fontUploadNotice && (
                <div className="text-[10px] rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-2.5 py-1.5">
                  {fontUploadNotice}
                </div>
              )}

              {/* Font Cards */}
              <div className="max-h-52 overflow-y-auto space-y-1.5 pl-1">
                {filteredFonts.map((f) => {
                  const selected = activeLayer.fontFamily === f.family;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        onUpdateLayer(activeLayer.id, {
                          fontFamily: f.family,
                          fontWeight: f.weight,
                        })
                      }
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 border text-right transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                          : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold truncate flex items-center gap-1.5">
                          <Type className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{f.name}</span>
                        </div>
                        <div
                          className="text-sm text-slate-300 truncate mt-0.5"
                          style={{ fontFamily: `"${f.family}", sans-serif`, fontWeight: f.weight }}
                        >
                          {f.sample}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </SectionCard>

            {/* Independent Layer 3D Transform */}
            <SectionCard title="موضع ودوران الطبقة (X, Y, Z)" badge="مستقل">
              <SliderField
                label="حجم الكلمة (Scale)"
                value={activeLayer.scale}
                min={0.25}
                max={2.2}
                step={0.02}
                unit="x"
                onChange={(scale) => onUpdateLayer(activeLayer.id, { scale })}
              />
              <div className="grid grid-cols-3 gap-2 pt-1">
                <SliderField
                  label="موضع X"
                  value={activeLayer.position[0]}
                  min={-5}
                  max={5}
                  step={0.05}
                  onChange={(x) =>
                    onUpdateLayer(activeLayer.id, {
                      position: [x, activeLayer.position[1], activeLayer.position[2]],
                    })
                  }
                />
                <SliderField
                  label="موضع Y"
                  value={activeLayer.position[1]}
                  min={-3.5}
                  max={3.5}
                  step={0.05}
                  onChange={(y) =>
                    onUpdateLayer(activeLayer.id, {
                      position: [activeLayer.position[0], y, activeLayer.position[2]],
                    })
                  }
                />
                <SliderField
                  label="عمق Z"
                  value={activeLayer.position[2]}
                  min={-3}
                  max={3}
                  step={0.05}
                  onChange={(z) =>
                    onUpdateLayer(activeLayer.id, {
                      position: [activeLayer.position[0], activeLayer.position[1], z],
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/[0.06]">
                <SliderField
                  label="دوران X"
                  value={activeLayer.rotation[0]}
                  min={-45}
                  max={45}
                  step={1}
                  unit="°"
                  onChange={(rx) =>
                    onUpdateLayer(activeLayer.id, {
                      rotation: [rx, activeLayer.rotation[1], activeLayer.rotation[2]],
                    })
                  }
                />
                <SliderField
                  label="دوران Y"
                  value={activeLayer.rotation[1]}
                  min={-45}
                  max={45}
                  step={1}
                  unit="°"
                  onChange={(ry) =>
                    onUpdateLayer(activeLayer.id, {
                      rotation: [activeLayer.rotation[0], ry, activeLayer.rotation[2]],
                    })
                  }
                />
                <SliderField
                  label="دوران Z"
                  value={activeLayer.rotation[2]}
                  min={-45}
                  max={45}
                  step={1}
                  unit="°"
                  onChange={(rz) =>
                    onUpdateLayer(activeLayer.id, {
                      rotation: [activeLayer.rotation[0], activeLayer.rotation[1], rz],
                    })
                  }
                />
              </div>
            </SectionCard>
          </>
        )}

        {activeTab === 'presets' && (
          <div className="space-y-3">
            {/* Helper Banner explaining Preset Application */}
            <div className="studio-card rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-300 leading-snug">
                ينطبق كل قالب بالكلام المكتوب فيه مباشرة — ثم يمكنك تعديل طبقاته من تبويب{' '}
                <button
                  type="button"
                  onClick={() => onChangeTab('layers')}
                  className="text-amber-300 font-bold underline cursor-pointer"
                >
                  النص والطبقات
                </button>
              </span>
            </div>

            {/* Save current style as a reusable preset */}
            <div className="studio-card rounded-xl border px-3 py-2.5 space-y-2">
              <div className="text-[11px] font-extrabold text-slate-200 flex items-center justify-between gap-2">
                <span>حفظ الاستايل الحالي كـ Preset</span>
                <span className="text-[9px] text-slate-400 font-semibold">يحفظ الخامات + الإضاءة + المشهد</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={savePresetName}
                  onChange={(e) => setSavePresetName(e.target.value)}
                  placeholder="اسم الاستايل (مثلاً: ذهبي خاص)"
                  className="studio-input flex-1 min-w-0 rounded-lg border px-2.5 py-1.5 text-[11px] placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrentAsPreset}
                  className="shrink-0 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 px-3 py-1.5 text-[11px] font-extrabold cursor-pointer"
                >
                  حفظ
                </button>
              </div>
              {savePresetNotice && (
                <div className="text-[10px] text-emerald-300 font-bold">{savePresetNotice}</div>
              )}
            </div>

            {appliedPresetNotice && (
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-[11px] font-bold text-emerald-300 flex items-center justify-between gap-2">
                <span>✓ {appliedPresetNotice}</span>
                <button
                  type="button"
                  onClick={() => onChangeTab('layers')}
                  className="shrink-0 px-2 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 text-[10px] cursor-pointer"
                >
                  تعديل الطبقات
                </button>
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {PRESET_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPresetCat(c.id)}
                  className={`px-2 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                    presetCat === c.id
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                      : 'bg-white/[0.03] text-slate-400 border-white/[0.07] hover:text-slate-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Preset Cards Grid (2-column visual gallery like reference) */}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredPresets.map((preset) => {
                const isUserPreset = preset.category === 'user' || preset.id.startsWith('user-');
                return (
                <div
                  key={preset.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handlePresetClick(preset)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handlePresetClick(preset); }}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 hover:border-amber-400/70 bg-[#111522] text-right transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.45)] cursor-pointer"
                >
                  {/* Preview */}
                  <div
                    className="h-[96px] w-full flex items-center justify-center px-2 relative overflow-hidden"
                    style={{ background: preset.previewGradient }}
                  >
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
                    {/* Decorative soft glow */}
                    <div className="absolute inset-0 opacity-30" style={{ background: 'radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.35) 0%, transparent 60%)' }} />
                    <span
                      className="relative z-10 block text-center font-black text-white force-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)] leading-[1.15]"
                      style={{
                        fontFamily: `"${preset.sampleLayers[0].fontFamily}", "Cairo", sans-serif`,
                        fontSize: preset.sampleLayers[0].text.length > 10 ? '15px' : preset.sampleLayers[0].text.length > 6 ? '20px' : '26px',
                      }}
                    >
                      {preset.sampleLayers[0].text}
                    </span>
                  </div>

                  {/* Footer label */}
                  <div className="bg-[#0f1420] border-t border-white/[0.07] px-2.5 py-2 flex items-end justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[12px] font-extrabold text-white force-white truncate leading-tight group-hover:text-amber-300 transition-colors">
                        {preset.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate mt-0.5 leading-tight">
                        {preset.nameEn}
                      </div>
                    </div>
                    {isUserPreset ? (
                      <button
                        type="button"
                        title="حذف الاستايل"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteUserPreset(preset.id);
                        }}
                        className="shrink-0 h-6 w-6 rounded-md bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/30 text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    ) : (
                      <span className="text-sm shrink-0 leading-none opacity-90">
                        {preset.badge.split(' ')[0]}
                      </span>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-gradient-to-br from-violet-950/60 via-[#161926] to-cyan-950/40 border border-violet-400/30 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-violet-500/25 border border-violet-400/40 flex items-center justify-center">
                    <Sparkles className="h-4 w-4 text-cyan-300" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white force-white">
                      مساعد الذكاء الاصطناعي
                    </h3>
                    <p className="text-[10px] text-cyan-300/90">
                      Gemini AI + Offline Smart Engine
                    </p>
                  </div>
                </div>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  جاهز بدون نت
                </span>
              </div>

              <textarea
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder='صف فكرتك بكلمة أو جملة... مثال: "عرض تخفيضات ذهبي فاخر" أو "شعار بطولة ألعاب إلكترونية ناري"'
                className="w-full rounded-lg bg-[#0B0D14]/90 border border-white/12 focus:border-cyan-400/60 focus:outline-none p-2.5 text-xs text-white force-white placeholder:text-slate-500 resize-none leading-relaxed"
              />

              <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiApplyText}
                  onChange={(e) => setAiApplyText(e.target.checked)}
                  className="accent-cyan-400 h-3.5 w-3.5"
                />
                <span>استبدال النص الحالي بنص مقترح مناسب للفكرة</span>
              </label>

              <button
                type="button"
                onClick={() => triggerAi(aiPrompt || AI_QUICK_PROMPTS[0])}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 hover:brightness-110 py-2.5 text-xs font-extrabold text-white force-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all cursor-pointer"
              >
                <Wand2 className="h-4 w-4" />
                <span>توليد التصميم ثلاثي الأبعاد الآن</span>
              </button>
            </div>

            {lastAiResult && (
              <div className="studio-card rounded-xl border border-cyan-500/30 p-3 space-y-2">
                <div className="text-[11px] font-bold text-cyan-300">
                  ✓ تم هندسة التصميم بالذكاء الاصطناعي:
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {lastAiResult.summary}
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {lastAiResult.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-400/25"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <SectionCard title="أفكار سريعة بنقرة واحدة" badge="تطبيق فوري">
              <div className="space-y-1.5">
                {AI_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setAiPrompt(q);
                      triggerAi(q);
                    }}
                    className="w-full text-right rounded-lg bg-white/[0.03] hover:bg-violet-500/15 border border-white/[0.06] hover:border-violet-400/40 px-2.5 py-2 text-[11px] text-slate-200 hover:text-white transition-all cursor-pointer"
                  >
                    ✨ {q}
                  </button>
                ))}
              </div>
            </SectionCard>
          </div>
        )}
      </div>
    </aside>
  );
};
