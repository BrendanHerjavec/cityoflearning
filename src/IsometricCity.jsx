import { useRef, useEffect, useState, useCallback } from 'react';
import {
  TILE_WIDTH, TILE_HEIGHT, GRID_SIZE,
  tileMap, buildings, trees, decorations, tileColors,
  streetSigns, districtLabels, conditionZoneLabels, conditionZones,
} from './cityData';
import {
  gridToScreen, screenToGrid,
  drawTile, drawMultiTileBlock, drawBuildingShadow,
  drawTree, drawLamp, drawBench, drawBuildingDetails,
  drawStreetSign, drawDistrictLabel, drawConditionLabel, drawConditionZoneTint,
  drawBuildingEdges, findPath,
} from './isometric';
import DetailPanel from './DetailPanel';
import FilterPanel, { matchesFilter } from './FilterPanel';
import SearchBar from './SearchBar';
import StatsBar from './StatsBar';
import MiniMap from './MiniMap';
import TimelineSlider from './TimelineSlider';
import { ParticleSystem, spawnZoneParticles, spawnFootstepDust, spawnRecruitingGlow } from './particles';

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 2.0;
const CAMERA_SPEED = 8;
const LERP_FACTOR = 0.1;

export default function IsometricCity() {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    camera: { x: 0, y: 0 },
    targetCamera: { x: 0, y: 0 },
    zoom: 0.7,
    targetZoom: 0.7,
    keys: {},
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    cameraStart: { x: 0, y: 0 },
    hoveredBuilding: null,
    mouseScreen: { x: 0, y: 0 },
    time: 0,
    // Character
    character: { gridX: 10, gridY: 10 },
    characterScreen: null,
    characterPath: [],
    characterPathIndex: 0,
    characterMoveProgress: 0,
    // Walk-to-enter: building the character is walking toward
    pendingBuilding: null,
    // Clouds
    clouds: [
      { x: -200, y: 50, speed: 0.3, size: 80 },
      { x: 100, y: -30, speed: 0.2, size: 60 },
      { x: 400, y: 80, speed: 0.35, size: 90 },
      { x: -50, y: 150, speed: 0.25, size: 70 },
    ],
    // Enter animation
    enteringBuilding: null,
    canvasFade: 1,
    preEnterZoom: 0.7,
    preEnterCamera: { x: 0, y: 0 },
    // Search highlight
    highlightedBuilding: null,
    highlightPulse: 0,
    // Easter egg: soccer (far bottom-left empty quadrant)
    soccer: {
      ballGridX: 2, ballGridY: 24,
      goalGridX: 5, goalGridY: 26,
      ballScreenX: 0, ballScreenY: 0,
      ballVX: 0, ballVY: 0,
      kicking: false,
      scored: false,
      scoreTime: 0,
      fireworks: false,
      screenShake: 0,
      // Solitaire cascade: array of bouncing card-like building copies
      solitaireCards: [],
    },
  });

  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [filters, setFilters] = useState({ status: 'all', country: 'all', type: 'all' });
  const [timelineRange, setTimelineRange] = useState(null);
  const filtersRef = useRef(filters);
  const timelineRef = useRef(timelineRange);
  const enterTimerRef = useRef(null);
  const particlesRef = useRef(new ParticleSystem());
  const frameCountRef = useRef(0);
  const enterBuildingRef = useRef(null);

  useEffect(() => { filtersRef.current = filters; }, [filters]);
  useEffect(() => { timelineRef.current = timelineRange; }, [timelineRange]);

  const visibleCount = buildings.filter((b) => matchesFilter(b, filters)).length;

  // Initialize camera
  useEffect(() => {
    const center = gridToScreen(GRID_SIZE / 2, GRID_SIZE / 2);
    const s = stateRef.current;
    s.camera.x = center.x;
    s.camera.y = center.y;
    s.targetCamera.x = center.x;
    s.targetCamera.y = center.y;
    const charPos = gridToScreen(s.character.gridX + 0.5, s.character.gridY + 0.5);
    s.characterScreen = { x: charPos.x, y: charPos.y };
  }, []);

  const getBuildingAt = useCallback((gridX, gridY) => {
    return buildings.find(
      (b) => gridX >= b.gridX && gridX < b.gridX + b.width
          && gridY >= b.gridY && gridY < b.gridY + b.depth
    );
  }, []);

  // Enter a building (zoom + show panel)
  const enterBuilding = useCallback((building) => {
    const s = stateRef.current;
    s.enteringBuilding = building;
    s.pendingBuilding = null;
    s.preEnterZoom = s.targetZoom;
    s.preEnterCamera = { ...s.targetCamera };
    const bCenter = gridToScreen(building.gridX + building.width / 2, building.gridY + building.depth / 2);
    s.targetCamera.x = bCenter.x;
    s.targetCamera.y = bCenter.y;
    s.targetZoom = 2.2;

    // Confetti burst!
    const ps = particlesRef.current;
    const confettiColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A8E6CF', '#FF8B94', '#DDA0DD', '#98D8C8', '#F7DC6F'];
    for (let i = 0; i < 30; i++) {
      ps.spawn({
        x: bCenter.x + (Math.random() - 0.5) * 40,
        y: bCenter.y - building.height / 2,
        vx: (Math.random() - 0.5) * 3,
        vy: -Math.random() * 3 - 1,
        maxLife: 50 + Math.random() * 30,
        size: 2 + Math.random() * 2,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        alpha: 0.8,
        type: Math.random() > 0.5 ? 'star' : 'dot',
      });
    }

    if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
    enterTimerRef.current = setTimeout(() => {
      setSelectedBuilding(building);
      setShowDetail(true);
    }, 500);
  }, []);

  // Store stable ref for use in render loop
  useEffect(() => { enterBuildingRef.current = enterBuilding; }, [enterBuilding]);

  const exitBuilding = useCallback(() => {
    const s = stateRef.current;
    if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
    setShowDetail(false);
    s.targetZoom = s.preEnterZoom;
    s.targetCamera.x = s.preEnterCamera.x;
    s.targetCamera.y = s.preEnterCamera.y;
    s.enteringBuilding = null;
    s.highlightedBuilding = null;
    setTimeout(() => setSelectedBuilding(null), 400);
  }, []);

  // Walk character to building entrance, then enter
  const walkToBuilding = useCallback((building) => {
    const s = stateRef.current;
    // Entrance = center-bottom of building (one tile below)
    const entranceX = building.gridX + Math.floor(building.width / 2);
    const entranceY = building.gridY + building.depth; // tile just below building
    const path = findPath(
      { x: s.character.gridX, y: s.character.gridY },
      { x: entranceX, y: entranceY },
      tileMap, buildings, GRID_SIZE
    );
    if (path.length > 1) {
      s.characterPath = path;
      s.characterPathIndex = 0;
      s.characterMoveProgress = 0;
      s.pendingBuilding = building;
    } else {
      // Character is already adjacent or can't path — enter directly
      enterBuilding(building);
    }
  }, [enterBuilding]);

  // Search: highlight + pan to a building
  const handleSearchSelect = useCallback((building) => {
    const s = stateRef.current;
    // Pan camera to building
    const bCenter = gridToScreen(building.gridX + building.width / 2, building.gridY + building.depth / 2);
    s.targetCamera.x = bCenter.x;
    s.targetCamera.y = bCenter.y;
    s.targetZoom = Math.max(s.targetZoom, 1.0); // zoom in at least 1x
    // Set highlight
    s.highlightedBuilding = building;
    s.highlightPulse = 0;
    // Clear highlight after 4 seconds
    setTimeout(() => {
      if (s.highlightedBuilding === building) s.highlightedBuilding = null;
    }, 4000);
  }, []);

  // MiniMap: pan camera to grid position
  const handleMiniMapPan = useCallback((gridX, gridY) => {
    const s = stateRef.current;
    const pos = gridToScreen(gridX, gridY);
    s.targetCamera.x = pos.x;
    s.targetCamera.y = pos.y;
  }, []);

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't capture keys when typing in search
      if (e.target.tagName === 'INPUT') return;
      stateRef.current.keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape' && showDetail) exitBuilding();
    };
    const handleKeyUp = (e) => {
      if (e.target.tagName === 'INPUT') return;
      stateRef.current.keys[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [showDetail, exitBuilding]);

  // Mouse
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const s = stateRef.current;
      if (s.enteringBuilding) return;
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      s.targetZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, s.targetZoom + delta));
    };

    const handleMouseDown = (e) => {
      const s = stateRef.current;
      if (e.button === 0) {
        s.isDragging = true;
        s.dragStart = { x: e.clientX, y: e.clientY };
        s.cameraStart = { ...s.targetCamera };
      }
    };

    const handleMouseMove = (e) => {
      const s = stateRef.current;
      s.mouseScreen = { x: e.clientX, y: e.clientY };
      if (s.isDragging) {
        const dx = e.clientX - s.dragStart.x;
        const dy = e.clientY - s.dragStart.y;
        s.targetCamera.x = s.cameraStart.x - dx / s.zoom;
        s.targetCamera.y = s.cameraStart.y - dy / s.zoom;
      } else if (!s.enteringBuilding) {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.width / 2) / s.zoom + s.camera.x;
        const my = (e.clientY - rect.height / 2) / s.zoom + s.camera.y;
        const grid = screenToGrid(mx, my);
        s.hoveredBuilding = getBuildingAt(grid.gridX, grid.gridY);
        canvas.style.cursor = s.hoveredBuilding ? 'pointer' : 'default';
      }
    };

    const handleMouseUp = (e) => {
      const s = stateRef.current;
      const wasDragging = s.isDragging;
      const dragDist = Math.hypot(e.clientX - s.dragStart.x, e.clientY - s.dragStart.y);
      s.isDragging = false;
      if (wasDragging && dragDist > 5) return;
      if (showDetail || s.enteringBuilding) return;

      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.width / 2) / s.zoom + s.camera.x;
      const my = (e.clientY - rect.height / 2) / s.zoom + s.camera.y;
      const grid = screenToGrid(mx, my);
      const clickedBuilding = getBuildingAt(grid.gridX, grid.gridY);

      // Easter egg: check if clicked on the soccer ball
      const sc = s.soccer;
      const nearBall = Math.abs(grid.gridX - sc.ballGridX) <= 1 && Math.abs(grid.gridY - sc.ballGridY) <= 1;
      const charNearBall = Math.abs(s.character.gridX - sc.ballGridX) <= 1 && Math.abs(s.character.gridY - sc.ballGridY) <= 1;

      if (nearBall && !sc.kicking && !sc.fireworks) {
        if (charNearBall) {
          // Kick the ball toward the goal — guaranteed to arrive in ~30 frames
          sc.kicking = true;
          sc.scored = false;
          sc._kickFrame = 0;
          sc._kickTotalFrames = 30;
          const ballPos = gridToScreen(sc.ballGridX + 0.5, sc.ballGridY + 0.5);
          const gp = gridToScreen(sc.goalGridX + 0.5, sc.goalGridY + 0.5);
          sc._kickStartX = ballPos.x;
          sc._kickStartY = ballPos.y;
          sc._kickEndX = gp.x;
          sc._kickEndY = gp.y - 13; // center of goal
          sc.ballScreenX = ballPos.x;
          sc.ballScreenY = ballPos.y;
          sc.ballVX = 0;
          sc.ballVY = 0;
        } else {
          // Walk to the ball first
          s.pendingBuilding = null;
          const path = findPath(
            { x: s.character.gridX, y: s.character.gridY },
            { x: sc.ballGridX, y: sc.ballGridY },
            tileMap, buildings, GRID_SIZE
          );
          if (path.length > 0) {
            s.characterPath = path;
            s.characterPathIndex = 0;
            s.characterMoveProgress = 0;
          }
        }
      } else if (clickedBuilding) {
        walkToBuilding(clickedBuilding);
      } else if (grid.gridX >= 0 && grid.gridX < GRID_SIZE && grid.gridY >= 0 && grid.gridY < GRID_SIZE) {
        s.pendingBuilding = null;
        const path = findPath(
          { x: s.character.gridX, y: s.character.gridY },
          { x: grid.gridX, y: grid.gridY },
          tileMap, buildings, GRID_SIZE
        );
        if (path.length > 0) {
          s.characterPath = path;
          s.characterPathIndex = 0;
          s.characterMoveProgress = 0;
        }
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [getBuildingAt, showDetail, walkToBuilding]);

  // ── Main render loop ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const render = (timestamp) => {
      const s = stateRef.current;
      const currentFilters = filtersRef.current;
      s.time = timestamp;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      // Camera keyboard
      if (!s.enteringBuilding) {
        const keys = s.keys;
        if (keys['w'] || keys['arrowup']) s.targetCamera.y -= CAMERA_SPEED / s.zoom;
        if (keys['s'] || keys['arrowdown']) s.targetCamera.y += CAMERA_SPEED / s.zoom;
        if (keys['a'] || keys['arrowleft']) s.targetCamera.x -= CAMERA_SPEED / s.zoom;
        if (keys['d'] || keys['arrowright']) s.targetCamera.x += CAMERA_SPEED / s.zoom;
      }

      s.camera.x += (s.targetCamera.x - s.camera.x) * LERP_FACTOR;
      s.camera.y += (s.targetCamera.y - s.camera.y) * LERP_FACTOR;
      s.zoom += (s.targetZoom - s.zoom) * LERP_FACTOR;

      if (s.enteringBuilding) {
        s.canvasFade = Math.max(0.15, s.canvasFade - 0.02);
      } else {
        s.canvasFade = Math.min(1, s.canvasFade + 0.04);
      }

      // Highlight pulse
      if (s.highlightedBuilding) s.highlightPulse += 0.06;

      // ── Character movement ──
      if (s.characterPath.length > 0 && s.characterPathIndex < s.characterPath.length - 1) {
        s.characterMoveProgress += 0.08;
        if (s.characterMoveProgress >= 1) {
          s.characterMoveProgress = 0;
          s.characterPathIndex++;
          const node = s.characterPath[s.characterPathIndex];
          s.character.gridX = node.x;
          s.character.gridY = node.y;

          if (s.characterPathIndex >= s.characterPath.length - 1) {
            s.characterPath = [];
            // Character arrived — if there's a pending building, enter it
            if (s.pendingBuilding) {
              const pb = s.pendingBuilding;
              s.pendingBuilding = null;
              enterBuildingRef.current(pb);
            }
          }
        }
      }

      // Character screen position (interpolated)
      if (s.characterPath.length > 0 && s.characterPathIndex < s.characterPath.length - 1) {
        const curr = s.characterPath[s.characterPathIndex];
        const next = s.characterPath[s.characterPathIndex + 1];
        const p = s.characterMoveProgress;
        const pos = gridToScreen(curr.x + (next.x - curr.x) * p + 0.5, curr.y + (next.y - curr.y) * p + 0.5);
        s.characterScreen = { x: pos.x, y: pos.y };
      } else {
        const pos = gridToScreen(s.character.gridX + 0.5, s.character.gridY + 0.5);
        s.characterScreen = { x: pos.x, y: pos.y };
      }

      // ── Render ──
      // Gradient sky background
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      skyGrad.addColorStop(0, '#0b0e2a');
      skyGrad.addColorStop(0.3, '#141852');
      skyGrad.addColorStop(0.6, '#1a2466');
      skyGrad.addColorStop(1, '#2a1a4e');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Twinkling stars
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 60; i++) {
        const sx = ((i * 137.5) % canvas.width);
        const sy = ((i * 97.3) % (canvas.height * 0.5));
        const twinkle = 0.2 + Math.abs(Math.sin(s.time * 0.001 + i * 2.3)) * 0.6;
        ctx.globalAlpha = twinkle * s.canvasFade;
        const starSize = (i % 3 === 0) ? 2 : 1;
        ctx.beginPath();
        ctx.arc(sx, sy, starSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.globalAlpha = s.canvasFade;
      // Screen shake
      const shake = s.soccer.screenShake;
      const shakeX = shake > 0.01 ? (Math.random() - 0.5) * shake * 20 : 0;
      const shakeY = shake > 0.01 ? (Math.random() - 0.5) * shake * 20 : 0;
      ctx.translate(canvas.width / 2 + shakeX, canvas.height / 2 + shakeY);
      ctx.scale(s.zoom, s.zoom);
      ctx.translate(-s.camera.x, -s.camera.y);

      const viewW = canvas.width / s.zoom;
      const viewH = canvas.height / s.zoom;
      const cx = s.camera.x;
      const cy = s.camera.y;

      // Ground tiles
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const pos = gridToScreen(gx, gy);
          if (pos.x < cx - viewW / 2 - TILE_WIDTH * 2 || pos.x > cx + viewW / 2 + TILE_WIDTH * 2) continue;
          if (pos.y < cy - viewH / 2 - TILE_HEIGHT * 2 || pos.y > cy + viewH / 2 + TILE_HEIGHT * 2) continue;

          const tileType = tileMap[gy][gx];
          let colors;
          switch (tileType) {
            case 1: colors = tileColors.street; break;
            case 2: colors = tileColors.path; break;
            case 3: {
              const shimmer = Math.sin(s.time * 0.003 + gx * 0.5 + gy * 0.7) * 15;
              const r = 79 + shimmer, g = 195 + shimmer, b = 247;
              colors = { top: `rgb(${r},${g},${b})`, left: `rgb(${r-20},${g-10},${b-3})`, right: `rgb(${r-40},${g-15},${b-6})` };
              break;
            }
            default: {
              const v = ((gx * 7 + gy * 13) % 5) * 3;
              colors = { top: `rgb(${124+v},${179+v},${66+v})`, left: `rgb(${104+v},${159+v},${56+v})`, right: `rgb(${85+v},${139+v},${47+v})` };
            }
          }
          drawTile(ctx, pos.x, pos.y, colors.top, colors.left, colors.right);

          // Condition zone ground tint (grass tiles only)
          if (tileType === 0) {
            for (const zone of conditionZones) {
              if (gx >= zone.startX && gx < zone.endX && gy >= zone.startY && gy < zone.endY) {
                drawConditionZoneTint(ctx, pos.x, pos.y, zone.color + '55');
                break;
              }
            }
          }
        }
      }

      // Collect renderables for depth sort
      const renderables = [];

      buildings.forEach((b) => {
        renderables.push({ type: 'building', data: b, sortY: (b.gridX + b.width) + (b.gridY + b.depth) });
      });
      trees.forEach(([gx, gy, h, color]) => {
        renderables.push({ type: 'tree', data: { gx, gy, h, color }, sortY: gx + gy + 1 });
      });
      decorations.forEach((d) => {
        renderables.push({ type: 'decoration', data: d, sortY: d.gridX + d.gridY + 0.5 });
      });
      streetSigns.forEach((ss) => {
        renderables.push({ type: 'streetsign', data: ss, sortY: ss.gridX + ss.gridY + 0.5 });
      });
      if (s.characterScreen) {
        renderables.push({ type: 'character', data: s, sortY: s.character.gridX + s.character.gridY + 1 });
      }

      renderables.sort((a, b) => a.sortY - b.sortY);

      renderables.forEach((r) => {
        switch (r.type) {
          case 'building': {
            const b = r.data;
            const isHovered = s.hoveredBuilding === b && !s.enteringBuilding;
            const isFiltered = matchesFilter(b, currentFilters);
            const tl = timelineRef.current;
            const inTimeline = !tl || (() => {
              const ts = new Date(b.trial?.startDate).getTime();
              const te = new Date(b.trial?.completionDate).getTime();
              return te >= tl.start && ts <= tl.end;
            })();
            const isVisible = isFiltered && inTimeline;
            const isHighlighted = s.highlightedBuilding === b;

            ctx.save();
            if (!isVisible && !isHighlighted) ctx.globalAlpha = s.canvasFade * 0.15;

            // Shadow stays on the ground (drawn before any lift)
            drawBuildingShadow(ctx, b.gridX, b.gridY, b.width, b.depth, b.height);

            // Bouncy hover: lift ONLY the building (not shadow)
            const hoverLift = (isHovered && isVisible) ? 5 : 0;
            if (hoverLift) ctx.translate(0, -hoverLift);

            if ((isHovered && isVisible) || isHighlighted) {
              const pulse = isHighlighted ? Math.sin(s.highlightPulse) * 15 + 25 : 20;
              drawMultiTileBlock(ctx, b.gridX, b.gridY, b.width, b.depth, b.height,
                lightenHex(b.color.top, pulse), lightenHex(b.color.left, pulse), lightenHex(b.color.right, pulse));
            } else {
              drawMultiTileBlock(ctx, b.gridX, b.gridY, b.width, b.depth, b.height, b.color.top, b.color.left, b.color.right);
            }

            // Edge outlines for definition
            drawBuildingEdges(ctx, b.gridX, b.gridY, b.width, b.depth, b.height);

            drawBuildingDetails(ctx, b, s.time);

            // Highlight ring around building
            if (isHighlighted) {
              const topC = gridToScreen(b.gridX, b.gridY);
              const rightC = gridToScreen(b.gridX + b.width, b.gridY);
              const bottomC = gridToScreen(b.gridX + b.width, b.gridY + b.depth);
              const leftC = gridToScreen(b.gridX, b.gridY + b.depth);
              ctx.strokeStyle = `rgba(255, 255, 100, ${0.5 + Math.sin(s.highlightPulse) * 0.3})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(topC.x, topC.y - b.height);
              ctx.lineTo(rightC.x, rightC.y - b.height);
              ctx.lineTo(bottomC.x, bottomC.y - b.height);
              ctx.lineTo(leftC.x, leftC.y - b.height);
              ctx.closePath();
              ctx.stroke();
              // Base outline
              ctx.beginPath();
              ctx.moveTo(topC.x, topC.y);
              ctx.lineTo(rightC.x, rightC.y);
              ctx.lineTo(bottomC.x, bottomC.y);
              ctx.lineTo(leftC.x, leftC.y);
              ctx.closePath();
              ctx.stroke();
            }

            // Tooltip
            if ((isHovered && isVisible) || isHighlighted) {
              const topPos = gridToScreen(b.gridX + b.width / 2, b.gridY);
              ctx.save();
              ctx.font = 'bold 11px system-ui, sans-serif';
              ctx.fillStyle = isHighlighted ? 'rgba(60, 50, 0, 0.9)' : 'rgba(0,0,0,0.8)';
              const nameW = ctx.measureText(b.name).width + 20;
              const ttX = topPos.x - nameW / 2;
              const ttY = topPos.y - b.height - 30;
              roundRect(ctx, ttX, ttY, nameW, 26, 6);
              ctx.fill();
              if (isHighlighted) {
                ctx.strokeStyle = 'rgba(255, 255, 100, 0.6)';
                ctx.lineWidth = 1;
                ctx.stroke();
              }
              ctx.fillStyle = '#fff';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(b.name, topPos.x, ttY + 13);
              ctx.restore();
            }

            ctx.restore();
            break;
          }
          case 'tree': {
            const { gx, gy, h, color } = r.data;
            drawTree(ctx, gx, gy, h, color, s.time);
            break;
          }
          case 'decoration': {
            const d = r.data;
            if (d.type === 'lamp') drawLamp(ctx, d.gridX, d.gridY, s.time);
            else if (d.type === 'bench') drawBench(ctx, d.gridX, d.gridY);
            break;
          }
          case 'streetsign': {
            drawStreetSign(ctx, r.data.gridX, r.data.gridY, r.data.text);
            break;
          }
          case 'character': {
            drawCharacter(ctx, s, timestamp);
            break;
          }
        }
      });

      // District labels
      districtLabels.forEach((dl) => {
        drawDistrictLabel(ctx, dl.gridX, dl.gridY, dl.text, dl.subtitle, dl.color);
      });

      // Condition zone labels (banner-style, at top of each cluster)
      conditionZoneLabels.forEach((cl) => {
        drawConditionLabel(ctx, cl.gridX, cl.gridY, cl.text, cl.count, cl.color);
      });

      // ── Easter egg: Soccer ball + goal (bottom-left) ──
      const sc = s.soccer;
      const goalPos = gridToScreen(sc.goalGridX + 0.5, sc.goalGridY + 0.5);

      // Draw COMICALLY LARGE goal
      const gw = 40; // half-width of goal
      const gh = 65; // goal height
      // Posts
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(goalPos.x - gw, goalPos.y);
      ctx.lineTo(goalPos.x - gw, goalPos.y - gh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(goalPos.x + gw, goalPos.y);
      ctx.lineTo(goalPos.x + gw, goalPos.y - gh);
      ctx.stroke();
      // Crossbar
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(goalPos.x - gw, goalPos.y - gh);
      ctx.lineTo(goalPos.x + gw, goalPos.y - gh);
      ctx.stroke();
      // Net
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 0.8;
      for (let i = -gw + 3; i <= gw - 3; i += 6) {
        ctx.beginPath();
        ctx.moveTo(goalPos.x + i, goalPos.y - gh);
        ctx.lineTo(goalPos.x + i + 8, goalPos.y);
        ctx.stroke();
      }
      for (let j = -gh + 5; j <= 0; j += 8) {
        ctx.beginPath();
        ctx.moveTo(goalPos.x - gw, goalPos.y + j);
        ctx.lineTo(goalPos.x + gw, goalPos.y + j);
        ctx.stroke();
      }
      // Back of net (depth illusion)
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      for (let i = -gw + 5; i <= gw - 5; i += 8) {
        ctx.beginPath();
        ctx.moveTo(goalPos.x + i + 10, goalPos.y - gh + 5);
        ctx.lineTo(goalPos.x + i + 12, goalPos.y - 3);
        ctx.stroke();
      }

      // Animate ball — smooth arc interpolation toward goal
      if (sc.kicking) {
        sc._kickFrame++;
        const t = Math.min(sc._kickFrame / sc._kickTotalFrames, 1);
        // Ease-out for natural deceleration
        const ease = 1 - Math.pow(1 - t, 2);
        sc.ballScreenX = sc._kickStartX + (sc._kickEndX - sc._kickStartX) * ease;
        // Y with parabolic arc (ball goes up then comes down)
        const arcHeight = -60 * Math.sin(t * Math.PI);
        const baseY = sc._kickStartY + (sc._kickEndY - sc._kickStartY) * ease;
        sc.ballScreenY = baseY + arcHeight;

        // Ball arrived at goal!
        if (t >= 1) {
          sc.kicking = false;
          sc.scored = true;
          sc.fireworks = true;
          sc.scoreTime = s.time;
          sc.screenShake = 1;
          sc.solitaireCards = [];
          const cardColors = ['#FF6B6B','#4ECDC4','#FFE66D','#A8E6CF','#FF8B94','#DDA0DD','#98D8C8','#F7DC6F','#FF7043','#64B5F6','#AB47BC','#26A69A'];
          for (let i = 0; i < 24; i++) {
            sc.solitaireCards.push({
              x: Math.random() * canvas.width,
              y: -20 - Math.random() * 300,
              vx: (Math.random() - 0.5) * 5,
              vy: Math.random() * 2 + 1,
              w: 30 + Math.random() * 20,
              h: 40 + Math.random() * 25,
              color: cardColors[i % cardColors.length],
              rotation: (Math.random() - 0.5) * 0.5,
              rotV: (Math.random() - 0.5) * 0.04,
              bounces: 0,
            });
          }
        }
      } else if (!sc.fireworks) {
        const ballHome = gridToScreen(sc.ballGridX + 0.5, sc.ballGridY + 0.5);
        sc.ballScreenX = ballHome.x;
        sc.ballScreenY = ballHome.y;
      }

      // Draw COMICALLY LARGE ball
      if (!sc.scored || sc.fireworks) {
        const bx = sc.ballScreenX;
        const by = sc.ballScreenY - (sc.kicking ? 0 : 5);
        const br = 14; // big ball radius
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(bx, by + br + 3, br * 1.1, br * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Ball body
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        // Outline
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Classic soccer pentagon pattern (5 pentagons)
        const spin = s.time * 0.003;
        ctx.fillStyle = '#222';
        for (let p = 0; p < 5; p++) {
          const ca = (p * Math.PI * 2) / 5 + spin;
          const pcx = bx + Math.cos(ca) * br * 0.5;
          const pcy = by + Math.sin(ca) * br * 0.5;
          ctx.beginPath();
          for (let v = 0; v < 5; v++) {
            const va = (v * Math.PI * 2) / 5 - Math.PI / 2 + ca;
            const vx = pcx + Math.cos(va) * br * 0.22;
            const vy = pcy + Math.sin(va) * br * 0.22;
            if (v === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.fill();
        }
        // Center pentagon
        ctx.beginPath();
        for (let v = 0; v < 5; v++) {
          const va = (v * Math.PI * 2) / 5 - Math.PI / 2 + spin;
          const vx = bx + Math.cos(va) * br * 0.25;
          const vy = by + Math.sin(va) * br * 0.25;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(bx - br * 0.25, by - br * 0.3, br * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Screen shake decay
      if (sc.screenShake > 0) sc.screenShake *= 0.95;

      // ── Particles ──
      const ps = particlesRef.current;
      const fc = frameCountRef.current++;
      spawnZoneParticles(ps, conditionZones, fc);
      buildings.forEach((b) => spawnRecruitingGlow(ps, b, fc));
      if (s.characterPath.length > 0 && s.characterScreen && fc % 3 === 0) {
        spawnFootstepDust(ps, s.characterScreen.x, s.characterScreen.y);
      }
      ps.update();
      ps.draw(ctx);

      ctx.restore();

      // Clouds
      ctx.globalAlpha = s.canvasFade * 0.08;
      s.clouds.forEach((cloud) => {
        cloud.x += cloud.speed;
        if (cloud.x > canvas.width + 200) cloud.x = -200;
        drawCloud(ctx, cloud.x, cloud.y, cloud.size);
      });
      ctx.globalAlpha = 1;

      // Vignette overlay for cinematic feel
      const vigGrad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, canvas.height * 0.3,
        canvas.width / 2, canvas.height / 2, canvas.height * 0.85
      );
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vigGrad.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // ── 4TH OF JULY MEGA CELEBRATION ──
      if (sc.fireworks) {
        const elapsed = s.time - sc.scoreTime;
        const celebDuration = 8000;

        if (elapsed < celebDuration) {
          if (!sc._fw) sc._fw = [];

          // Sky flash on big bursts
          if (elapsed < 200 || (Math.floor(elapsed / 500) !== Math.floor((elapsed - 16) / 500))) {
            ctx.fillStyle = `rgba(255, 255, 200, ${0.15 - (elapsed % 500) / 5000})`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // INSANE FIREWORK SPAWNING — 5-8 bursts every 80ms
          const tick = Math.floor(elapsed / 80);
          const prevTick = Math.floor((elapsed - 16) / 80);
          if (tick !== prevTick || elapsed < 30) {
            const colors = ['#FF1744','#2979FF','#FFFFFF','#FFD600','#00E676','#E040FB',
                           '#FF6D00','#00E5FF','#FF4081','#76FF03','#651FFF','#FFAB40',
                           '#F50057','#304FFE','#1DE9B6','#FF3D00','#C6FF00','#D500F9'];
            const numBursts = 5 + Math.floor(Math.random() * 4);
            for (let b = 0; b < numBursts; b++) {
              const fx = Math.random() * canvas.width;
              const fy = Math.random() * canvas.height * 0.6;
              const color = colors[Math.floor(Math.random() * colors.length)];
              const color2 = colors[Math.floor(Math.random() * colors.length)];
              const n = 35 + Math.floor(Math.random() * 25);
              const burstSpeed = 3 + Math.random() * 6;
              for (let i = 0; i < n; i++) {
                const a = (Math.PI * 2 * i) / n + Math.random() * 0.3;
                const spd = burstSpeed * (0.5 + Math.random() * 0.8);
                sc._fw.push({
                  x: fx, y: fy,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  life: 0, maxLife: 50 + Math.random() * 50,
                  size: 2 + Math.random() * 4,
                  color: Math.random() > 0.5 ? color : color2,
                  trail: [],
                  sparkle: Math.random() > 0.7,
                });
              }
            }
          }

          // Update + draw all firework particles
          ctx.save();
          for (let i = sc._fw.length - 1; i >= 0; i--) {
            const p = sc._fw[i];
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 8) p.trail.shift();
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05;
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.life++;
            if (p.life >= p.maxLife) { sc._fw.splice(i, 1); continue; }

            const progress = p.life / p.maxLife;
            const alpha = progress < 0.1 ? progress / 0.1 : Math.max(0, 1 - (progress - 0.3) / 0.7);

            // Glowing trail
            for (let t = 0; t < p.trail.length; t++) {
              const ta = alpha * (t / p.trail.length) * 0.5;
              ctx.globalAlpha = ta;
              ctx.fillStyle = p.color;
              const ts = p.size * (t / p.trail.length) * 0.6;
              ctx.beginPath();
              ctx.arc(p.trail[t].x, p.trail[t].y, ts, 0, Math.PI * 2);
              ctx.fill();
            }

            // Particle head with glow
            ctx.globalAlpha = alpha;
            // Glow
            const glowR = p.size * 3;
            const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
            glow.addColorStop(0, p.color + '80');
            glow.addColorStop(1, p.color + '00');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
            ctx.fill();
            // Core
            ctx.fillStyle = p.sparkle ? '#fff' : p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            // Sparkle twinkle
            if (p.sparkle && Math.random() > 0.5) {
              ctx.fillStyle = '#fff';
              ctx.globalAlpha = alpha * 0.8;
              const ss = p.size * 0.5;
              ctx.fillRect(p.x - ss * 2, p.y - 0.5, ss * 4, 1);
              ctx.fillRect(p.x - 0.5, p.y - ss * 2, 1, ss * 4);
            }
          }
          // Cap particle count to avoid slowdown
          if (sc._fw.length > 3000) sc._fw.splice(0, sc._fw.length - 3000);
          ctx.globalAlpha = 1;

          // Solitaire cards cascade
          sc.solitaireCards.forEach((card) => {
            card.x += card.vx;
            card.y += card.vy;
            card.vy += 0.15;
            card.rotation += card.rotV;
            if (card.y + card.h > canvas.height) {
              card.y = canvas.height - card.h;
              card.vy *= -0.6;
              card.bounces++;
              if (card.bounces > 5) card.vy = 0;
            }
            if (card.x < 0 || card.x + card.w > canvas.width) {
              card.vx *= -0.8;
              card.x = Math.max(0, Math.min(canvas.width - card.w, card.x));
            }
            ctx.save();
            ctx.translate(card.x + card.w / 2, card.y + card.h / 2);
            ctx.rotate(card.rotation);
            ctx.fillStyle = card.color;
            ctx.fillRect(-card.w / 2, -card.h / 2, card.w, card.h);
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 2;
            ctx.strokeRect(-card.w / 2, -card.h / 2, card.w, card.h);
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.font = `${Math.min(card.w, card.h) * 0.5}px system-ui`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚽', 0, 0);
            ctx.restore();
          });

          // HUGE "GOAL!" text — rainbow cycling, pulsing, with shadow
          const hue = (elapsed * 0.5) % 360;
          const scale = Math.min(1, elapsed / 200);
          const bounce = Math.sin(elapsed * 0.008) * 20;
          const pulse = 1 + Math.sin(elapsed * 0.015) * 0.1;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const fontSize = 80 * scale * pulse;
          ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillText('⚽ GOOOAL! 🎆🎇🎆', canvas.width / 2 + 3, canvas.height * 0.22 + bounce + 3);
          // Main text
          ctx.fillStyle = `hsl(${hue}, 100%, 65%)`;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          ctx.strokeText('⚽ GOOOAL! 🎆🎇🎆', canvas.width / 2, canvas.height * 0.22 + bounce);
          ctx.fillText('⚽ GOOOAL! 🎆🎇🎆', canvas.width / 2, canvas.height * 0.22 + bounce);
          // Second line
          ctx.font = `bold ${30 * scale}px system-ui, sans-serif`;
          ctx.fillStyle = `hsl(${(hue + 180) % 360}, 100%, 75%)`;
          ctx.fillText('🇺🇸 HAPPY 4TH OF JULY! 🇺🇸', canvas.width / 2, canvas.height * 0.22 + bounce + fontSize * 0.7);
          ctx.restore();

          ctx.restore();
        } else {
          sc.fireworks = false;
          sc.scored = false;
          sc.screenShake = 0;
          sc.solitaireCards = [];
          sc._fw = [];
          sc.ballGridX = 2;
          sc.ballGridY = 24;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [getBuildingAt, showDetail]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Title */}
      {!showDetail && !selectedBuilding && (
        <div className="absolute top-4 left-4 pointer-events-none z-10">
          <h1 className="text-white/90 text-xl font-semibold tracking-wide">
            Pediatric Digital Mental Health Trials
          </h1>
          <p className="text-white/40 text-xs tracking-wider mt-0.5">
            Explore clinical trials as buildings in an isometric city
          </p>
        </div>
      )}

      {/* Search bar */}
      {!showDetail && !selectedBuilding && (
        <SearchBar onSelect={handleSearchSelect} />
      )}

      {/* Filter panel */}
      {!showDetail && !selectedBuilding && (
        <FilterPanel
          totalCount={buildings.length}
          visibleCount={visibleCount}
          onFilterChange={setFilters}
        />
      )}

      {/* Stats bar */}
      {!showDetail && !selectedBuilding && (
        <StatsBar filters={filters} timelineRange={timelineRange} />
      )}

      {/* Mini-map */}
      {!showDetail && !selectedBuilding && (
        <MiniMap cameraRef={stateRef} onPanTo={handleMiniMapPan} />
      )}

      {/* Timeline slider */}
      {!showDetail && !selectedBuilding && (
        <TimelineSlider onRangeChange={setTimelineRange} />
      )}

      {/* Controls hint */}
      {!showDetail && !selectedBuilding && (
        <div className="absolute bottom-10 left-4 bg-black/50 text-white/70 text-[10px] px-2.5 py-1.5 rounded-lg backdrop-blur-sm pointer-events-none z-10">
          <span className="text-white/90 font-medium">WASD</span> pan &nbsp;|&nbsp;
          <span className="text-white/90 font-medium">Scroll</span> zoom &nbsp;|&nbsp;
          <span className="text-white/90 font-medium">Click</span> building to explore
        </div>
      )}

      <DetailPanel building={selectedBuilding} show={showDetail} onClose={exitBuilding} />
    </div>
  );
}

// ── Character ──
function drawCharacter(ctx, state, time) {
  const { characterScreen, characterPath } = state;
  if (!characterScreen) return;
  const x = characterScreen.x;
  const y = characterScreen.y;
  const isMoving = characterPath.length > 0;

  // Idle: gentle breathing + subtle sway. Moving: bounce step
  const bob = isMoving
    ? Math.sin(time * 0.012) * 3
    : Math.sin(time * 0.003) * 1.5;
  const breathe = isMoving ? 0 : Math.sin(time * 0.004) * 0.5;
  const headTilt = isMoving ? 0 : Math.sin(time * 0.0008) * 1.5; // slow look-around

  // Ground glow (pulsing)
  const glowSize = 14 + Math.sin(time * 0.003) * 2;
  ctx.fillStyle = `rgba(255, 112, 67, ${0.25 + Math.sin(time * 0.004) * 0.15})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, glowSize, glowSize * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body (diamond)
  const bw = 9 + breathe;
  ctx.fillStyle = '#FF7043';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 + bob); ctx.lineTo(x + bw, y - 6 + bob);
  ctx.lineTo(x, y + 3 + bob); ctx.lineTo(x - bw, y - 6 + bob);
  ctx.closePath(); ctx.fill();

  // Body highlight
  ctx.fillStyle = '#FF8A65';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 + bob); ctx.lineTo(x + bw, y - 6 + bob);
  ctx.lineTo(x, y - 2 + bob); ctx.lineTo(x - 4, y - 8 + bob);
  ctx.closePath(); ctx.fill();

  // Body outline
  ctx.strokeStyle = '#BF360C'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y - 16 + bob); ctx.lineTo(x + bw, y - 6 + bob);
  ctx.lineTo(x, y + 3 + bob); ctx.lineTo(x - bw, y - 6 + bob);
  ctx.closePath(); ctx.stroke();

  // Head (with idle tilt)
  const headX = x + headTilt;
  ctx.fillStyle = '#FFCC80';
  ctx.beginPath(); ctx.arc(headX, y - 20 + bob, 6, 0, Math.PI * 2); ctx.fill();
  // Hair
  ctx.fillStyle = '#5D4037';
  ctx.beginPath(); ctx.arc(headX, y - 22 + bob, 6, Math.PI, Math.PI * 2); ctx.fill();
  // Eyes (tiny dots)
  ctx.fillStyle = '#3E2723';
  ctx.beginPath(); ctx.arc(headX - 2, y - 20 + bob, 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX + 2, y - 20 + bob, 0.8, 0, Math.PI * 2); ctx.fill();

  // Idle: thought bubble above head
  if (!isMoving && Math.sin(time * 0.0005) > 0.3) {
    const by = y - 32 + bob;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(headX + 8, by, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(headX + 12, by - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(headX + 17, by - 9, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Trail when moving
  if (isMoving) {
    for (let i = 1; i <= 3; i++) {
      ctx.fillStyle = `rgba(255, 112, 67, ${0.25 - i * 0.07})`;
      ctx.beginPath(); ctx.arc(x, y + 3 + i * 4, 3 - i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawCloud(ctx, x, y, size) {
  ctx.fillStyle = 'rgba(255,255,255,1)';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.3, 0, Math.PI * 2);
  ctx.arc(x + size * 0.25, y - size * 0.1, size * 0.25, 0, Math.PI * 2);
  ctx.arc(x + size * 0.5, y, size * 0.3, 0, Math.PI * 2);
  ctx.arc(x + size * 0.25, y + size * 0.1, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function lightenHex(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  return `rgb(${Math.min(255,(num>>16)+amount)},${Math.min(255,((num>>8)&0xff)+amount)},${Math.min(255,(num&0xff)+amount)})`;
}
