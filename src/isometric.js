// Isometric math utilities
import { TILE_WIDTH, TILE_HEIGHT } from './cityData';

// Convert grid coordinates to screen (isometric) coordinates
export function gridToScreen(gridX, gridY) {
  return {
    x: (gridX - gridY) * (TILE_WIDTH / 2),
    y: (gridX + gridY) * (TILE_HEIGHT / 2),
  };
}

// Convert screen coordinates back to grid coordinates
export function screenToGrid(screenX, screenY) {
  const gx = (screenX / (TILE_WIDTH / 2) + screenY / (TILE_HEIGHT / 2)) / 2;
  const gy = (screenY / (TILE_HEIGHT / 2) - screenX / (TILE_WIDTH / 2)) / 2;
  return { gridX: Math.floor(gx), gridY: Math.floor(gy) };
}

// Draw an isometric diamond tile with subtle 3D depth
export function drawTile(ctx, sx, sy, topColor, leftColor, rightColor) {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;
  const depth = 2; // slight tile elevation

  // Left edge (slight extrusion for depth)
  ctx.fillStyle = leftColor || topColor;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy + hh);
  ctx.lineTo(sx, sy + TILE_HEIGHT);
  ctx.lineTo(sx, sy + TILE_HEIGHT + depth);
  ctx.lineTo(sx - hw, sy + hh + depth);
  ctx.closePath();
  ctx.fill();

  // Right edge
  ctx.fillStyle = rightColor || topColor;
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy + hh);
  ctx.lineTo(sx, sy + TILE_HEIGHT);
  ctx.lineTo(sx, sy + TILE_HEIGHT + depth);
  ctx.lineTo(sx + hw, sy + hh + depth);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + hw, sy + hh);
  ctx.lineTo(sx, sy + TILE_HEIGHT);
  ctx.lineTo(sx - hw, sy + hh);
  ctx.closePath();
  ctx.fill();

  // Subtle highlight on upper-left edge of tile
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx - hw, sy + hh);
  ctx.stroke();

  // Subtle shadow on lower-right edge
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy + hh);
  ctx.lineTo(sx, sy + TILE_HEIGHT);
  ctx.stroke();
}

// Draw a multi-tile isometric block with gradient faces for depth
export function drawMultiTileBlock(ctx, gridX, gridY, tileW, tileD, height, topColor, leftColor, rightColor) {
  const topCorner = gridToScreen(gridX, gridY);
  const rightCorner = gridToScreen(gridX + tileW, gridY);
  const bottomCorner = gridToScreen(gridX + tileW, gridY + tileD);
  const leftCorner = gridToScreen(gridX, gridY + tileD);

  // Left face — gradient from top (lighter) to bottom (darker) for directional light
  const leftGrad = ctx.createLinearGradient(leftCorner.x, leftCorner.y - height, leftCorner.x, leftCorner.y);
  leftGrad.addColorStop(0, lightenColor(leftColor, 12));
  leftGrad.addColorStop(0.6, leftColor);
  leftGrad.addColorStop(1, darkenColor(leftColor, 15));
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y);
  ctx.closePath();
  ctx.fill();

  // Right face — slightly darker gradient (shadow side)
  const rightGrad = ctx.createLinearGradient(rightCorner.x, rightCorner.y - height, rightCorner.x, rightCorner.y);
  rightGrad.addColorStop(0, rightColor);
  rightGrad.addColorStop(0.5, darkenColor(rightColor, 8));
  rightGrad.addColorStop(1, darkenColor(rightColor, 25));
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(rightCorner.x, rightCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.closePath();
  ctx.fill();

  // Top face — subtle radial highlight in center
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - height);
  ctx.lineTo(rightCorner.x, rightCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - height);
  ctx.lineTo(leftCorner.x, leftCorner.y - height);
  ctx.closePath();
  ctx.fill();

  // Top face highlight bloom (light from upper-left)
  const tcx = (topCorner.x + bottomCorner.x) / 2;
  const tcy = ((topCorner.y + bottomCorner.y) / 2) - height;
  const hlRad = Math.max(tileW, tileD) * TILE_WIDTH * 0.3;
  const hlGrad = ctx.createRadialGradient(tcx - hlRad * 0.3, tcy - hlRad * 0.2, 0, tcx, tcy, hlRad);
  hlGrad.addColorStop(0, 'rgba(255,255,255,0.1)');
  hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hlGrad;
  ctx.fill(); // re-fills the already clipped top-face path

  // Ambient occlusion at the base of the left face (darker strip at ground)
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - 4);
  ctx.lineTo(leftCorner.x, leftCorner.y - 4);
  ctx.closePath();
  ctx.fill();
  // Right face base AO
  ctx.beginPath();
  ctx.moveTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - 4);
  ctx.lineTo(rightCorner.x, rightCorner.y - 4);
  ctx.closePath();
  ctx.fill();
}

