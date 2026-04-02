import { useState } from 'react';

const STATUS_OPTS = [
  { key: 'all',        label: 'All' },
  { key: 'RECRUITING', label: 'Recruiting' },
  { key: 'COMPLETED',  label: 'Completed' },
];

const COUNTRY_OPTS = [
  { key: 'all',            label: 'All' },
  { key: 'Canada',         label: 'Canada' },
  { key: 'United States',  label: 'US' },
  { key: 'europe',         label: 'Europe' },
];

const TYPE_OPTS = [
  { key: 'all',            label: 'All' },
  { key: 'mobile_app',     label: 'Apps' },
  { key: 'telehealth',     label: 'Telehealth' },
  { key: 'digital_cbt',    label: 'Digital CBT' },
  { key: 'online_program', label: 'Online' },
];

const europeanCountries = new Set(['Sweden', 'United Kingdom', 'Germany', 'France', 'Netherlands', 'Norway', 'Denmark', 'Finland']);

export default function FilterPanel({ totalCount, visibleCount, onFilterChange }) {
  const [status, setStatus] = useState('all');
  const [country, setCountry] = useState('all');
  const [type, setType] = useState('all');
  const [collapsed, setCollapsed] = useState(false);

  const update = (newStatus, newCountry, newType) => {
    setStatus(newStatus);
    setCountry(newCountry);
    setType(newType);
    onFilterChange({
      status: newStatus,
      country: newCountry,
      type: newType,
    });
  };

  const Pill = ({ active, onClick, children, color }) => (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-[10px] font-medium transition-all cursor-pointer border ${
        active
          ? 'text-white border-white/30'
          : 'text-white/40 border-white/5 hover:text-white/70 hover:border-white/15'
      }`}
      style={active ? { backgroundColor: color || 'rgba(255,255,255,0.15)' } : {}}
    >
      {children}
    </button>
  );

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="absolute top-4 right-4 z-40 bg-black/50 backdrop-blur-sm text-white/70 text-xs px-3 py-2 rounded-lg border border-white/10 cursor-pointer hover:bg-black/60 transition-all"
      >
        Filters ▼
      </button>
    );
  }

  return (
    <div className="absolute top-4 right-4 z-40 w-56 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 p-3 text-white select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold tracking-wider uppercase text-white/70">Filters</span>
        <button
          onClick={() => setCollapsed(true)}
          className="text-white/40 hover:text-white/70 text-xs cursor-pointer"
        >
          ▲
        </button>
      </div>

      {/* Status */}
      <div className="mb-2.5">
        <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1.5">Status</div>
        <div className="flex flex-wrap gap-1">
          {STATUS_OPTS.map((o) => (
            <Pill
              key={o.key}
              active={status === o.key}
              color={o.key === 'RECRUITING' ? '#1D9E75' : o.key === 'COMPLETED' ? '#378ADD' : undefined}
              onClick={() => update(o.key, country, type)}
            >
              {o.label}
            </Pill>
          ))}
        </div>
      </div>

      {/* Country */}
      <div className="mb-2.5">
        <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1.5">Region</div>
        <div className="flex flex-wrap gap-1">
          {COUNTRY_OPTS.map((o) => (
            <Pill
              key={o.key}
              active={country === o.key}
              onClick={() => update(status, o.key, type)}
            >
              {o.label}
            </Pill>
          ))}
        </div>
      </div>

      {/* Intervention type */}
      <div className="mb-3">
        <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1.5">Intervention</div>
        <div className="flex flex-wrap gap-1">
          {TYPE_OPTS.map((o) => (
            <Pill
              key={o.key}
              active={type === o.key}
              onClick={() => update(status, country, o.key)}
            >
              {o.label}
            </Pill>
          ))}
        </div>
      </div>

      {/* Counter */}
      <div className="text-[10px] text-white/50 text-center border-t border-white/10 pt-2">
        Showing <span className="text-white font-medium">{visibleCount}</span> of{' '}
        <span className="text-white font-medium">{totalCount}</span> trials
      </div>

      {/* Legend */}
      <div className="mt-2.5 border-t border-white/10 pt-2.5">
        <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1.5">Legend</div>
        <div className="space-y-1 text-[10px] text-white/60">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#5DCAA5' }} />
            <span>Recruiting</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#85B7EB' }} />
            <span>Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#FAC775' }} />
            <span>Active, Not Recruiting</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-white/40">Height</span>
            <span className="text-white/30">=</span>
            <span>enrollment size (log)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-white/40">Roof</span>
            <span className="text-white/30">=</span>
            <span>🎓 univ · 🏥 hosp · 🏛️ gov</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper: check if a building matches current filters
// eslint-disable-next-line react-refresh/only-export-components
export function matchesFilter(building, filters) {
  if (!building.trial) return true;
  const t = building.trial;

  if (filters.status !== 'all' && t.status !== filters.status) return false;

  if (filters.country !== 'all') {
    if (filters.country === 'europe') {
      if (!europeanCountries.has(t.country)) return false;
    } else {
      if (t.country !== filters.country) return false;
    }
  }

  if (filters.type !== 'all' && t.interventionType !== filters.type) return false;

  return true;
}
