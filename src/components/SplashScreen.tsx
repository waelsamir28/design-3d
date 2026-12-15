import React, { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

const BOOT_STEPS = [
  { at: 0, text: 'جاري تهيئة محرك WebGL 2.0 والتسريع العتادي...' },
  { at: 24, text: 'تحميل مكتبة الخطوط العربية والعالمية...' },
  { at: 50, text: 'توليد الخامات الفيزيائية السينمائية (PBR Materials)...' },
  { at: 76, text: 'تجهيز القوالب ثلاثية الأبعاد واستوديو الإضاءة...' },
  { at: 95, text: 'اكتمل التحميل — مرحباً بك في ALGAMMAL 3D Text Studio!' },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const start = performance.now();
    const duration = 2350; // smooth ~2.35s counter
    let rafId = 0;
    let doneTimeout: number | undefined;
    let fadeTimeout: number | undefined;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      setProgress(100);
      fadeTimeout = window.setTimeout(() => {
        setFading(true);
        doneTimeout = window.setTimeout(() => onCompleteRef.current(), 480);
      }, 260);
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic for silky counter feel
      const eased = 1 - Math.pow(1 - t, 2.4);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);

    // Hard safety fallback (in case RAF is throttled in background)
    const hardFallback = window.setTimeout(finish, 3500);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardFallback);
      if (fadeTimeout) window.clearTimeout(fadeTimeout);
      if (doneTimeout) window.clearTimeout(doneTimeout);
    };
  }, []);

  const currentStep =
    [...BOOT_STEPS].reverse().find((s) => progress >= s.at)?.text || BOOT_STEPS[0].text;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#06070B] overflow-hidden transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse at 50% 40%, #241908 0%, #0d0f18 46%, #05060a 100%)',
      }}
    >
      {/* Subtle geometric studio grid lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(245,185,66,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(245,185,66,0.35) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Central glowing aura */}
      <div className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-amber-500/15 blur-[110px] animate-pulse-aura" />

      {/* Main Card Content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-md w-full">
        {/* Floating 3D Gem Logo */}
        <div className="relative mb-6 animate-float-gem">
          <div className="h-24 w-24 rounded-3xl bg-gradient-to-br from-amber-200 via-amber-500 to-amber-700 p-[2px] shadow-[0_0_50px_rgba(245,185,66,0.45)]">
            <div className="h-full w-full rounded-[22px] bg-[#0E1018] flex items-center justify-center">
              <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
                <path
                  d="M24 4L42 14.4V33.6L24 44L6 33.6V14.4L24 4Z"
                  stroke="#F5B942"
                  strokeWidth="2.4"
                  fill="url(#splashGem)"
                  fillOpacity="0.32"
                />
                <path
                  d="M24 4V24M24 24L42 14.4M24 24L6 14.4M24 24V44"
                  stroke="#FDE08D"
                  strokeWidth="1.8"
                />
                <circle cx="24" cy="24" r="3.5" fill="#FDE08D" />
                <defs>
                  <linearGradient id="splashGem" x1="6" y1="4" x2="42" y2="44">
                    <stop stopColor="#FDE08D" />
                    <stop offset="0.55" stopColor="#F5B942" />
                    <stop offset="1" stopColor="#B45309" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-400/30 px-3 py-1 text-[10px] font-extrabold text-amber-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>3D TEXT STUDIO — استوديو تجسيم النصوص</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-1.5">
          <span className="text-amber-400">ALGAMMAL</span> 3D
        </h1>
        <p className="text-xs sm:text-sm text-amber-200/80 font-semibold mb-7">
          Typography & Text Effects Studio — استوديو احترافي للتصميم ثلاثي الأبعاد
        </p>

        {/* Professional Animated Percentage Counter + Progress Bar */}
        <div className="w-full space-y-2.5 bg-[#11141E]/85 backdrop-blur-md border border-amber-500/20 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-end justify-between">
            <span className="text-[11px] font-bold text-slate-300 text-right truncate max-w-[74%]">
              {currentStep}
            </span>
            <div className="font-mono-num text-2xl font-black bg-gradient-to-l from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent leading-none">
              {progress}
              <span className="text-xs font-bold text-amber-300 mr-0.5">%</span>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden p-[1px]">
            <div
              className="h-full rounded-full bg-gradient-to-l from-amber-200 via-amber-400 to-amber-600 shadow-[0_0_14px_rgba(245,185,66,0.75)] transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono-num pt-0.5">
            <span>WebGL 2.0 • PBR • 60 FPS</span>
            <span>STUDIO EDITION v2.7</span>
          </div>
        </div>
      </div>

      {/* Developer Footer inside Splash */}
      <div className="absolute bottom-6 inset-x-0 flex flex-col items-center gap-1 text-center px-4">
        <div className="text-xs font-bold text-slate-300">
          تطوير وبرمجة <span className="text-amber-300">م / وائل الجمال</span> |{' '}
          <span dir="ltr" className="font-mono-num text-emerald-400">
            01222355769
          </span>
        </div>
        <div className="text-[10px] text-slate-500">جميع الحقوق محفوظة | 2026 - 2027</div>
      </div>
    </div>
  );
};
