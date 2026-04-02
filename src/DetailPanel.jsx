import { useEffect, useState } from 'react';
import { STATUS_LABELS, INTERVENTION_LABELS, maxEnrollment } from './cityData';

export default function DetailPanel({ building, show, onClose }) {
  const [visible, setVisible] = useState(false);
  const [animIn, setAnimIn] = useState(false);

  useEffect(() => {
    if (show && building) {
      setVisible(true); // eslint-disable-line react-hooks/set-state-in-effect
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimIn(true));
      });
    } else {
      setAnimIn(false);
      const timer = setTimeout(() => setVisible(false), 400);
      return () => clearTimeout(timer);
    }
  }, [show, building]);

  if (!visible || !building) return null;

  const trial = building.trial;
  if (!trial) return null;

  const status = STATUS_LABELS[trial.status] || STATUS_LABELS.RECRUITING;
  const interventionLabel = INTERVENTION_LABELS[trial.interventionType] || trial.interventionType;
  const enrollPct = Math.min(100, (trial.enrollment / maxEnrollment) * 100);

  const sponsorIcons = {
    university: '🎓',
    hospital: '🏥',
    company: '🏢',
    government: '🏛️',
  };

  const interventionIcons = {
    mobile_app: '📱',
    telehealth: '💻',
    digital_cbt: '🧠',
    online_program: '🌐',
    vr: '🥽',
  };

  const formatDate = (d) => {
    if (!d) return '—';
    const parts = d.split('-');
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    if (parts.length >= 2) {
      return `${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
    }
    return d;
  };

  // Condition tag colors (deterministic per tag)
  const tagColor = (tag) => {
    const colors = ['#EF5350','#AB47BC','#5C6BC0','#29B6F6','#26A69A','#66BB6A','#FFA726','#8D6E63','#EC407A','#7E57C2'];
    let hash = 0;
    for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center transition-all duration-500 ${
        animIn ? 'bg-black/60 backdrop-blur-sm' : 'bg-black/0'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto bg-gradient-to-b from-gray-900 to-gray-950 rounded-2xl shadow-2xl border border-white/10 transition-all duration-500 ${
          animIn
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-8'
        }`}
      >
        {/* Header */}
        <div
          className="h-28 flex items-center justify-center relative"
          style={{
            background: `linear-gradient(135deg, ${building.color.left}60, ${building.color.top}80, ${building.color.right}60)`,
          }}
        >
          <div className="text-5xl">{interventionIcons[trial.interventionType] || '🏥'}</div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-gray-900/80" />
        </div>

        {/* Content */}
        <div className="p-5 -mt-6 relative">
          {/* Status + Type badges */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase"
              style={{ backgroundColor: status.bg, color: status.fg }}
            >
              {status.text}
            </span>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium tracking-wider uppercase bg-white/10 text-white/70">
              {interventionLabel}
            </span>
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-white mb-1">
            {trial.shortName}
          </h2>
          <p className="text-gray-400 text-xs mb-3 leading-relaxed">
            {trial.title}
          </p>

          {/* Sponsor */}
          <div className="flex items-center gap-2 mb-3 text-sm text-gray-300">
            <span>{sponsorIcons[trial.sponsorType] || '🏢'}</span>
            <span>{trial.sponsor}</span>
            <span className="text-gray-500 text-xs">• {trial.country}</span>
          </div>

          {/* Enrollment bar */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span>Enrollment</span>
              <span className="text-white font-medium">{trial.enrollment.toLocaleString()}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(4, enrollPct)}%`,
                  backgroundColor: status.bg,
                }}
              />
            </div>
          </div>

          {/* Conditions tags */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {trial.conditions.map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{
                  backgroundColor: tagColor(c) + '25',
                  color: tagColor(c),
                }}
              >
                {c}
              </span>
            ))}
          </div>

          {/* Timeline */}
          <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
            <span>📅</span>
            <span>Started {formatDate(trial.startDate)}</span>
            <span className="text-gray-600">→</span>
            <span>Expected {formatDate(trial.completionDate)}</span>
          </div>

          {/* Description */}
          <div className="bg-white/5 rounded-xl p-3 mb-4">
            <p className="text-gray-300 text-sm leading-relaxed">
              {trial.description}
            </p>
          </div>

          {/* NCT ID */}
          <p className="text-gray-500 text-[10px] font-mono mb-4">{trial.nct_id}</p>

          {/* Buttons */}
          <div className="flex gap-2">
            <a
              href={trial.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-center transition-all
                bg-white/15 hover:bg-white/25 text-white/90 hover:text-white
                border border-white/10 hover:border-white/25 cursor-pointer no-underline"
            >
              View on ClinicalTrials.gov
            </a>
            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all
                bg-white/5 hover:bg-white/15 text-white/60 hover:text-white
                border border-white/5 hover:border-white/15 cursor-pointer"
            >
              Back to City
            </button>
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white/60 hover:text-white flex items-center justify-center transition-all text-lg cursor-pointer"
        >
          ×
        </button>
      </div>
    </div>
  );
}
