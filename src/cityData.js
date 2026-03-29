// City Data — auto-generated from clinical trial data
// Buildings are positioned by CONDITION TYPE within each country district.
// Trials targeting similar conditions cluster together as neighbors.

import trials from './trialData';

export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;
export const GRID_SIZE = 32;

// ── Condition groups ────────────────────────────────────────────────
// Each trial is assigned a primary condition group based on its conditions.
// Trials in the same group cluster together within their district.
// The Y-offset controls which "row lane" the group occupies.

const CONDITION_GROUPS = [
  { id: 'anxiety_depression', label: 'Anxiety & Depression',  keywords: ['anxiety', 'depression', 'emotion regulation', 'stress', 'mood'], color: '#7E57C2' },
  { id: 'suicide_selfharm',   label: 'Suicide & Self-Harm',   keywords: ['suicid', 'self-harm', 'self harm'],                                color: '#EF5350' },
  { id: 'trauma_ptsd',        label: 'Trauma & PTSD',         keywords: ['ptsd', 'trauma', 'peri-operative'],                                color: '#FF7043' },
  { id: 'ocd_specific',       label: 'OCD & Specific',        keywords: ['ocd', 'obsessive', 'panic', 'social anxiety'],                     color: '#26A69A' },
  { id: 'child_dev',          label: 'Child Development',     keywords: ['parenting', 'child development', 'behavioral', 'adhd'],            color: '#66BB6A' },
  { id: 'substance',          label: 'Substance Use',         keywords: ['substance'],                                                       color: '#FFA726' },
  { id: 'general',            label: 'General Mental Health', keywords: ['mental health'],                                                   color: '#42A5F5' },
];

function getConditionGroup(trial) {
  const condLower = trial.conditions.map((c) => c.toLowerCase()).join(' ');
  for (const group of CONDITION_GROUPS) {
    if (group.keywords.some((kw) => condLower.includes(kw))) return group;
  }
  return CONDITION_GROUPS[CONDITION_GROUPS.length - 1]; // general
}

// ── District definitions ────────────────────────────────────────────

const DISTRICTS = {
  Canada:          { name: 'Maple District',  subtitle: '🇨🇦 Canada',        startX: 1,  startY: 1,  zoneW: 8,  zoneH: 14, label: '🍁', color: '#E57373' },
  'United States': { name: 'Liberty Quarter', subtitle: '🇺🇸 United States', startX: 11, startY: 1,  zoneW: 8,  zoneH: 14, label: '🗽', color: '#64B5F6' },
  Sweden:          { name: 'Nordic Bloc',      subtitle: '🇸🇪 Sweden',        startX: 21, startY: 1,  zoneW: 9,  zoneH: 7,  label: '❄️', color: '#81D4FA' },
  _other:          { name: 'Global Quarter',   subtitle: '🌍 UK, Pakistan +', startX: 21, startY: 17, zoneW: 9,  zoneH: 10, label: '🌍', color: '#A5D6A7' },
};

// ── Trial → building visual mapping ─────────────────────────────────

function enrollmentToHeight(n) {
  if (n >= 5000) return 140;
  if (n >= 1000) return 100;
  if (n >= 200)  return 70;
  if (n >= 50)   return 50;
  return 30;
}

function enrollmentToSize(n) {
  if (n >= 5000) return { width: 4, depth: 3 };
  if (n >= 1000) return { width: 3, depth: 3 };
  if (n >= 200)  return { width: 3, depth: 2 };
  if (n >= 50)   return { width: 2, depth: 2 };
  return { width: 2, depth: 2 };
}

const STATUS_COLORS = {
  RECRUITING:             { top: '#4ECDC4', left: '#26A69A', right: '#00897B' },
  COMPLETED:              { top: '#64B5F6', left: '#2196F3', right: '#1565C0' },
  ACTIVE_NOT_RECRUITING:  { top: '#FFB74D', left: '#FF9800', right: '#E65100' },
};

export const STATUS_LABELS = {
  RECRUITING:             { text: 'Recruiting',           bg: '#1D9E75', fg: '#E0FFF3' },
  COMPLETED:              { text: 'Completed',            bg: '#378ADD', fg: '#E0EFFF' },
  ACTIVE_NOT_RECRUITING:  { text: 'Active, Not Recruiting', bg: '#EF9F27', fg: '#FFF5E0' },
};

export const INTERVENTION_LABELS = {
  mobile_app:      'Mobile App',
  telehealth:      'Telehealth',
  digital_cbt:     'Digital CBT',
  online_program:  'Online Program',
  vr:              'VR Therapy',
};

