import React, { useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Upload,
  X,
} from 'lucide-react';
import { StudioProject } from '../types/studio';
import { Viewport3DHandle } from './Viewport3D';
import {
  buildLayeredPsdBlob,
  decryptProjectVault,
  downloadBlob,
  encryptProjectVault,
  exportProjectSvg,
} from '../engine/exporters';
import { ProBadge } from './StudioControls';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  viewportRef: React.RefObject<Viewport3DHandle | null>;
  project: StudioProject;
  isPro: boolean;
  onRequirePro: (reason: string) => void;
  onLoadProject: (proj: StudioProject) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  viewportRef,
  project,
  isPro,
  onRequirePro,
  onLoadProject,
}) => {
  const [pngRes, setPngRes] = useState<'1080p' | '2k' | '4k'>('4k');
  const [pngTransparent, setPngTransparent] = useState(true);
  const [psdRes, setPsdRes] = useState<'1080p' | '2k'>('1080p');
  const [turntableFrames, setTurntableFrames] = useState<12 | 16>(12);
  const [turntablePreview, setTurntablePreview] = useState<string | null>(null);

  const [vaultPassword, setVaultPassword] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const vaultFileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const resMap = {
    '1080p': [1920, 1080] as const,
    '2k': [2560, 1440] as const,
    '4k': [3840, 2160] as const,
  };

  const runAction = async (key: string, fn: () => Promise<void>, successText: string) => {
    setBusyKey(key);
    setStatusMsg(null);
    try {
      await fn();
      setStatusMsg({ type: 'ok', text: successText });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'حدث خطأ أثناء عملية التصدير.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const requireExportActivation = (label: string) => {
    onRequirePro(`ميزة التصدير (${label}) مغلقة بالكامل — يرجى تفعيل البرنامج لفتح جميع صيغ التصدير.`);
  };

  const handleExportPng = () => {
    if (!isPro) {
      requireExportActivation(`صورة PNG بدقة ${pngRes.toUpperCase()}`);
      return;
    }
    return runAction(
      'png',
      async () => {
        const vp = viewportRef.current;
        if (!vp) throw new Error('محرك العرض غير جاهز');
        const [w, h] = resMap[pngRes];
        const blob = await vp.renderPngBlob(w, h, pngTransparent);
        downloadBlob(blob, `Design3DStudio_${pngRes}_${pngTransparent ? 'Transparent' : 'BG'}.png`);
      },
      `تم تصدير صورة PNG بدقة ${pngRes.toUpperCase()} بنجاح!`
    );
  };

  const handleExportPsd = () => {
    if (!isPro) {
      requireExportActivation('ملف فوتوشوب متعدد الطبقات Layered PSD');
      return;
    }
    return runAction(
      'psd',
      async () => {
        const vp = viewportRef.current;
        if (!vp) throw new Error('محرك العرض غير جاهز');
        const [w, h] = resMap[psdRes];
        const passes = await vp.renderPsdPasses(w, h);
        const blob = buildLayeredPsdBlob(passes);
        downloadBlob(blob, `Design3DStudio_Layered_${psdRes}.psd`);
      },
      'تم إنشاء وتصدير ملف فوتوشوب PSD متعدد الطبقات بنجاح (5 طبقات منفصلة)!'
    );
  };

  const handleExportObj = () => {
    if (!isPro) {
      requireExportActivation('مجسم 3D بصيغة OBJ');
      return;
    }
    return runAction(
      'obj',
      async () => {
        const vp = viewportRef.current;
        if (!vp) throw new Error('محرك العرض غير جاهز');
        const objText = vp.exportObjString();
        const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
        downloadBlob(blob, 'Design3DStudio_Mesh.obj');
      },
      'تم تصدير المجسم ثلاثي الأبعاد بصيغة OBJ (جاهز لبرامج Blender و Cinema 4D)!'
    );
  };

  const handleExportGlb = () => {
    if (!isPro) { requireExportActivation('مجسم ثلاثي الأبعاد بخاماته بصيغة GLB'); return; }
    return runAction('glb', async () => {
      const vp = viewportRef.current;
      if (!vp) throw new Error('محرك العرض غير جاهز');
      downloadBlob(await vp.exportGlbBlob(), 'Design3DStudio_Model.glb');
    }, 'تم تصدير النموذج بصيغة GLB بخاماته بنجاح.');
  };

  const handleExportSvg = () => {
    if (!isPro) {
      requireExportActivation('ملف فيكتور SVG Vector');
      return;
    }
    return runAction(
      'svg',
      async () => {
        const svgStr = exportProjectSvg(project.layers);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        downloadBlob(blob, 'Design3DStudio_Vector.svg');
      },
      'تم تصدير ملف الفيكتور SVG للطباعة والقص بالليزر بنجاح!'
    );
  };

  const handleExportTurntable = () => {
    if (!isPro) {
      requireExportActivation('شيت الحركة الدورانية 360°');
      return;
    }
    return runAction(
      'turntable',
      async () => {
        const vp = viewportRef.current;
        if (!vp) throw new Error('محرك العرض غير جاهز');
        const dataUrl = await vp.renderTurntableSheet(turntableFrames, 360);
        setTurntablePreview(dataUrl);
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        downloadBlob(blob, `Design3DStudio_Turntable360_${turntableFrames}f.png`);
      },
      `تم تصدير شيت الحركة الدورانية 360° (${turntableFrames} إطاراً شفافاً) بنجاح!`
    );
  };

  const handleSaveVault = () => {
    if (!isPro) {
      requireExportActivation('حفظ وتصدير ملف المشروع .d3ds');
      return;
    }
    return runAction(
      'vaultSave',
      async () => {
        const encryptedText = await encryptProjectVault(project, vaultPassword);
        const blob = new Blob([encryptedText], { type: 'application/json' });
        downloadBlob(
          blob,
          vaultPassword.trim()
            ? 'Design3DStudio_EncryptedVault.d3ds'
            : 'Design3DStudio_Project.d3ds'
        );
      },
      vaultPassword.trim()
        ? 'تم حفظ النسخة الاحتياطية مشفرة بتقنية AES-256-GCM بنجاح!'
        : 'تم حفظ ملف المشروع (.d3ds) بنجاح!'
    );
  };

  const handleLoadVault = async (file: File | undefined) => {
    if (!file) return;
    await runAction(
      'vaultLoad',
      async () => {
        const txt = await file.text();
        const loaded = await decryptProjectVault(txt, vaultPassword);
        onLoadProject(loaded);
      },
      'تم فك التشفير واستعادة المشروع بنجاح!'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="studio-panel w-full max-w-4xl max-h-[90vh] border rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="studio-header px-5 py-4 border-b flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Download className="h-4.5 w-4.5 text-amber-400" />
              <span>مركز التصدير الشامل (Ultimate Export Suite)</span>
              <ProBadge unlocked={isPro} size="sm" />
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              تصدير احترافي لجميع برامج التصميم والمونتاج والطباعة ثلاثية الأبعاد
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Locked Export Notice Banner when NOT activated */}
        {!isPro && (
          <div className="mx-5 mt-4 rounded-xl bg-gradient-to-l from-red-600/20 via-rose-950/40 to-amber-500/15 border border-red-500/40 px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <div className="h-8 w-8 rounded-lg bg-red-600/25 border border-red-400/50 flex items-center justify-center shrink-0">
                <Lock className="h-4 w-4 text-red-400" />
              </div>
              <div>
                <div className="font-extrabold text-white flex items-center gap-1.5">
                  <span>التصدير مغلق بالكامل حتى تفعيل البرنامج</span>
                  <ProBadge unlocked={false} />
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  جميع أدوات وخامات وقوالب التصميم مفتوحة للتجربة، ولتصدير أعمالك بأي صيغة يرجى تفعيل النسخة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRequirePro('تفعيل البرنامج يفتح التصدير بالكامل لجميع الصيغ والدقات.')}
              className="shrink-0 flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-white force-white px-3.5 py-2 text-xs font-extrabold shadow-lg cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>تفعيل البرنامج الآن</span>
            </button>
          </div>
        )}

        {/* Status Toast */}
        {statusMsg && (
          <div
            className={`mx-5 mt-4 rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 border ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Export Cards Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Transparent PNG (ALL resolutions locked behind PRO) */}
          <div className="studio-card rounded-xl border p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <span>PNG مفرغ حتى دقة 4K UHD</span>
                      <ProBadge unlocked={isPro} size="sm" />
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      شفاف ونقي 100% لفوتوشوب وكانفا وبريمير
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['1080p', '2k', '4k'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPngRes(r)}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-mono-num font-bold border cursor-pointer flex items-center justify-center gap-1 ${
                      pngRes === r
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.03] border-white/10 text-slate-400'
                    }`}
                  >
                    <span>{r === '4k' ? '4K UHD' : r.toUpperCase()}</span>
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pngTransparent}
                  onChange={(e) => setPngTransparent(e.target.checked)}
                  className="accent-amber-500 h-3.5 w-3.5"
                />
                <span>خلفية شفافة مفرغة 100% بدون حواف بيضاء</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleExportPng}
              disabled={busyKey !== null}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-600 hover:brightness-110 text-[#12141C] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'png' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !isPro ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                تصدير صورة PNG ({resMap[pngRes][0]}×{resMap[pngRes][1]})
              </span>
              <ProBadge unlocked={isPro} />
            </button>
          </div>

          {/* 2. Layered PSD (PRO) */}
          <div className="studio-card rounded-xl border border-cyan-500/25 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <span>فوتوشوب متعدد الطبقات (PSD)</span>
                      <ProBadge unlocked={isPro} size="sm" />
                    </h3>
                    <p className="text-[10px] text-cyan-300/90">ملف .PSD حقيقي بـ 5 طبقات منفصلة</p>
                  </div>
                </div>
              </div>

              <ul className="text-[10px] text-slate-300 space-y-1 bg-black/25 rounded-lg p-2.5 border border-white/[0.06]">
                <li>• <strong className="text-amber-300">Face Plate:</strong> وجه الحروف مستقل لتغيير اللون أو الخامة</li>
                <li>• <strong className="text-amber-300">3D Bevels &amp; Depth:</strong> الحواف المعدنية والعمق المجسم</li>
                <li>• <strong className="text-amber-300">Outer Rim Casing:</strong> الإطار الخارجي في طبقة مستقلة</li>
                <li>• <strong className="text-cyan-300">Neon Bloom (Screen)</strong> + <strong className="text-slate-200">Shadow (Multiply)</strong></li>
              </ul>

              <div className="grid grid-cols-2 gap-1.5">
                {(['1080p', '2k'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPsdRes(r)}
                    className={`py-1 rounded-lg text-[11px] font-mono-num font-bold border cursor-pointer ${
                      psdRes === r
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.03] border-white/10 text-slate-400'
                    }`}
                  >
                    {r === '1080p' ? 'Full HD (1920×1080)' : '2K QHD (2560×1440)'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportPsd}
              disabled={busyKey !== null}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white force-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busyKey === 'psd' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !isPro ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Layers className="h-4 w-4" />
              )}
              <span>تصدير ملف فوتوشوب PSD</span>
              <ProBadge unlocked={isPro} />
            </button>
          </div>

          {/* 3. 3D OBJ + 4. SVG Vector (PRO) */}
          <div className="studio-card rounded-xl border p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Box className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <span>تصدير مجسم 3D (OBJ) وفيكتور (SVG)</span>
                    <ProBadge unlocked={isPro} size="sm" />
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    لمحركات Blender / Cinema 4D / 3ds Max والقص بالليزر
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleExportObj}
                disabled={busyKey !== null}
                className="py-2.5 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {!isPro ? <Lock className="h-3.5 w-3.5 text-red-400" /> : <Box className="h-3.5 w-3.5" />}
                <span>تصدير (.OBJ)</span>
              </button>
              <button
                type="button"
                onClick={handleExportGlb}
                disabled={busyKey !== null}
                className="py-2.5 px-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {!isPro ? <Lock className="h-3.5 w-3.5 text-red-400" /> : <Box className="h-3.5 w-3.5" />}
                <span>تصدير (.GLB)</span>
              </button>
              <button
                type="button"
                onClick={handleExportSvg}
                disabled={busyKey !== null}
                className="py-2.5 px-3 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 text-violet-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {!isPro ? <Lock className="h-3.5 w-3.5 text-red-400" /> : <FileCode2 className="h-3.5 w-3.5" />}
                <span>فيكتور (.SVG)</span>
              </button>
            </div>
          </div>

          {/* 5. 360° Turntable Sprite Sheet (PRO) */}
          <div className="studio-card rounded-xl border p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/30 flex items-center justify-center text-fuchsia-300">
                    <Film className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <span>شيت حركة 360°</span>
                      <ProBadge unlocked={isPro} size="sm" />
                    </h3>
                    <p className="text-[10px] text-slate-400">لتطبيقات الويب والموشن جرافيك</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  {([12, 16] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTurntableFrames(f)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border cursor-pointer ${
                        turntableFrames === f
                          ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-400'
                      }`}
                    >
                      {f}F
                    </button>
                  ))}
                </div>
              </div>

              {turntablePreview && (
                <div className="rounded-lg checker-bg border border-white/10 p-1.5 max-h-24 overflow-hidden flex items-center justify-center">
                  <img
                    src={turntablePreview}
                    alt="360 Sprite Preview"
                    className="max-h-20 object-contain"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportTurntable}
              disabled={busyKey !== null}
              className="w-full py-2.5 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-fuchsia-200 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              {busyKey === 'turntable' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !isPro ? (
                <Lock className="h-3.5 w-3.5 text-red-400" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              <span>توليد وتصدير شيت 360° ({turntableFrames} إطار)</span>
              <ProBadge unlocked={isPro} />
            </button>
          </div>

          {/* 6. Project Export / AES Vault Backup (Save locked behind PRO) */}
          <div className="studio-card md:col-span-2 rounded-xl border border-amber-500/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <span>تصدير وحفظ المشروع (AES-256 Vault)</span>
                  <ProBadge unlocked={isPro} />
                </h3>
                <p className="text-[10px] text-slate-400">
                  احفظ مشروعك بصيغة .d3ds مع خيار التشفير بكلمة مرور أو افتح مشروعاً سابقاً
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <input
                type="password"
                value={vaultPassword}
                onChange={(e) => setVaultPassword(e.target.value)}
                placeholder="كلمة مرور التشفير (اختياري)"
                className="studio-input flex-1 sm:w-44 rounded-lg border px-2.5 py-1.5 text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
              />
              <button
                type="button"
                onClick={handleSaveVault}
                disabled={busyKey !== null}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {!isPro ? <Lock className="h-3.5 w-3.5 text-red-400" /> : <Download className="h-3.5 w-3.5" />}
                <span>حفظ وتصدير</span>
              </button>
              <button
                type="button"
                onClick={() => vaultFileRef.current?.click()}
                disabled={busyKey !== null}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/12 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>فتح مشروع</span>
              </button>
              <input
                ref={vaultFileRef}
                type="file"
                accept=".d3ds,.json"
                className="hidden"
                onChange={(e) => handleLoadVault(e.target.files?.[0])}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