// Draw shadow under a multi-tile building — contact shadow directly beneath + soft cast shadow
export function drawBuildingShadow(ctx, gridX, gridY, tileW, tileD, height) {
  const topCorner = gridToScreen(gridX, gridY);
  const rightCorner = gridToScreen(gridX + tileW, gridY);
  const bottomCorner = gridToScreen(gridX + tileW, gridY + tileD);
  const leftCorner = gridToScreen(gridX, gridY + tileD);

  // Contact shadow (directly under the building footprint, darker)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y);
  ctx.closePath();
  ctx.fill();

  // Soft cast shadow (slightly offset, more spread, lighter)
  const off = Math.min(height * 0.12, 12);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.beginPath();
  ctx.moveTo(topCorner.x + off, topCorner.y + off * 0.4);
  ctx.lineTo(rightCorner.x + off, rightCorner.y + off * 0.4);
  ctx.lineTo(bottomCorner.x + off * 1.5, bottomCorner.y + off * 0.6);
  ctx.lineTo(leftCorner.x + off, leftCorner.y + off * 0.4);
  ctx.closePath();
  ctx.fill();
}

// Draw thin edge outlines on a building for visual definition
export function drawBuildingEdges(ctx, gridX, gridY, tileW, tileD, height) {
  const topCorner = gridToScreen(gridX, gridY);
  const rightCorner = gridToScreen(gridX + tileW, gridY);
  const bottomCorner = gridToScreen(gridX + tileW, gridY + tileD);
  const leftCorner = gridToScreen(gridX, gridY + tileD);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 0.8;

  // Base outline
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.stroke();

  // Vertical edges
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y - height);
  ctx.moveTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - height);
  ctx.moveTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y - height);
  ctx.stroke();

  // Top face outline
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y - height);
  ctx.lineTo(rightCorner.x, rightCorner.y - height);
  ctx.lineTo(bottomCorner.x, bottomCorner.y - height);
  ctx.lineTo(leftCorner.x, leftCorner.y - height);
  ctx.closePath();
  ctx.stroke();
}