// ── Condition-based layout ──────────────────────────────────────────
// Within each district, trials are grouped by condition.
// Each condition group gets a horizontal "lane" (row band).
// Buildings are packed left-to-right within their lane.

function layoutBuildings(trialList) {
  // Group trials by district, then by condition group within district
  const districtGroups = {};
  Object.keys(DISTRICTS).forEach((k) => { districtGroups[k] = {}; });

  trialList.forEach((trial) => {
    const dk = DISTRICTS[trial.country] ? trial.country : '_other';
    const cg = getConditionGroup(trial);
    if (!districtGroups[dk][cg.id]) districtGroups[dk][cg.id] = { group: cg, trials: [] };
    districtGroups[dk][cg.id].trials.push(trial);
  });

  const placed = [];
  const conditionZoneLabels = [];
  const conditionZones = [];

  Object.entries(districtGroups).forEach(([districtKey, condGroups]) => {
    const district = DISTRICTS[districtKey];

    // 2D occupancy grid
    const occ = Array.from({ length: district.zoneH }, () => Array(district.zoneW).fill(false));

    const fits = (col, row, w, d) => {
      if (col + w > district.zoneW || row + d > district.zoneH) return false;
      for (let r = row; r < row + d; r++)
        for (let c = col; c < col + w; c++)
          if (occ[r][c]) return false;
      return true;
    };

    const occupy = (col, row, w, d) => {
      const gw = Math.min(w + 1, district.zoneW - col);
      const gd = Math.min(d + 1, district.zoneH - row);
      for (let r = row; r < Math.min(row + gd, district.zoneH); r++)
        for (let c = col; c < Math.min(col + gw, district.zoneW); c++)
          occ[r][c] = true;
    };

    // Sort condition groups by number of trials (largest clusters first)
    const sortedGroups = Object.values(condGroups)
      .sort((a, b) => b.trials.length - a.trials.length);

    let cursorY = 0;

    sortedGroups.forEach(({ group, trials: groupTrials }) => {
      const sorted = [...groupTrials].sort((a, b) => b.enrollment - a.enrollment);

      let bandStartY = cursorY;
      let bandMaxDepth = 0;
      let bandMaxCol = 0;

      sorted.forEach((trial) => {
        const { width, depth } = enrollmentToSize(trial.enrollment);
        const height = enrollmentToHeight(trial.enrollment);
        const color = STATUS_COLORS[trial.status] || STATUS_COLORS.RECRUITING;

        let didPlace = false;
        for (let row = bandStartY; row < district.zoneH && !didPlace; row++) {
          for (let col = 0; col < district.zoneW && !didPlace; col++) {
            if (fits(col, row, width, depth)) {
              occupy(col, row, width, depth);
              placed.push({
                id: trial.nct_id,
                name: trial.shortName,
                type: trial.interventionType,
                sponsorType: trial.sponsorType,
                gridX: district.startX + col,
                gridY: district.startY + row,
                width, depth, height, color,
                trial,
                district: district.name,
                conditionGroup: group.id,
              });
              bandMaxDepth = Math.max(bandMaxDepth, row - bandStartY + depth);
              bandMaxCol = Math.max(bandMaxCol, col + width);
              didPlace = true;
            }
          }
        }

        if (!didPlace) {
          placed.push({
            id: trial.nct_id,
            name: trial.shortName,
            type: trial.interventionType,
            sponsorType: trial.sponsorType,
            gridX: district.startX,
            gridY: district.startY + district.zoneH,
            width, depth, height, color,
            trial,
            district: district.name,
            conditionGroup: group.id,
          });
        }
      });

      if (sorted.length > 0 && bandMaxDepth > 0) {
        // Bounding rect for this condition zone (in absolute grid coords)
        const zoneStartX = district.startX;
        const zoneStartY = district.startY + bandStartY;
        const zoneEndX = district.startX + Math.max(bandMaxCol, district.zoneW);
        const zoneEndY = district.startY + bandStartY + bandMaxDepth;

        // Condition zone for ground tinting
        conditionZones.push({
          groupId: group.id,
          color: group.color,
          startX: zoneStartX,
          startY: zoneStartY,
          endX: zoneEndX,
          endY: zoneEndY,
        });

        // Label positioned at top-center of the zone band
        conditionZoneLabels.push({
          gridX: district.startX + Math.floor(bandMaxCol / 2),
          gridY: zoneStartY,
          text: group.label,
          count: sorted.length,
          color: group.color,
          groupId: group.id,
        });
      }

      cursorY = bandStartY + Math.max(bandMaxDepth, 1);
    });
  });

  return { buildings: placed, conditionZoneLabels, conditionZones };
}

