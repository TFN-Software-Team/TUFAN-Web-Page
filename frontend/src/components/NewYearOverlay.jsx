import React, { useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

const INTENSITY_COUNTS = {
  light: 35,
  medium: 65,
  heavy: 110,
};

function SantaSleighSvg() {
  return (
    <svg
      className="newyear-santa-svg"
      viewBox="0 0 280 82"
      width="230"
      height="67"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Sparkle magic trail behind the sleigh */}
      <g className="newyear-sparkle-trail">
        <circle cx="14" cy="46" r="2.2" fill="#fbbf24" opacity="0.85" />
        <circle cx="28" cy="39" r="1.6" fill="#38bdf8" opacity="0.8" />
        <circle cx="38" cy="52" r="2" fill="#fde68a" opacity="0.75" />
        <circle cx="52" cy="43" r="1.4" fill="#fbbf24" opacity="0.7" />
        <path d="M21 29 L22.5 32.5 L26 34 L22.5 35.5 L21 39 L19.5 35.5 L16 34 L19.5 32.5 Z" fill="#fbbf24" opacity="0.85" />
      </g>

      {/* Sleigh runners */}
      <path
        d="M58 63 C72 68, 112 68, 128 60 C134 57, 137 51, 133 48"
        stroke="#f59e0b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line x1="76" y1="54" x2="74" y2="65" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="110" y1="54" x2="112" y2="63" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />

      {/* Gift sack inside sleigh */}
      <ellipse cx="77" cy="39" rx="11" ry="12" fill="#b45309" />
      <path d="M71 29 L77 23 L83 29" fill="#92400e" />
      <rect x="68" y="34" width="8" height="8" rx="1.5" fill="#10b981" />
      <line x1="72" y1="34" x2="72" y2="42" stroke="#fef3c7" strokeWidth="1.2" />

      {/* Santa Claus */}
      <g>
        {/* Santa coat body */}
        <path d="M88 45 C88 33, 108 33, 108 45 Z" fill="#dc2626" />
        {/* White trim */}
        <rect x="89" y="42" width="18" height="3" rx="1.5" fill="#ffffff" />
        {/* Santa head */}
        <circle cx="98" cy="27" r="6.2" fill="#fed7aa" />
        {/* Santa beard */}
        <path d="M93 29 C94 37, 104 37, 104 29 Z" fill="#ffffff" />
        {/* Santa hat */}
        <path d="M91 24 C93 15, 104 14, 105 23 Z" fill="#dc2626" />
        <path d="M91 23 C87 21, 84 22, 83 25" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="82" cy="25.5" r="2.4" fill="#ffffff" />
        <rect x="91" y="22.5" width="14" height="2.8" rx="1.4" fill="#ffffff" />
        {/* Waving arm */}
        <path d="M105 36 L114 29" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="115" cy="28" r="2.1" fill="#ffffff" />
      </g>

      {/* Sleigh body */}
      <path
        d="M62 42 C66 56, 86 58, 118 55 C124 54, 128 48, 125 41 C122 36, 116 38, 112 43 L68 43 Z"
        fill="#dc2626"
      />
      {/* Sleigh gold trim */}
      <path
        d="M64 43 L112 43 C116 39, 121 37, 124 41"
        stroke="#fbbf24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Golden reins */}
      <path
        d="M123 44 Q154 50, 178 39 Q204 44, 232 35"
        stroke="#f59e0b"
        strokeWidth="1.6"
        strokeDasharray="3 2"
        strokeLinecap="round"
      />

      {/* Rear Reindeer */}
      <g transform="translate(154, 18)">
        <ellipse cx="22" cy="24" rx="13" ry="6.5" fill="#92400e" />
        <path d="M31 20 L37 11" stroke="#92400e" strokeWidth="5.2" strokeLinecap="round" />
        <ellipse cx="40" cy="11" rx="5.5" ry="3.8" fill="#92400e" />
        {/* Antlers */}
        <path d="M37 8 L35 2 M35 5 L32 4 M39 8 L41 2 M41 5 L44 4" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
        {/* Legs */}
        <path d="M13 28 L8 37 M17 29 L16 38 M29 28 L33 37 M32 27 L39 33" stroke="#78350f" strokeWidth="2.3" strokeLinecap="round" />
        {/* Tail */}
        <path d="M9 22 L6 19" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Lead Reindeer (Rudolph) */}
      <g transform="translate(210, 14)">
        <ellipse cx="22" cy="24" rx="13.5" ry="6.8" fill="#a16207" />
        <path d="M31 20 L38 11" stroke="#a16207" strokeWidth="5.2" strokeLinecap="round" />
        <ellipse cx="41" cy="11" rx="5.8" ry="3.9" fill="#a16207" />
        {/* Glowing Rudolph red nose */}
        <circle cx="47.5" cy="11.5" r="2.6" fill="#ef4444" />
        <circle cx="47.5" cy="11.5" r="5" fill="#ef4444" opacity="0.28" />
        {/* Antlers */}
        <path d="M38 7 L36 1 M36 4 L33 3 M40 7 L42 1 M42 4 L45 3" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
        {/* Legs */}
        <path d="M13 28 L7 36 M17 29 L15 38 M29 28 L34 37 M33 26 L41 32" stroke="#854d0e" strokeWidth="2.3" strokeLinecap="round" />
        {/* Tail */}
        <path d="M9 22 L6 19" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function PineTreeSvg() {
  return (
    <svg
      className="newyear-tree-svg"
      viewBox="0 0 210 270"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Companion smaller background pine silhouette */}
      <g opacity="0.45">
        <polygon points="160,115 128,175 192,175" fill="#0f5132" />
        <polygon points="160,148 120,215 200,215" fill="#14532d" />
        <polygon points="160,185 114,252 206,252" fill="#166534" />
        <rect x="153" y="250" width="14" height="20" rx="2" fill="#78350f" />
      </g>

      {/* Main decorated New Year Pine Tree */}
      {/* Trunk */}
      <rect x="78" y="232" width="24" height="36" rx="3" fill="#78350f" />
      {/* Tree tiers */}
      <polygon points="90,136 18,236 162,236" fill="#14532d" />
      <polygon points="90,88 30,180 150,180" fill="#166534" />
      <polygon points="90,42 44,122 136,122" fill="#15803d" />

      {/* Subtle snow-dusted bough highlights */}
      <path d="M44 122 Q68 112 90 118 Q112 112 136 122" stroke="#e0f2fe" strokeWidth="3.2" strokeLinecap="round" opacity="0.65" />
      <path d="M30 180 Q60 168 90 175 Q120 168 150 180" stroke="#e0f2fe" strokeWidth="3.5" strokeLinecap="round" opacity="0.58" />
      <path d="M18 236 Q55 224 90 231 Q125 224 162 236" stroke="#e0f2fe" strokeWidth="3.8" strokeLinecap="round" opacity="0.5" />

      {/* Golden garland ribbons */}
      <path d="M58 104 Q90 118 122 100" stroke="#fbbf24" strokeWidth="2.2" strokeDasharray="4 3" strokeLinecap="round" opacity="0.85" />
      <path d="M43 158 Q90 176 138 152" stroke="#fbbf24" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" opacity="0.85" />
      <path d="M30 212 Q90 232 150 206" stroke="#fbbf24" strokeWidth="2.6" strokeDasharray="5 3" strokeLinecap="round" opacity="0.85" />

      {/* Twinkling ornaments */}
      <circle className="newyear-ornament ornament-1" cx="76" cy="96" r="4.5" fill="#ef4444" />
      <circle className="newyear-ornament ornament-2" cx="106" cy="108" r="4" fill="#38bdf8" />
      <circle className="newyear-ornament ornament-3" cx="64" cy="146" r="5" fill="#fbbf24" />
      <circle className="newyear-ornament ornament-1" cx="95" cy="158" r="5" fill="#ff640a" />
      <circle className="newyear-ornament ornament-2" cx="122" cy="166" r="4.5" fill="#ef4444" />
      <circle className="newyear-ornament ornament-3" cx="50" cy="202" r="5.5" fill="#38bdf8" />
      <circle className="newyear-ornament ornament-1" cx="84" cy="214" r="5.5" fill="#fbbf24" />
      <circle className="newyear-ornament ornament-2" cx="118" cy="204" r="5" fill="#ff640a" />
      <circle className="newyear-ornament ornament-3" cx="138" cy="222" r="4.5" fill="#ef4444" />

      {/* Glowing golden star on top */}
      <circle className="newyear-star-glow" cx="90" cy="34" r="17" fill="#fbbf24" opacity="0.22" />
      <path
        d="M90 18 L94.2 28.5 L105.5 29.2 L96.8 36.4 L99.5 47.4 L90 41.3 L80.5 47.4 L83.2 36.4 L74.5 29.2 L85.8 28.5 Z"
        fill="#fbbf24"
        stroke="#fef3c7"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function NewYearOverlay({
  active = false,
  intensity = 'medium',
  showSnow = true,
  showSanta = true,
  showTree = true,
  lang = 'tr',
}) {
  const canvasRef = useRef(null);
  const [effectsPaused, setEffectsPaused] = useState(() => {
    try {
      return localStorage.getItem('user_snow_paused') === 'true';
    } catch {
      return false;
    }
  });

  // Apply html.newyear-theme class while active
  useEffect(() => {
    const root = document.documentElement;
    if (active) {
      root.classList.add('newyear-theme');
    } else {
      root.classList.remove('newyear-theme');
    }
    return () => root.classList.remove('newyear-theme');
  }, [active]);

  useEffect(() => {
    if (!active || !showSnow || effectsPaused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const baseCount = INTENSITY_COUNTS[intensity] || INTENSITY_COUNTS.medium;
    const isMobile = width < 768;
    const flakeCount = Math.round(isMobile ? baseCount * 0.65 : baseCount);

    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.2,
      speedY: 0.45 + Math.random() * 1.15,
      swayAmp: 0.25 + Math.random() * 0.65,
      swayFreq: 0.006 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.55,
      isStar: Math.random() > 0.72,
    }));

    const drawCrystal = (x, y, r, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.8, r * 0.28);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    const drawFrame = (tick) => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains('dark');

      for (const f of flakes) {
        if (!prefersReducedMotion) {
          f.y += f.speedY;
          f.x += Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;
        }

        const color = isDark
          ? `rgba(255, 255, 255, ${f.opacity.toFixed(2)})`
          : `rgba(56, 114, 214, ${(f.opacity * 0.55).toFixed(2)})`;

        if (f.isStar && f.r >= 2.6) {
          drawCrystal(f.x, f.y, f.r * 1.35, color);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
    };

    if (prefersReducedMotion) {
      drawFrame(0);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = null;
    let tick = 0;

    const loop = () => {
      if (document.visibilityState === 'visible') {
        tick += 1;
        drawFrame(tick);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    window.addEventListener('resize', resize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, intensity, showSnow, effectsPaused]);

  if (!active) return null;

  const hasAnyAnimatedEffect = showSnow || showSanta || showTree;

  const toggleEffects = () => {
    const next = !effectsPaused;
    setEffectsPaused(next);
    try {
      localStorage.setItem('user_snow_paused', String(next));
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Background festive scene layer (strictly behind page content via z-index: -1) */}
      {(showSanta || showTree) && (
        <div className="newyear-bg-scene" aria-hidden="true">
          {showSanta && !effectsPaused && (
            <div className="newyear-santa-lane">
              <div className="newyear-santa-carrier">
                <div className="newyear-santa-bob">
                  <SantaSleighSvg />
                </div>
              </div>
            </div>
          )}

          {showTree && (
            <div className={`newyear-tree-backdrop ${effectsPaused ? 'is-paused' : ''}`}>
              <PineTreeSvg />
            </div>
          )}
        </div>
      )}

      {/* Snowfall canvas overlay */}
      {showSnow && !effectsPaused && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 40,
          }}
        />
      )}

      {/* Subtle visitor toggle to pause/resume seasonal effects */}
      {hasAnyAnimatedEffect && (
        <button
          type="button"
          onClick={toggleEffects}
          className="snow-toggle-pill"
          title={
            lang === 'tr'
              ? (effectsPaused ? 'Yılbaşı efektlerini aç' : 'Yılbaşı efektlerini durdur')
              : (effectsPaused ? 'Resume winter effects' : 'Pause winter effects')
          }
          aria-pressed={!effectsPaused}
        >
          <Snowflake size={14} style={{ color: effectsPaused ? 'var(--text-secondary)' : '#38bdf8' }} />
          <span>
            {lang === 'tr'
              ? (effectsPaused ? 'Efektler: Kapalı' : 'Efektler: Açık')
              : (effectsPaused ? 'Effects: Off' : 'Effects: On')}
          </span>
        </button>
      )}
    </>
  );
}
