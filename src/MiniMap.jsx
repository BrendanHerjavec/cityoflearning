import { useRef, useEffect, useCallback } from 'react';
import { buildings, tileMap, GRID_SIZE, TILE_WIDTH, TILE_HEIGHT } from './cityData';

const MAP_SIZE = 150;
const SCALE = MAP_SIZE / GRID_SIZE;

export default function MiniMap({ cameraRef, onPanTo }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = MAP_SIZE * dpr;
    canvas.height = MAP_SIZE * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Background
      ctx.fillStyle = '#0d1117';
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Ground tiles
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const t = tileMap[y]?.[x];
          if (t === 1) ctx.fillStyle = 'rgba(158,158,158,0.3)';
          else if (t === 2) ctx.fillStyle = 'rgba(188,170,164,0.2)';
          else if (t === 3) ctx.fillStyle = 'rgba(79,195,247,0.4)';
          else ctx.fillStyle = 'rgba(85,139,47,0.25)';
          ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
        }
      }

      // Buildings as colored dots
      buildings.forEach((b) => {
        ctx.fillStyle = b.color.top;
        ctx.fillRect(b.gridX * SCALE, b.gridY * SCALE, b.width * SCALE, b.depth * SCALE);
      });

      // Viewport rectangle
      const cam = cameraRef.current;
      if (cam) {
        // Convert camera (isometric screen coords) back to approximate grid center
        // Inverse of gridToScreen: sx = (gx-gy)*tw/2, sy = (gx+gy)*th/2
        const tw = TILE_WIDTH / 2;
        const th = TILE_HEIGHT / 2;
        const cgx = (cam.camera.x / tw + cam.camera.y / th) / 2;
        const cgy = (cam.camera.y / th - cam.camera.x / tw) / 2;

        const viewTilesW = (window.innerWidth / cam.zoom) / TILE_WIDTH * 1.2;
        const viewTilesH = (window.innerHeight / cam.zoom) / TILE_HEIGHT * 1.2;

        const rx = (cgx - viewTilesW / 2) * SCALE;
        const ry = (cgy - viewTilesH / 2) * SCALE;
        const rw = viewTilesW * SCALE;
        const rh = viewTilesH * SCALE;

        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, ry, rw, rh);

        // Camera center dot
        ctx.fillStyle = '#FF7043';
        ctx.beginPath();
        ctx.arc(cgx * SCALE, cgy * SCALE, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [cameraRef]);

  const handleClick = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * GRID_SIZE;
    const y = (e.clientY - rect.top) / rect.height * GRID_SIZE;
    onPanTo(x, y);
  }, [onPanTo]);

  return (
    <div
      className="absolute bottom-14 right-4 z-20 rounded-lg overflow-hidden border border-white/15 shadow-xl cursor-crosshair"
      style={{ width: MAP_SIZE, height: MAP_SIZE }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: MAP_SIZE, height: MAP_SIZE }}
        onClick={handleClick}
      />
    </div>
  );
}