const layoutResult = layoutBuildings(trials);
export const buildings = layoutResult.buildings;
export const conditionZones = layoutResult.conditionZones;
export const conditionZoneLabels = layoutResult.conditionZoneLabels;
export const maxEnrollment = Math.max(...trials.map((t) => t.enrollment));

// ── Tile map generation ─────────────────────────────────────────────

export const tileMap = (() => {
  const map = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));

  [9, 10, 16, 17].forEach((row) => {
    for (let x = 0; x < GRID_SIZE; x++) map[row][x] = 1;
  });
  [9, 10, 20, 21].forEach((col) => {
    for (let y = 0; y < GRID_SIZE; y++) map[y][col] = 1;
  });

  // Central plaza
  for (let y = 11; y <= 15; y++)
    for (let x = 11; x <= 15; x++)
      map[y][x] = 0;

  // Fountain
  map[12][13] = 3; map[13][12] = 3; map[13][13] = 3; map[13][14] = 3; map[14][13] = 3;

  // Plaza paths
  for (let x = 11; x <= 15; x++) { map[11][x] = 2; map[15][x] = 2; }
  for (let y = 11; y <= 15; y++) { map[y][11] = 2; map[y][15] = 2; }

  return map;
})();

// ── Street signs ────────────────────────────────────────────────────

export const streetSigns = [
  { gridX: 9,  gridY: 9,  text: 'Anxiety Ave' },
  { gridX: 20, gridY: 9,  text: 'Resilience Rd' },
  { gridX: 9,  gridY: 16, text: 'Digital Dr' },
  { gridX: 20, gridY: 16, text: 'Wellbeing Way' },
  { gridX: 15, gridY: 10, text: 'PlaySpace Commons' },
];

// ── District labels ─────────────────────────────────────────────────

export const districtLabels = Object.entries(DISTRICTS)
  .filter(([k]) => k !== '_other' || buildings.some((b) => b.district === DISTRICTS._other.name))
  .map(([, d]) => ({
    gridX: d.startX + Math.floor(d.zoneW / 2),
    gridY: d.startY - 1,
    text: `${d.label} ${d.name}`,
    subtitle: d.subtitle,
    color: d.color,
  }));

// ── Trees ───────────────────────────────────────────────────────────

export const trees = [
  [11, 11, 30, '#27AE60'], [15, 11, 28, '#2ECC71'],
  [11, 15, 32, '#229954'], [15, 15, 26, '#27AE60'],
  [12, 12, 22, '#2ECC71'], [14, 14, 20, '#229954'],
  [0, 9, 28, '#2ECC71'], [0, 16, 26, '#27AE60'],
  [31, 9, 24, '#2ECC71'], [31, 16, 26, '#27AE60'],
  [9, 0, 28, '#27AE60'], [20, 0, 26, '#2ECC71'],
  [9, 31, 30, '#229954'], [20, 31, 24, '#27AE60'],
  [5, 8, 22, '#2ECC71'], [16, 8, 24, '#27AE60'],
  [26, 8, 20, '#2ECC71'], [5, 17, 26, '#229954'],
  [16, 17, 22, '#27AE60'], [26, 22, 24, '#2ECC71'],
  [0, 0, 30, '#27AE60'], [31, 0, 28, '#2ECC71'],
  [0, 31, 26, '#229954'], [31, 31, 32, '#27AE60'],
];

// ── Decorations ─────────────────────────────────────────────────────

export const decorations = [
  { type: 'bench', gridX: 12, gridY: 11 }, { type: 'bench', gridX: 14, gridY: 15 },
  { type: 'bench', gridX: 11, gridY: 13 }, { type: 'bench', gridX: 15, gridY: 13 },
  ...[2, 5, 13, 18, 24, 28].flatMap((v) => [
    { type: 'lamp', gridX: 9, gridY: v },
    { type: 'lamp', gridX: 20, gridY: v },
  ]),
  ...[2, 5, 13, 18, 24, 28].flatMap((v) => [
    { type: 'lamp', gridX: v, gridY: 9 },
    { type: 'lamp', gridX: v, gridY: 16 },
  ]),
];

// ── Color palette for ground tiles ──────────────────────────────────

export const tileColors = {
  grass:  { top: '#7CB342', left: '#689F38', right: '#558B2F' },
  street: { top: '#9E9E9E', left: '#757575', right: '#616161' },
  path:   { top: '#D7CCC8', left: '#BCAAA4', right: '#A1887F' },
  water:  { top: '#4FC3F7', left: '#29B6F6', right: '#03A9F4' },
};
