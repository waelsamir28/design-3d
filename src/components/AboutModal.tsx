import React from 'react';
import {
  Cpu,
  HardDrive,
  Laptop,
  MessageCircle,
  Monitor,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88vh] bg-[#12141C] border border-white/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] bg-gradient-to-l from-amber-500/10 via-[#10121A] to-[#10121A] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 p-[1px] shadow-[0_0_20px_rgba(245,185,66,0.3)]">
              <div className="h-full w-full rounded-[11px] bg-[#12141C] flex items-center justify-center text-lg">
                💎
              </div>
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                <span className="text-amber-400">ALGAMMAL</span> 3D Text Studio
              </h2>
              <p className="text-xs text-slate-400">
                3D TEXT STUDIO – استوديو تجسيم النصوص والـ Typography ثلاثي الأبعاد (WebGL 2.0 / PBR)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Target Audience */}
          <div className="rounded-xl bg-[#161923] border border-white/[0.07] p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              <span>🎯 لمن صُمم هذا البرنامج؟</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-2.5">
                <strong className="text-white block mb-0.5">🎨 مصممو الجرافيك والسوشيال ميديا</strong>
                لابتكار عناوين منشورات وإعلانات تجذب الانتباه وترفع نسب التفاعل.
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-2.5">
                <strong className="text-white block mb-0.5">🎬 صناع المحتوى واليوتيوبرز</strong>
                لتصميم صور مصغرة (Thumbnails) وعناوين فيديو سينمائية خاطفة للأبصار.
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-2.5">
                <strong className="text-white block mb-0.5">🏬 أصحاب المتاجر والمسوقون</strong>
                لتصميم بانرات العروض الترويجية ومواسم التخفيضات الكبرى.
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-2.5">
                <strong className="text-white block mb-0.5">🖋 الخطاطون ومصممو الهويات</strong>
                لتحويل الشعارات والكلمات إلى مجسمات حقيقية فاخرة.
              </div>
            </div>
          </div>

          {/* Desktop & System Requirements */}
          <div className="rounded-xl bg-[#161923] border border-white/[0.07] p-4 space-y-3">
            <h3 className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
              <Laptop className="h-4 w-4" />
              <span>💻 نسخة الديسكتوب (Windows) ومتطلبات التشغيل</span>
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              يتوفر بنسخة تثبيت مريحة ونسخة محمولة (<span className="font-mono-num text-amber-300">Portable .exe</span>) تعمل مباشرة بنقرة واحدة بدون إنترنت وبأداء 60 إطار/ثانية مع تشفير آمن للمشاريع (AES Vault Encryption).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="rounded-lg bg-black/30 border border-white/[0.06] p-2.5 text-center space-y-1">
                <Monitor className="h-4 w-4 text-amber-400 mx-auto" />
                <div className="font-bold text-white">Windows 10 / 11</div>
                <div className="text-[10px] text-slate-400">بنية 64-bit</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/[0.06] p-2.5 text-center space-y-1">
                <Cpu className="h-4 w-4 text-cyan-400 mx-auto" />
                <div className="font-bold text-white">Core i3 فما فوق</div>
                <div className="text-[10px] text-slate-400">أو معالج AMD مكافئ</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/[0.06] p-2.5 text-center space-y-1">
                <HardDrive className="h-4 w-4 text-emerald-400 mx-auto" />
                <div className="font-bold text-white">RAM 4GB / 8GB</div>
                <div className="text-[10px] text-slate-400">يفضل 8 جيجابايت</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/[0.06] p-2.5 text-center space-y-1">
                <Sparkles className="h-4 w-4 text-violet-400 mx-auto" />
                <div className="font-bold text-white">WebGL 2.0</div>
                <div className="text-[10px] text-slate-400">DirectX 11 تسريع GPU</div>
              </div>
            </div>
          </div>

          {/* Developer & Copyright */}
          <div className="rounded-xl bg-gradient-to-br from-amber-500/12 via-[#161923] to-emerald-500/10 border border-amber-500/30 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <ShieldCheck className="h-4 w-4" />
                <span>المطور وحقوق الملكية الفكرية</span>
              </div>
              <div className="text-sm font-black text-white">
                تطوير وبرمجة م / وائل الجمال |{' '}
                <span dir="ltr" className="text-amber-300 font-mono-num text-xs">
                  01222355769
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                جميع الحقوق محفوظة | 2026 - 2027
              </div>
            </div>

            <a
              href="https://wa.me/201222355769"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1210] font-extrabold px-4 py-2.5 text-xs shadow-lg transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span dir="ltr" className="font-mono-num">01222355769</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