// Draw building details: windows, roof accents, intervention icons
// eslint-disable-next-line no-unused-vars
export function drawBuildingDetails(ctx, building, time) {
  const { gridX, gridY, width, depth, height, type, sponsorType } = building;
  const topCorner = gridToScreen(gridX, gridY);
  const rightCorner = gridToScreen(gridX + width, gridY);
  const bottomCorner = gridToScreen(gridX + width, gridY + depth);
  const leftCorner = gridToScreen(gridX, gridY + depth);

  // ── Windows on both faces ──
  const rightMidX = (rightCorner.x + bottomCorner.x) / 2;
  const rightMidY = (rightCorner.y + bottomCorner.y) / 2;
  drawWindows(ctx, rightMidX, rightMidY - height * 0.6, width, height);

  const leftMidX = (leftCorner.x + bottomCorner.x) / 2;
  const leftMidY = (leftCorner.y + bottomCorner.y) / 2;
  drawWindows(ctx, leftMidX, leftMidY - height * 0.6, depth, height);

  // ── Roof accent by sponsor type ──
  const roofCenter = {
    x: topCorner.x,
    y: topCorner.y - height,
  };

  if (sponsorType === 'university') {
    // Triangular spire
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.moveTo(roofCenter.x, roofCenter.y - 14);
    ctx.lineTo(roofCenter.x + 6, roofCenter.y);
    ctx.lineTo(roofCenter.x - 6, roofCenter.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F9A825';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (sponsorType === 'hospital') {
    // Medical cross
    ctx.fillStyle = '#EF5350';
    ctx.fillRect(roofCenter.x - 2, roofCenter.y - 10, 4, 10);
    ctx.fillRect(roofCenter.x - 5, roofCenter.y - 7, 10, 4);
  } else if (sponsorType === 'government') {
    // Small dome
    ctx.fillStyle = '#90A4AE';
    ctx.beginPath();
    ctx.arc(roofCenter.x, roofCenter.y - 4, 6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#607D8B';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  // company = flat roof, no accent

  // ── Intervention type icon on roof ──
  const iconX = (topCorner.x + rightCorner.x) / 2 + 2;
  const iconY = (topCorner.y + rightCorner.y) / 2 - height;

  if (type === 'mobile_app') {
    // Small antenna/mast
    ctx.strokeStyle = '#546E7A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(iconX, iconY + 2);
    ctx.lineTo(iconX, iconY - 8);
    ctx.stroke();
    // Tip
    ctx.fillStyle = '#EF5350';
    ctx.beginPath();
    ctx.arc(iconX, iconY - 9, 2, 0, Math.PI * 2);
    ctx.fill();
    // Signal arcs
    ctx.strokeStyle = 'rgba(239, 83, 80, 0.4)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(iconX, iconY - 9, 5, -Math.PI * 0.7, -Math.PI * 0.3);
    ctx.stroke();
  } else if (type === 'telehealth') {
    // Satellite dish (small circle)
    ctx.fillStyle = '#78909C';
    ctx.beginPath();
    ctx.arc(iconX, iconY - 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B0BEC5';
    ctx.beginPath();
    ctx.arc(iconX, iconY - 2, 3, 0, Math.PI * 2);
    ctx.fill();
    // Stem
    ctx.strokeStyle = '#546E7A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(iconX, iconY + 3);
    ctx.lineTo(iconX, iconY + 1);
    ctx.stroke();
  } else if (type === 'digital_cbt') {
    // Brain circle pattern
    ctx.fillStyle = 'rgba(171, 71, 188, 0.6)';
    ctx.beginPath();
    ctx.arc(iconX - 3, iconY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(iconX + 3, iconY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(iconX, iconY - 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Connecting line
    ctx.strokeStyle = 'rgba(171, 71, 188, 0.4)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(iconX - 3, iconY - 3);
    ctx.lineTo(iconX + 3, iconY - 3);
    ctx.moveTo(iconX, iconY - 6);
    ctx.lineTo(iconX, iconY - 3);
    ctx.stroke();
  } else if (type === 'online_program') {
    // Screen shape on front face
    ctx.fillStyle = 'rgba(66, 165, 245, 0.5)';
    const screenW = Math.min(width * 8, 20);
    ctx.fillRect(iconX - screenW / 2, iconY - 4, screenW, 6);
    ctx.strokeStyle = 'rgba(66, 165, 245, 0.8)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(iconX - screenW / 2, iconY - 4, screenW, 6);
  }
}

function drawWindows(ctx, cx, cy, size, height) {
  const windowRows = Math.max(1, Math.floor(height / 25));
  const windowCols = Math.max(1, Math.floor(size));

  for (let row = 0; row < windowRows; row++) {
    for (let col = 0; col < windowCols; col++) {
      const ox = (col - (windowCols - 1) / 2) * 12;
      const oy = row * 18;
      const wx = cx + ox * 0.7 - 3;
      const wy = cy + oy - 3;

      // Window pane
      ctx.fillStyle = 'rgba(200, 220, 255, 0.35)';
      ctx.fillRect(wx, wy, 6, 8);

      // Warm interior glow
      const glow = ctx.createRadialGradient(wx + 3, wy + 4, 0, wx + 3, wy + 4, 5);
      glow.addColorStop(0, 'rgba(255, 240, 180, 0.4)');
      glow.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(wx - 2, wy - 2, 10, 12);

      // Window frame
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(wx, wy, 6, 8);
    }
  }
}

// Draw a tree with organic round canopy
export function drawTree(ctx, gridX, gridY, height, canopyColor, time = 0) {
  const pos = gridToScreen(gridX + 0.5, gridY + 0.5);
  const sx = pos.x;
  const sy = pos.y;

  const sway = Math.sin(time * 0.002 + gridX * 1.5 + gridY * 0.7) * 1.5;
  const trunkH = height * 0.45;
  const canopyR = 8 + height * 0.2;

  // Tree shadow on ground
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(sx + 4, sy + 2, canopyR * 0.7, canopyR * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk — tapered
  ctx.fillStyle = '#5D4037';
  ctx.beginPath();
  ctx.moveTo(sx - 2.5, sy);
  ctx.lineTo(sx - 1.5, sy - trunkH);
  ctx.lineTo(sx + 1.5, sy - trunkH);
  ctx.lineTo(sx + 2.5, sy);
  ctx.closePath();
  ctx.fill();
  // Trunk highlight
  ctx.fillStyle = '#795548';
  ctx.beginPath();
  ctx.moveTo(sx - 0.5, sy);
  ctx.lineTo(sx - 0.5, sy - trunkH);
  ctx.lineTo(sx + 1, sy - trunkH);
  ctx.lineTo(sx + 1, sy);
  ctx.closePath();
  ctx.fill();

  // Canopy — layered circles for a lush organic look
  const cx = sx + sway;
  const cy = sy - trunkH;

  // Back layer (darker, larger)
  ctx.fillStyle = darkenColor(canopyColor, 20);
  ctx.beginPath();
  ctx.arc(cx - 3, cy + 2, canopyR * 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Main canopy
  ctx.fillStyle = canopyColor;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, canopyR, 0, Math.PI * 2);
  ctx.fill();

  // Highlight lobe (upper-left, lighter)
  ctx.fillStyle = lightenColor(canopyColor, 25);
  ctx.beginPath();
  ctx.arc(cx - canopyR * 0.3, cy - canopyR * 0.4, canopyR * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Small top highlight
  ctx.fillStyle = lightenColor(canopyColor, 45);
  ctx.beginPath();
  ctx.arc(cx - canopyR * 0.15, cy - canopyR * 0.6, canopyR * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Side lobe right
  ctx.fillStyle = darkenColor(canopyColor, 8);
  ctx.beginPath();
  ctx.arc(cx + canopyR * 0.5, cy + 1, canopyR * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

// Draw a lamp post
export function drawLamp(ctx, gridX, gridY, time = 0) {
  const pos = gridToScreen(gridX + 0.5, gridY + 0.5);
  const sx = pos.x;
  const sy = pos.y;
  const flicker = 0.9 + Math.sin((time || 0) * 0.005 + gridX * 3.7) * 0.1;

  // Pole
  ctx.fillStyle = '#546E7A';
  ctx.fillRect(sx - 1.5, sy - 30, 3, 30);

  // Large warm glow on ground
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 25);
  grad.addColorStop(0, `rgba(255, 230, 150, ${0.15 * flicker})`);
  grad.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 25, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lamp head glow
  const glowGrad = ctx.createRadialGradient(sx, sy - 32, 0, sx, sy - 32, 16);
  glowGrad.addColorStop(0, `rgba(255, 241, 200, ${0.3 * flicker})`);
  glowGrad.addColorStop(1, 'rgba(255, 241, 200, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(sx, sy - 32, 16, 0, Math.PI * 2);
  ctx.fill();

  // Lamp bulb
  ctx.fillStyle = `rgba(255, 248, 220, ${flicker})`;
  ctx.beginPath();
  ctx.arc(sx, sy - 32, 4, 0, Math.PI * 2);
  ctx.fill();
}

// Draw a bench
export function drawBench(ctx, gridX, gridY) {
  const pos = gridToScreen(gridX + 0.5, gridY + 0.5);
  const sx = pos.x;
  const sy = pos.y;

  ctx.fillStyle = '#8D6E63';
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy - 4);
  ctx.lineTo(sx + 10, sy - 4);
  ctx.lineTo(sx + 8, sy);
  ctx.lineTo(sx - 8, sy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(sx - 9, sy - 10, 18, 2);

  ctx.fillStyle = '#4E342E';
  ctx.fillRect(sx - 8, sy - 4, 2, 6);
  ctx.fillRect(sx + 6, sy - 4, 2, 6);
}

// Draw a street sign
export function drawStreetSign(ctx, gridX, gridY, text) {
  const pos = gridToScreen(gridX + 0.5, gridY + 0.5);
  const sx = pos.x;
  const sy = pos.y;

  // Pole
  ctx.fillStyle = '#455A64';
  ctx.fillRect(sx - 1, sy - 24, 2, 24);

  // Sign board
  ctx.save();
  ctx.font = 'bold 7px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = '#263238';
  ctx.fillRect(sx - w / 2, sy - 30, w, 12);
  ctx.fillStyle = '#ECEFF1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, sy - 24);
  ctx.restore();
}

// Draw a district label (floating text above a zone)
export function drawDistrictLabel(ctx, gridX, gridY, text, subtitle, color) {
  const pos = gridToScreen(gridX, gridY);

  ctx.save();

  // Main name
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nameW = ctx.measureText(text).width;

  // Subtitle (country)
  ctx.font = '10px system-ui, sans-serif';
  const subW = subtitle ? ctx.measureText(subtitle).width : 0;

  const totalW = Math.max(nameW, subW) + 28;
  const h = subtitle ? 38 : 24;
  const x = pos.x - totalW / 2;
  const y = pos.y - h / 2;

  // Background banner
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRect(ctx, x, y, totalW, h, 6);
  ctx.fill();

  // Left colored accent bar
  ctx.fillStyle = color || '#fff';
  roundRect(ctx, x, y, 4, h, 2);
  ctx.fill();

  // Name
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, pos.x + 2, pos.y - (subtitle ? 6 : 0));

  // Subtitle
  if (subtitle) {
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = color || 'rgba(255,255,255,0.6)';
    ctx.fillText(subtitle, pos.x + 2, pos.y + 10);
  }

  ctx.restore();
}

// Draw a condition zone label (banner-style, positioned at top of cluster)
export function drawConditionLabel(ctx, gridX, gridY, text, count, color) {
  const pos = gridToScreen(gridX, gridY);

  ctx.save();

  // Measure text
  ctx.font = 'bold 11px system-ui, sans-serif';
  const nameW = ctx.measureText(text).width;
  ctx.font = '9px system-ui, sans-serif';
  const countText = `${count} trial${count !== 1 ? 's' : ''}`;
  const countW = ctx.measureText(countText).width;

  const totalW = Math.max(nameW, countW) + 22;
  const h = 28;
  const x = pos.x - totalW / 2;
  const y = pos.y - h - 4;

  // Background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, totalW, h, 5);
  ctx.fill();

  // Left colored accent bar
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 4, 3, h - 8);

  // Colored dot
  ctx.beginPath();
  ctx.arc(x + 14, y + 10, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Name
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 21, y + 10);

  // Count
  ctx.font = '9px system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(countText, x + 21, y + 21);

  ctx.restore();
}

// Draw a colored tint overlay on a ground tile to indicate condition zone
export function drawConditionZoneTint(ctx, sx, sy, color) {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + hw, sy + hh);
  ctx.lineTo(sx, sy + TILE_HEIGHT);
  ctx.lineTo(sx - hw, sy + hh);
  ctx.closePath();
  ctx.fill();
}

// A* pathfinding
export function findPath(start, end, tileMap, buildings, gridSize) {
  const isWalkable = (x, y) => {
    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return false;
    const tile = tileMap[y]?.[x];
    if (tile === undefined || tile === 3) return false;

    for (const b of buildings) {
      if (x >= b.gridX && x < b.gridX + b.width && y >= b.gridY && y < b.gridY + b.depth) {
        return false;
      }
    }
    return true;
  };

  const key = (x, y) => `${x},${y}`;
  const heuristic = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  if (!isWalkable(end.x, end.y)) {
    let best = null;
    let bestDist = Infinity;
    for (let dx = -3; dx <= 3; dx++) {
      for (let dy = -3; dy <= 3; dy++) {
        const nx = end.x + dx;
        const ny = end.y + dy;
        if (isWalkable(nx, ny)) {
          const dist = Math.abs(nx - end.x) + Math.abs(ny - end.y);
          if (dist < bestDist) {
            bestDist = dist;
            best = { x: nx, y: ny };
          }
        }
      }
    }
    if (!best) return [];
    end = best;
  }

  if (!isWalkable(start.x, start.y)) return [];

  const openSet = [{ ...start, g: 0, f: heuristic(start, end), parent: null }];
  const closed = new Set();

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift();

    if (current.x === end.x && current.y === end.y) {
      const path = [];
      let node = current;
      while (node) {
        path.unshift({ x: node.x, y: node.y });
        node = node.parent;
      }
      return path;
    }

    closed.add(key(current.x, current.y));

    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 },
    ];

    for (const n of neighbors) {
      if (closed.has(key(n.x, n.y))) continue;
      if (!isWalkable(n.x, n.y)) continue;

      const g = current.g + 1;
      const existing = openSet.find((o) => o.x === n.x && o.y === n.y);
      if (existing) {
        if (g < existing.g) {
          existing.g = g;
          existing.f = g + heuristic(n, end);
          existing.parent = current;
        }
      } else {
        openSet.push({ ...n, g, f: g + heuristic(n, end), parent: current });
      }
    }
  }

  return [];
}

// Utilities
function lightenColor(hex, percent) {
  if (!hex || typeof hex !== 'string') return hex;
  const clean = hex.startsWith('rgb') ? hex : hex;
  if (clean.startsWith('rgb')) return clean; // skip rgb strings
  const num = parseInt(clean.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + percent);
  const g = Math.min(255, ((num >> 8) & 0x00ff) + percent);
  const b = Math.min(255, (num & 0x0000ff) + percent);
  return `rgb(${r},${g},${b})`;
}

function darkenColor(hex, percent) {
  if (!hex || typeof hex !== 'string' || hex.startsWith('rgb')) return hex;
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - percent);
  const g = Math.max(0, ((num >> 8) & 0x00ff) - percent);
  const b = Math.max(0, (num & 0x0000ff) - percent);
  return `rgb(${r},${g},${b})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
