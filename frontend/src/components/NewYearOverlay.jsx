import React, { useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

const INTENSITY_COUNTS = {
  light: 35,
  medium: 65,
  heavy: 110,
};

export default function NewYearOverlay({ active = false, intensity = 'medium', lang = 'tr' }) {
  const canvasRef = useRef(null);
  const [snowPaused, setSnowPaused] = useState(() => {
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
    if (!active || snowPaused) return;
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

        // Light mode: crisp icy sky-blue flakes so they are clearly visible on light backgrounds
        // Dark mode: soft glowing snow-white flakes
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
  }, [active, intensity, snowPaused]);

  if (!active) return null;

  const toggleSnow = () => {
    const next = !snowPaused;
    setSnowPaused(next);
    try {
      localStorage.setItem('user_snow_paused', String(next));
    } catch {
      // ignore
    }
  };

  return (
    <>
      {!snowPaused && (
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

      {/* Subtle visitor toggle to pause/resume snowfall */}
      <button
        type="button"
        onClick={toggleSnow}
        className="snow-toggle-pill"
        title={lang === 'tr' ? (snowPaused ? 'Kar yağışını aç' : 'Kar yağışını durdur') : (snowPaused ? 'Resume snow' : 'Pause snow')}
        aria-pressed={!snowPaused}
      >
        <Snowflake size={14} style={{ color: snowPaused ? 'var(--text-secondary)' : '#38bdf8' }} />
        <span>
          {lang === 'tr'
            ? (snowPaused ? 'Kar: Kapalı' : 'Kar: Açık')
            : (snowPaused ? 'Snow: Off' : 'Snow: On')}
        </span>
      </button>
    </>
  );
}
