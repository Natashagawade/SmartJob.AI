import React, { useEffect, useRef, useState } from 'react';

function useCountUp(target, duration = 1000, active = true) {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    const startVal = 0;
    const endVal = typeof target === 'number' ? target : 0;

    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      // Ease out
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(startVal + (endVal - startVal) * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => rafRef.current && cancelAnimationFrame(rafRef.current);
  }, [target, duration, active]);

  return value;
}

export default function AnalyticsTile({
  icon: Icon, label, value, sub, color = '#BFBFBF', delay = 0, suffix = '', live = false
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.2 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const numericVal = typeof value === 'number' ? value : parseFloat(value) || 0;
  const animated = useCountUp(numericVal, 900, visible);

  const displayValue = typeof value === 'string' && value.includes('%')
    ? `${animated}%`
    : `${animated}${suffix}`;

  return (
    <div
      ref={ref}
      className="card-flat p-5 transition-all duration-500 relative overflow-hidden group"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(20px)',
        transitionDelay: `${delay}ms`,
        background: '#161616',
        cursor: 'default',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = '#333'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A2A2A'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      {/* Glow effect background */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: `radial-gradient(circle at top left, ${color}08 0%, transparent 60%)` }} />

      <div className="flex items-start justify-between mb-4">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <div className="flex items-center gap-1.5">
          {live && (
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#4ade80', animation: 'pulse 2s ease-in-out infinite' }} />
              <span className="text-[9px] font-bold tracking-wider text-[#4ade80] uppercase">Live</span>
            </div>
          )}
          {sub && !live && (
            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
              style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
              {sub}
            </span>
          )}
        </div>
      </div>

      <div>
        <p className="text-2xl font-extrabold text-white mb-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {displayValue}
        </p>
        <p className="text-xs text-[#6B6B6B] font-medium leading-tight">{label}</p>
      </div>
    </div>
  );
}
