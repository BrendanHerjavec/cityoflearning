import { useState, useRef, useCallback, useEffect } from 'react';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function toMonthStr(ts) {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// Full range: Jan 2019 → Dec 2028
const RANGE_START = new Date('2019-01-01').getTime();
const RANGE_END = new Date('2028-12-31').getTime();
const RANGE_SPAN = RANGE_END - RANGE_START;
const MONTH_MS = 30.44 * 24 * 60 * 60 * 1000;

export default function TimelineSlider({ onRangeChange }) {
  const [startPct, setStartPct] = useState(0);
  const [endPct, setEndPct] = useState(100);
  const [playing, setPlaying] = useState(false);
  const trackRef = useRef(null);
  const playRef = useRef(null);
  const dragRef = useRef(null); // { handle: 'start'|'end'|'range', startX, origStartPct, origEndPct }

  const pctToTs = (pct) => RANGE_START + (pct / 100) * RANGE_SPAN;
  const tsToPct = (ts) => ((ts - RANGE_START) / RANGE_SPAN) * 100;

  // Emit changes
  useEffect(() => {
    onRangeChange({ start: pctToTs(startPct), end: pctToTs(endPct) });
  }, [startPct, endPct, onRangeChange]);

  // Play animation
  useEffect(() => {
    if (!playing) { clearInterval(playRef.current); return; }
    // Start from beginning with a 2-year window advancing 1 month per tick
    let cur = 0;
    const windowSize = tsToPct(RANGE_START + 24 * MONTH_MS); // ~2yr window in pct
    setStartPct(0); // eslint-disable-line react-hooks/set-state-in-effect
    setEndPct(Math.min(windowSize, 100));

    playRef.current = setInterval(() => {
      cur += tsToPct(RANGE_START + MONTH_MS) - tsToPct(RANGE_START); // 1 month in pct
      const newEnd = Math.min(cur + windowSize, 100);
      setStartPct(Math.min(cur, 100 - windowSize));
      setEndPct(newEnd);
      if (newEnd >= 100) { setPlaying(false); setStartPct(0); setEndPct(100); }
    }, 400);

    return () => clearInterval(playRef.current);
  }, [playing]);

  const handleMouseDown = useCallback((e, handle) => {
    e.preventDefault();
    dragRef.current = { handle, startX: e.clientX, origStartPct: startPct, origEndPct: endPct };

    const onMove = (ev) => {
      const d = dragRef.current;
      if (!d || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const deltaPct = ((ev.clientX - d.startX) / rect.width) * 100;

      if (d.handle === 'start') {
        setStartPct(Math.max(0, Math.min(endPct - 5, d.origStartPct + deltaPct)));
      } else if (d.handle === 'end') {
        setEndPct(Math.min(100, Math.max(startPct + 5, d.origEndPct + deltaPct)));
      } else {
        // drag entire range
        const span = d.origEndPct - d.origStartPct;
        let ns = d.origStartPct + deltaPct;
        ns = Math.max(0, Math.min(100 - span, ns));
        setStartPct(ns);
        setEndPct(ns + span);
      }
    };

    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [startPct, endPct]);

  // Year tick marks
  const yearTicks = [];
  for (let y = 2019; y <= 2028; y++) {
    yearTicks.push({ pct: tsToPct(new Date(`${y}-01-01`).getTime()), label: y.toString() });
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 bg-black/50 backdrop-blur-sm border-t border-white/10 px-4 py-2 select-none">
      <div className="flex items-center gap-3 max-w-4xl mx-auto">
        {/* Play button */}
        <button
          onClick={() => setPlaying(!playing)}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs cursor-pointer border border-white/10 flex-shrink-0 transition-all"
        >
          {playing ? '⏸' : '▶'}
        </button>

        {/* Date range display */}
        <div className="text-[10px] text-white/60 w-28 flex-shrink-0 text-center">
          {toMonthStr(pctToTs(startPct))} — {toMonthStr(pctToTs(endPct))}
        </div>

        {/* Track */}
        <div
          ref={trackRef}
          className="flex-1 relative h-6 cursor-pointer"
        >
          {/* Background track */}
          <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1.5 rounded-full bg-white/10" />

          {/* Year ticks */}
          {yearTicks.map((t) => (
            <div key={t.label} className="absolute top-0 h-full flex flex-col items-center" style={{ left: `${t.pct}%` }}>
              <div className="w-px h-2 bg-white/20 mt-auto" />
              <span className="text-[8px] text-white/30 mt-0.5">{t.label}</span>
            </div>
          ))}

          {/* Selected range fill */}
          <div
            className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-white/30 cursor-grab active:cursor-grabbing"
            style={{ left: `${startPct}%`, width: `${endPct - startPct}%` }}
            onMouseDown={(e) => handleMouseDown(e, 'range')}
          />

          {/* Start handle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-white/50 cursor-ew-resize hover:scale-125 transition-transform"
            style={{ left: `${startPct}%`, transform: 'translate(-50%, -50%)' }}
            onMouseDown={(e) => handleMouseDown(e, 'start')}
          />

          {/* End handle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-white/50 cursor-ew-resize hover:scale-125 transition-transform"
            style={{ left: `${endPct}%`, transform: 'translate(-50%, -50%)' }}
            onMouseDown={(e) => handleMouseDown(e, 'end')}
          />
        </div>

        {/* Reset button */}
        <button
          onClick={() => { setStartPct(0); setEndPct(100); setPlaying(false); }}
          className="text-[10px] text-white/40 hover:text-white/70 cursor-pointer flex-shrink-0 transition-all"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
