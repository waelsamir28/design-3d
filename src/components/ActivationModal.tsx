import React, { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Fingerprint,
  KeyRound,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { normalizeCode, verifyActivationKey } from '../engine/licensing';

interface ActivationModalProps {
  open: boolean;
  onClose: () => void;
  deviceCode: string;
  isPro: boolean;
  lockedFeatureReason?: string | null;
  onActivated: (activationKey: string) => void;
}

export const ActivationModal: React.FC<ActivationModalProps> = ({
  open,
  onClose,
  deviceCode,
  isPro,
  lockedFeatureReason,
  onActivated,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justActivated, setJustActivated] = useState(false);

  if (!open) return null;

  const handleCopyDeviceCode = () => {
    navigator.clipboard.writeText(deviceCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    });
  };

  const handleSendWhatsApp = () => {
    const msg = encodeURIComponent(
      `السلام عليكم مهندس وائل الجمال 🌟\nأرغب في تفعيل برنامج Design 3D Studio لفتح التصدير بالكامل\n\n💻 كود الجهاز الخاص بي:\n${deviceCode}\n\nشكراً لحضرتك.`
    );
    window.open(`https://wa.me/201222355769?text=${msg}`, '_blank');
  };

  const handleVerifyAndActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleaned = normalizeCode(keyInput);
    if (!cleaned) {
      setErrorMsg('يرجى لصق كود التفعيل المُرسل لك من الدعم الفني أولاً.');
      return;
    }

    if (verifyActivationKey(deviceCode, cleaned)) {
      onActivated(cleaned);
      setJustActivated(true);
      setKeyInput('');
    } else {
      setErrorMsg(
        'كود التفعيل غير صحيح أو لا يطابق كود هذا الجهاز. يرجى التأكد من الكود أو التواصل مع الدعم الفني (01222355769).'
      );
    }
  };

  const handleClose = () => {
    setJustActivated(false);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-lg flex items-center justify-center p-3 sm:p-5">
      <div className="relative w-full max-w-3xl rounded-3xl bg-[#0D1018] border border-amber-400/25 shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_60px_rgba(245,185,66,0.1)] overflow-hidden">
        {/* Top subtle golden light line */}
        <div className="h-[2px] w-full bg-gradient-to-l from-transparent via-amber-400 to-transparent" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          title="إغلاق"
          className="absolute top-4 left-4 z-20 h-8 w-8 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {justActivated || isPro ? (
          /* === REDESIGNED GOLDEN ACTIVATION CERTIFICATE VIEW === */
          <div className="relative p-6 sm:p-8 text-center overflow-hidden">
            {/* Ambient radial glow */}
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-emerald-500/20 blur-[90px]" />

            <div className="relative z-10 max-w-xl mx-auto space-y-5">
              {/* Emblem */}
              <div className="mx-auto relative w-20 h-20">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-amber-400 blur-lg opacity-45 animate-pulse" />
                <div className="relative h-full w-full rounded-2xl bg-gradient-to-br from-emerald-500/25 to-amber-500/20 border-2 border-emerald-400/70 flex items-center justify-center shadow-2xl">
                  <Award className="h-10 w-10 text-amber-300" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-1 text-[11px] font-extrabold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>ترخيص رسمي مُفعّل مدى الحياة على هذا الجهاز</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white force-white">
                  🎉 تهانينا! تم تفعيل البرنامج بنجاح
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  أصبحت جميع خيارات التصدير مفتوحة بالكامل الآن — يمكنك التصدير بدقة{' '}
                  <strong className="text-amber-300">4K Ultra HD</strong> وملفات{' '}
                  <strong className="text-cyan-300">فوتوشوب PSD</strong> ومجسمات{' '}
                  <strong className="text-emerald-300">OBJ / SVG</strong> وشيت الحركة 360° بكل حرية.
                </p>
              </div>

              {/* Certificate Info Strip */}
              <div className="rounded-2xl bg-[#131724] border border-amber-400/25 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-right">
                <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                  <div className="text-[10px] text-slate-400 mb-1">كود الجهاز المُفعّل</div>
                  <div
                    dir="ltr"
                    className="font-mono-num text-xs font-black text-amber-300 tracking-wider text-right"
                  >
                    {deviceCode}
                  </div>
                </div>
                <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                  <div className="text-[10px] text-slate-400 mb-1">مطور البرنامج والدعم الفني</div>
                  <div className="text-xs font-black text-white force-white">
                    م / وائل الجمال
                  </div>
                  <div dir="ltr" className="font-mono-num text-[11px] text-emerald-400 text-right">
                    01222355769
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto min-w-[240px] py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:brightness-110 text-white force-white text-sm font-black shadow-[0_10px_28px_rgba(16,185,129,0.35)] transition-all cursor-pointer"
              >
                العودة للاستوديو وبدء التصدير ✨
              </button>
            </div>
          </div>
        ) : (
          /* === REDESIGNED SPLIT-PANEL ACTIVATION TERMINAL === */
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Right Decorative Luxury Showcase Column (5 cols) */}
            <div
              className="md:col-span-5 p-6 flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-l border-white/[0.08] relative overflow-hidden"
              style={{
                background:
                  'linear-gradient(160deg, #1b160c 0%, #121521 48%, #0b0e16 100%)',
              }}
            >
              {/* Soft background radial glow */}
              <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-amber-500/20 blur-3xl" />

              <div className="relative z-10 space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 p-[1.5px] shadow-[0_0_24px_rgba(245,185,66,0.35)]">
                  <div className="h-full w-full rounded-[14px] bg-[#10131C] flex items-center justify-center">
                    <KeyRound className="h-6 w-6 text-amber-400" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl font-black text-white force-white leading-tight">
                    تفعيل Design <span className="text-amber-400">3D</span> Studio
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    كل أدوات التصميم والخامات والقوالب مفتوحة بالكامل — التفعيل يفتح لك{' '}
                    <strong className="text-amber-300">مركز التصدير الشامل</strong> بلا حدود.
                  </p>
                </div>

                {/* Unlockable Export Features List */}
                <div className="space-y-2 pt-1">
                  <div className="text-[10.5px] font-extrabold text-amber-300/90 flex items-center gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    <span>ما يفتحه التفعيل فوراً:</span>
                  </div>
                  <ul className="space-y-1.5 text-[11.5px] text-slate-200">
                    {[
                      'تصدير صور PNG شفافة حتى دقة 4K Ultra HD',
                      'ملفات فوتوشوب Layered PSD (5 طبقات منفصلة)',
                      'مجسمات ثلاثية الأبعاد 3D بصيغة OBJ',
                      'ملفات فيكتور SVG للطباعة والقص بالليزر',
                      'شيت الحركة الدورانية 360° وتشفير المشاريع',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-0.5 h-4 w-4 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5 text-amber-300" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Developer Signature Footer */}
              <div className="relative z-10 rounded-xl bg-black/35 border border-white/[0.08] p-3 space-y-0.5">
                <div className="text-[10px] text-slate-400">الدعم الفني ومطور البرنامج</div>
                <div className="text-xs font-black text-amber-300">
                  م / وائل الجمال | <span dir="ltr" className="font-mono-num text-emerald-400">01222355769</span>
                </div>
              </div>
            </div>

            {/* Left Interactive Activation Form Column (7 cols) */}
            <div className="md:col-span-7 p-6 flex flex-col justify-center space-y-5 bg-[#0F121B]">
              {lockedFeatureReason && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-red-200">
                  <Lock className="h-4 w-4 text-red-400 shrink-0" />
                  <span className="leading-relaxed">{lockedFeatureReason}</span>
                </div>
              )}

              {/* Step 1: Device ID Engraved Ticket */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-amber-500 text-[#10121A] text-xs font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-white force-white">
                      انسخ كود جهازك وأرسله للدعم الفني
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      كود فريد خاص بالجهاز المثبت عليه البرنامج
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#090B11] border border-amber-400/30 p-3.5 space-y-3 shadow-inner">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Fingerprint className="h-5 w-5 text-amber-400 shrink-0" />
                      <span
                        dir="ltr"
                        className="font-mono-num text-sm sm:text-base font-black tracking-[0.14em] text-amber-200 select-all truncate"
                      >
                        {deviceCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyDeviceCode}
                      className="shrink-0 flex items-center gap-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-300">تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>نسخ الكود</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSendWhatsApp}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:brightness-110 text-white force-white py-2.5 text-xs font-extrabold shadow-md transition-all cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>إرسال كود الجهاز عبر واتساب للمطور (01222355769)</span>
                  </button>
                </div>
              </div>

              {/* Step 2: Enter Received Key */}
              <form onSubmit={handleVerifyAndActivate} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-amber-500 text-[#10121A] text-xs font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-white force-white">
                      أدخل كود التفعيل المُرسل إليك
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      يفتح التصدير بالكامل فوراً بمجرد الضغط على تفعيل
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  dir="ltr"
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="PRO-XXXX-XXXX-XXXX-XXXX"
                  className="w-full rounded-xl bg-[#090B11] border border-white/15 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none py-3.5 px-4 text-center font-mono-num text-sm sm:text-base font-black tracking-[0.15em] uppercase text-white force-white placeholder:text-slate-600 transition-all"
                />

                {errorMsg && (
                  <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2 text-[11px] font-bold text-red-300">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-500 to-amber-600 hover:brightness-110 text-[#10121A] text-sm font-black flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(245,185,66,0.32)] cursor-pointer transition-all"
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                  <span>تفعيل البرنامج وفتح التصدير</span>
                  <Sparkles className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
