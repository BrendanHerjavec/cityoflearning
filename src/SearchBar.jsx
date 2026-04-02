import { useState, useRef, useEffect } from 'react';
import { buildings } from './cityData';

export default function SearchBar({ onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(-1);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const results = query.length > 0
    ? buildings.filter((b) => {
        const q = query.toLowerCase();
        const t = b.trial;
        return (
          b.name.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.nct_id.toLowerCase().includes(q) ||
          t.sponsor.toLowerCase().includes(q) ||
          t.conditions.some((c) => c.toLowerCase().includes(q))
        );
      })
    : [];

  useEffect(() => { setFocusIdx(-1); }, [query]); // eslint-disable-line react-hooks/set-state-in-effect

  const handleKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && focusIdx >= 0 && results[focusIdx]) {
      e.preventDefault();
      pick(results[focusIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    }
  };

  const pick = (building) => {
    onSelect(building);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  // Scroll focused item into view
  useEffect(() => {
    if (focusIdx >= 0 && listRef.current) {
      const el = listRef.current.children[focusIdx];
      if (el) el.scrollIntoView({ block: 'nearest' });
    }
  }, [focusIdx]);

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-80">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          onKeyDown={handleKey}
          placeholder="Search trials..."
          className="w-full bg-black/50 backdrop-blur-md text-white text-sm pl-9 pr-4 py-2 rounded-xl border border-white/10 focus:border-white/30 focus:outline-none placeholder:text-white/30 transition-all"
        />
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {open && results.length > 0 && (
        <div
          ref={listRef}
          className="mt-1 bg-gray-900/95 backdrop-blur-md rounded-xl border border-white/10 overflow-y-auto max-h-64 shadow-2xl"
        >
          {results.map((b, i) => {
            const t = b.trial;
            const isFocused = i === focusIdx;
            return (
              <button
                key={b.id}
                onMouseDown={(e) => { e.preventDefault(); pick(b); }}
                className={`w-full text-left px-3 py-2 transition-colors cursor-pointer border-b border-white/5 last:border-0 ${
                  isFocused ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: b.color.top }}
                  />
                  <span className="text-white text-sm font-medium truncate">{b.name}</span>
                  <span className="text-white/30 text-[10px] ml-auto flex-shrink-0">{t.country}</span>
                </div>
                <p className="text-white/40 text-[10px] truncate mt-0.5 pl-4">{t.title}</p>
              </button>
            );
          })}
        </div>
      )}

      {open && query.length > 0 && results.length === 0 && (
        <div className="mt-1 bg-gray-900/95 backdrop-blur-md rounded-xl border border-white/10 px-4 py-3 text-white/40 text-xs text-center">
          No trials found
        </div>
      )}
    </div>
  );
}
