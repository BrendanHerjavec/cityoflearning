import { useEffect, useRef, useState } from 'react';
import { buildings } from './cityData';
import { matchesFilter } from './FilterPanel';

function useAnimatedNumber(target, duration = 600) {
  const [display, setDisplay] = useState(target);
  const ref = useRef({ start: target, end: target, startTime: 0 });

  useEffect(() => {
    ref.current.start = display;
    ref.current.end = target;
    ref.current.startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - ref.current.startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const val = ref.current.start + (ref.current.end - ref.current.start) * eased;
      setDisplay(Math.round(val));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [target, display, duration]);

  return display;
}

function DonutChart({ data, size = 48 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (total === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const s = size * 2; // retina
    canvas.width = s;
    canvas.height = s;
    ctx.clearRect(0, 0, s, s);

    const cx = s / 2, cy = s / 2, r = s * 0.4, inner = s * 0.25;
    let angle = -Math.PI / 2;

    data.forEach((d) => {
      const sliceAngle = (d.value / total) * Math.PI * 2;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, angle, angle + sliceAngle);
      ctx.arc(cx, cy, inner, angle + sliceAngle, angle, true);
      ctx.closePath();
      ctx.fill();
      angle += sliceAngle;
    });

    // Center text
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${s * 0.18}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy);
  }, [data, total, size]);

  if (total === 0) return null;
  return <canvas ref={canvasRef} style={{ width: size, height: size }} />;
}

export default function StatsBar({ filters, timelineRange }) {
  const visible = buildings.filter((b) => {
    if (!matchesFilter(b, filters)) return false;
    if (timelineRange && b.trial) {
      const start = new Date(b.trial.startDate).getTime();
      const end = new Date(b.trial.completionDate).getTime();
      if (end < timelineRange.start || start > timelineRange.end) return false;
    }
    return true;
  });

  const totalEnrollment = visible.reduce((s, b) => s + (b.trial?.enrollment || 0), 0);
  const animatedEnrollment = useAnimatedNumber(totalEnrollment);

  const recruiting = visible.filter((b) => b.trial?.status === 'RECRUITING').length;
  const completed = visible.filter((b) => b.trial?.status === 'COMPLETED').length;
  const active = visible.filter((b) => b.trial?.status === 'ACTIVE_NOT_RECRUITING').length;

  const countries = new Set(visible.map((b) => b.trial?.country).filter(Boolean)).size;

  // Average duration in months
  const durations = visible
    .map((b) => {
      if (!b.trial?.startDate || !b.trial?.completionDate) return null;
      const s = new Date(b.trial.startDate);
      const e = new Date(b.trial.completionDate);
      return (e - s) / (1000 * 60 * 60 * 24 * 30.44);
    })
    .filter((d) => d !== null && d > 0);
  const avgDuration = durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;

  const donutData = [
    { value: recruiting, color: '#1D9E75', label: 'Recruiting' },
    { value: completed, color: '#378ADD', label: 'Completed' },
    { value: active, color: '#EF9F27', label: 'Active' },
  ].filter((d) => d.value > 0);

  return (
    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-black/50 backdrop-blur-md rounded-xl border border-white/10 px-4 py-2.5">
      {/* Donut */}
      <div className="flex items-center gap-2">
        <DonutChart data={donutData} size={40} />
        <div className="text-[9px] text-white/50 leading-tight">
          {donutData.map((d) => (
            <div key={d.label} className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: d.color }} />
              <span>{d.value} {d.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="w-px h-8 bg-white/10" />

      {/* Enrollment */}
      <div className="text-center">
        <div className="text-white text-lg font-bold leading-none">{animatedEnrollment.toLocaleString()}</div>
        <div className="text-white/40 text-[9px] mt-0.5">Enrolled</div>
      </div>

      <div className="w-px h-8 bg-white/10" />

      {/* Duration */}
      <div className="text-center">
        <div className="text-white text-lg font-bold leading-none">{avgDuration}<span className="text-xs font-normal text-white/50">mo</span></div>
        <div className="text-white/40 text-[9px] mt-0.5">Avg Duration</div>
      </div>

      <div className="w-px h-8 bg-white/10" />

      {/* Countries */}
      <div className="text-center">
        <div className="text-white text-lg font-bold leading-none">{countries}</div>
        <div className="text-white/40 text-[9px] mt-0.5">Countries</div>
      </div>
    </div>
  );
}
