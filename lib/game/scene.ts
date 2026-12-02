import {
  BOTTOM, DOOR_Y0, DOOR_Y1, FLOOR, LAVENDER, MINT, Prop, ROOMS, ROOM_H, ROOM_W, ROSE, SIDE, TOP, WALL_FACE, WORLD_W,
} from "./world";

/** Environment renderer: smooth vector cyber-lab, no pixel art. */

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
/** Soft dark tint used instead of pure black for contact shadows: rgba(28, 25, 38, 0.45). */
const SOFT_SHADOW = "#1C1926";

export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// ───────────────────────── floor ─────────────────────────

export function drawFloor(ctx: Ctx, i: number, t: number, coreActive: boolean) {
  const room = ROOMS[i];
  const x0 = i * ROOM_W;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, TOP, ROOM_W, ROOM_H);
  ctx.clip();

  const base = ctx.createLinearGradient(0, TOP, 0, BOTTOM);
  base.addColorStop(0, "#151925");
  base.addColorStop(1, FLOOR);
  ctx.fillStyle = base;
  ctx.fillRect(x0, TOP, ROOM_W, ROOM_H);

  // tiles with soft bevel
  const T = 80;
  for (let ty = TOP; ty < BOTTOM; ty += T) {
    for (let tx = x0; tx < x0 + ROOM_W; tx += T) {
      ctx.beginPath();
      ctx.roundRect(tx + 2, ty + 2, T - 4, T - 4, 10);
      ctx.fillStyle = "rgba(255,255,255,0.012)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.035)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // reflection of the neon strip on the glossy floor
  const refl = ctx.createLinearGradient(0, TOP, 0, TOP + 120);
  refl.addColorStop(0, alpha(room.accent, 0.14));
  refl.addColorStop(1, alpha(room.accent, 0));
  ctx.fillStyle = refl;
  ctx.fillRect(x0, TOP, ROOM_W, 120);

  // glossy diagonal sheen
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let k = 0; k < 3; k++) {
    const sx = x0 + 120 + k * 330;
    const g = ctx.createLinearGradient(sx, TOP, sx + 160, BOTTOM);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.025)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx, TOP);
    ctx.lineTo(sx + 90, TOP);
    ctx.lineTo(sx + 260, BOTTOM);
    ctx.lineTo(sx + 170, BOTTOM);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // ambient pools of light
  glow(ctx, room.terminalX, TOP + 60, 220, room.accent, 0.1);
  glow(ctx, x0 + 260, BOTTOM - 120, 260, room.accent2, 0.05);

  // room-specific floor decor
  if (i === 0) {
    // round lavender rug under the reading table
    ctx.save();
    ctx.translate(x0 + 340, TOP + 318);
    ctx.scale(1, 0.42);
    glow(ctx, 0, 0, 200, LAVENDER, 0.12);
    ctx.strokeStyle = alpha(LAVENDER, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = alpha(LAVENDER, 0.15);
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  if (i === 1) {
    // glowing cable traces with travelling pulses
    const paths: [number, number, number, number, number, number, number, number][] = [
      [x0 + 260, TOP + 200, x0 + 420, TOP + 330, x0 + 560, TOP + 120, room.terminalX, TOP + 50],
      [x0 + 700, BOTTOM - 80, x0 + 760, TOP + 360, x0 + 650, TOP + 200, room.terminalX, TOP + 50],
      [x0 + 20, TOP + 265, x0 + 300, TOP + 280, x0 + 600, TOP + 300, x0 + ROOM_W - 20, TOP + 265],
    ];
    paths.forEach((pp, k) => {
      ctx.strokeStyle = alpha(MINT, 0.14);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pp[0], pp[1]);
      ctx.bezierCurveTo(pp[2], pp[3], pp[4], pp[5], pp[6], pp[7]);
      ctx.stroke();
      const u = (t * 0.35 + k * 0.33) % 1;
      const bx = bez(pp[0], pp[2], pp[4], pp[6], u);
      const by = bez(pp[1], pp[3], pp[5], pp[7], u);
      glow(ctx, bx, by, 18, MINT, 0.55);
    });
  }
  if (i === 2) {
    // concentric platform around the core
    ctx.save();
    ctx.translate(x0 + 440, TOP + 318);
    ctx.scale(1, 0.45);
    const c = coreActive ? MINT : LAVENDER;
    glow(ctx, 0, 0, 260, c, coreActive ? 0.24 : 0.12);
    [210, 170, 130].forEach((r, k) => {
      ctx.strokeStyle = alpha(k % 2 ? LAVENDER : MINT, 0.3);
      ctx.lineWidth = 2;
      ctx.setLineDash(k === 1 ? [14, 12] : []);
      ctx.lineDashOffset = -t * 30 * (k % 2 ? -1 : 1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore();
}

function bez(a: number, b: number, c: number, d: number, u: number) {
  const m = 1 - u;
  return m * m * m * a + 3 * m * m * u * b + 3 * m * u * u * c + u * u * u * d;
}

// ───────────────────────── back wall ─────────────────────────

export function drawBackWall(ctx: Ctx, i: number, t: number, font: string, solved: boolean[]) {
  const room = ROOMS[i];
  const x0 = i * ROOM_W;
  const y0 = TOP - WALL_FACE;

  const g = ctx.createLinearGradient(0, y0, 0, TOP);
  g.addColorStop(0, "#1A1F2C");
  g.addColorStop(1, "#10131B");
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, ROOM_W, WALL_FACE);
  // wall top cap
  ctx.fillStyle = "#232838";
  ctx.fillRect(x0, y0 - 10, ROOM_W, 10);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(x0, y0 - 10, ROOM_W, 1);

  // panel seams
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;
  for (let sx = x0 + 120; sx < x0 + ROOM_W; sx += 120) {
    ctx.beginPath();
    ctx.moveTo(sx, y0 + 6);
    ctx.lineTo(sx, TOP - 8);
    ctx.stroke();
  }

  // neon strip at the base of the wall
  ctx.save();
  ctx.shadowColor = room.accent;
  ctx.shadowBlur = 14;
  rr(ctx, x0 + 14, TOP - 5, ROOM_W - 28, 3, 1.5, alpha(room.accent, 0.9));
  ctx.restore();

  // room sign plate
  const label = `${room.code} — ${room.name.toUpperCase()}`;
  ctx.font = `600 11px ${font}`;
  const w = ctx.measureText(label).width + 34;
  const sx = i === 0 ? x0 + 490 : i === 1 ? x0 + 440 : x0 + 470;
  rr(ctx, sx - w / 2, y0 + 14, w, 24, 12, "rgba(10,12,18,0.7)");
  ctx.strokeStyle = alpha(room.accent, 0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(sx - w / 2, y0 + 14, w, 24, 12);
  ctx.stroke();
  ctx.fillStyle = room.accent;
  ctx.beginPath();
  ctx.arc(sx - w / 2 + 13, y0 + 26, 3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#E7E9F0";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(label, sx - w / 2 + 22, y0 + 26.5);

  if (i === 0) drawShelves(ctx, x0, y0, t);
  if (i === 1) drawWallLights(ctx, x0, y0, t);
  if (i === 2) drawBigScreen(ctx, x0, y0, t, font, solved);
}

function drawShelves(ctx: Ctx, x0: number, y0: number, t: number) {
  const palette = ["#C4B5FD", "#A78BFA", "#86EFAC", "#FDA4AF", "#F5E6C8", "#7DD3FC", "#8B7FD1"];
  [x0 + 40, x0 + 210].forEach((sx, si) => {
    rr(ctx, sx, y0 + 6, 150, WALL_FACE - 12, 8, "#141824");
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(sx, y0 + 6, 150, WALL_FACE - 12, 8);
    ctx.stroke();
    [y0 + 31, y0 + 56].forEach((shelfY, row) => {
      let bx = sx + 10;
      let k = 0;
      while (bx < sx + 140) {
        const bw = 7 + ((k * 7 + si * 3 + row * 5) % 5);
        const bh = 16 + ((k * 5 + row * 3) % 6);
        if (bx + bw > sx + 140) break;
        rr(ctx, bx, shelfY - bh, bw, bh, [2.5, 2.5, 1, 1], alpha(palette[(k + si * 2 + row) % palette.length], 0.82));
        if ((k + row) % 4 === 0) {
          const a = 0.5 + 0.5 * Math.sin(t * 2 + k);
          ctx.fillStyle = `rgba(255,255,255,${0.35 * a})`;
          ctx.beginPath();
          ctx.arc(bx + bw / 2, shelfY - bh + 4, 1.4, 0, TAU);
          ctx.fill();
        }
        bx += bw + 3;
        k++;
      }
      rr(ctx, sx + 6, shelfY, 138, 3, 1.5, "#2A3042");
    });
  });
}

function drawWallLights(ctx: Ctx, x0: number, y0: number, t: number) {
  for (let k = 0; k < 6; k++) {
    const lx = x0 + 60 + k * 54;
    const a = 0.35 + 0.35 * Math.sin(t * 3 + k * 0.9);
    rr(ctx, lx, y0 + 12, 6, WALL_FACE - 26, 3, alpha(MINT, a));
  }
  for (let k = 0; k < 3; k++) {
    const lx = x0 + 820 + k * 34;
    rr(ctx, lx, y0 + 14, 20, WALL_FACE - 30, 5, "#141824");
    for (let d = 0; d < 4; d++) {
      const on = Math.sin(t * 4 + k * 2 + d * 1.3) > 0;
      ctx.fillStyle = on ? MINT : "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.arc(lx + 10, y0 + 22 + d * 9, 2, 0, TAU);
      ctx.fill();
    }
  }
}

function drawBigScreen(ctx: Ctx, x0: number, y0: number, t: number, font: string, solved: boolean[]) {
  const sx = x0 + 60;
  const w = 300;
  rr(ctx, sx, y0 + 8, w, WALL_FACE - 16, 8, "#0C0F16");
  const g = ctx.createLinearGradient(sx, 0, sx + w, 0);
  g.addColorStop(0, alpha(MINT, 0.12));
  g.addColorStop(1, alpha(LAVENDER, 0.12));
  rr(ctx, sx + 4, y0 + 12, w - 8, WALL_FACE - 24, 6, g);
  ctx.font = `600 10px ${font}`;
  ctx.fillStyle = "rgba(231,233,240,0.75)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("SYSTEM LOCKS", sx + 16, y0 + 26);
  for (let k = 0; k < 3; k++) {
    const on = solved[k];
    rr(ctx, sx + 16 + k * 90, y0 + 38, 80, 10, 5, on ? alpha(MINT, 0.9) : "rgba(255,255,255,0.08)");
  }
  // waveform
  ctx.strokeStyle = alpha(LAVENDER, 0.7);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let k = 0; k <= 60; k++) {
    const wx = sx + 160 + k * 2;
    const wy = y0 + 25 + Math.sin(k * 0.5 + t * 4) * 4 * Math.sin(k * 0.1 + t);
    if (k === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.stroke();
}

// ───────────────────────── terminal ─────────────────────────

export function drawTerminal(ctx: Ctx, i: number, t: number, solved: boolean, near: boolean, font: string) {
  const room = ROOMS[i];
  const x = room.terminalX;
  const color = solved ? MINT : room.accent;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);

  glow(ctx, x, TOP + 42, near ? 120 : 90, color, near ? 0.3 : 0.18);

  // body
  const bg = ctx.createLinearGradient(0, TOP - 40, 0, TOP + 40);
  bg.addColorStop(0, "#232A3A");
  bg.addColorStop(1, "#141824");
  rr(ctx, x - 40, TOP - 44, 80, 82, 12, bg);
  ctx.strokeStyle = alpha(color, near ? 0.8 : 0.4);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - 40, TOP - 44, 80, 82, 12);
  ctx.stroke();

  // screen
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  rr(ctx, x - 31, TOP - 36, 62, 40, 7, alpha(color, 0.2));
  ctx.restore();
  rr(ctx, x - 31, TOP - 36, 62, 40, 7, "rgba(8,10,16,0.55)");

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x - 31, TOP - 36, 62, 40, 7);
  ctx.clip();
  if (solved) {
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 9, TOP - 16);
    ctx.lineTo(x - 2, TOP - 9);
    ctx.lineTo(x + 11, TOP - 23);
    ctx.stroke();
  } else {
    for (let k = 0; k < 4; k++) {
      const lw = 14 + ((k * 13 + Math.floor(t * 2)) % 26);
      rr(ctx, x - 24, TOP - 30 + k * 8, lw, 3.5, 1.75, alpha(color, 0.7));
    }
    // padlock
    ctx.strokeStyle = alpha(color, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 16, TOP - 21, 4.5, Math.PI, 0);
    ctx.stroke();
    rr(ctx, x + 10, TOP - 21, 12, 9, 2.5, alpha(color, 0.95));
    // scanline
    const sy = TOP - 36 + ((t * 30) % 40);
    ctx.fillStyle = alpha(color, 0.15);
    ctx.fillRect(x - 31, sy, 62, 3);
  }
  ctx.restore();

  // keyboard ledge
  rr(ctx, x - 36, TOP + 10, 72, 18, 7, "#2A3144");
  for (let k = 0; k < 6; k++) rr(ctx, x - 29 + k * 10, TOP + 15, 7, 4, 1.5, "rgba(255,255,255,0.12)");
  rr(ctx, x - 20, TOP + 21, 40, 3.5, 1.75, "rgba(255,255,255,0.1)");

  // floating hologram
  if (!solved) {
    const hy = TOP - 62 + Math.sin(t * 2) * 4;
    ctx.save();
    ctx.translate(x, hy);
    ctx.rotate(t * 0.8);
    ctx.strokeStyle = alpha(color, 0.5 + 0.4 * pulse);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU - Math.PI / 2;
      const px = Math.cos(a) * 9;
      const py = Math.sin(a) * 9;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = alpha(color, 0.9);
    ctx.font = `700 9px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, hy + 1);
  }
}

export function drawPrompt(ctx: Ctx, x: number, y: number, t: number, font: string, label: string, color: string) {
  const fy = y + Math.sin(t * 4) * 2;
  ctx.font = `600 13px ${font}`;
  const tw = ctx.measureText(label).width;
  const w = tw + 52;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 18;
  rr(ctx, x - w / 2, fy - 17, w, 34, 17, "rgba(14,17,25,0.92)");
  ctx.restore();
  ctx.strokeStyle = alpha(color, 0.6);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, fy - 17, w, 34, 17);
  ctx.stroke();
  rr(ctx, x - w / 2 + 7, fy - 11, 24, 22, 7, color);
  ctx.fillStyle = "#0B0D13";
  ctx.font = `700 12px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("E", x - w / 2 + 19, fy + 0.5);
  ctx.fillStyle = "#EEF0F5";
  ctx.font = `600 13px ${font}`;
  ctx.textAlign = "left";
  ctx.fillText(label, x - w / 2 + 39, fy + 0.5);
}

// ───────────────────────── props ─────────────────────────

export function drawProp(ctx: Ctx, pr: Prop, t: number, coreActive: boolean) {
  const { x, y } = pr;
  switch (pr.kind) {
    case "table": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.32);
      glow(ctx, 0, 0, 120, SOFT_SHADOW, 0.45);
      ctx.restore();
      rr(ctx, x - 70, y - 40, 10, 34, 4, "#1A1F2C");
      rr(ctx, x + 60, y - 40, 10, 34, 4, "#1A1F2C");
      ctx.beginPath();
      ctx.ellipse(x, y - 44, 92, 26, 0, 0, TAU);
      ctx.fillStyle = "#232A3B";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y - 48, 92, 26, 0, 0, TAU);
      const tg = ctx.createLinearGradient(0, y - 74, 0, y - 22);
      tg.addColorStop(0, "#343C52");
      tg.addColorStop(1, "#262C3D");
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = alpha(LAVENDER, 0.4);
      ctx.lineWidth = 1;
      ctx.stroke();
      // books & papers
      rr(ctx, x - 50, y - 58, 34, 22, 3, "#F2EEF8");
      rr(ctx, x - 46, y - 62, 34, 22, 3, "#FFFFFF");
      rr(ctx, x + 18, y - 56, 30, 9, 3, "#C4B5FD");
      rr(ctx, x + 20, y - 64, 26, 8, 3, "#86EFAC");
      // hologram book
      const hy = y - 100 + Math.sin(t * 1.6) * 5;
      glow(ctx, x, hy, 46, LAVENDER, 0.3);
      ctx.save();
      ctx.translate(x, hy);
      ctx.strokeStyle = alpha(LAVENDER, 0.9);
      ctx.lineWidth = 1.5;
      const open = 0.55 + 0.15 * Math.sin(t * 2);
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(-10, 4 - 8 * open, -22, 6);
      ctx.lineTo(-22, -8);
      ctx.quadraticCurveTo(-10, -12 - 8 * open, 0, -6);
      ctx.quadraticCurveTo(10, -12 - 8 * open, 22, -8);
      ctx.lineTo(22, 6);
      ctx.quadraticCurveTo(10, 4 - 8 * open, 0, 8);
      ctx.closePath();
      ctx.fillStyle = alpha(LAVENDER, 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "plant": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.32);
      glow(ctx, 0, 0, 34, SOFT_SHADOW, 0.45);
      ctx.restore();
      const pg = ctx.createLinearGradient(0, y - 34, 0, y);
      pg.addColorStop(0, "#EDEAF5");
      pg.addColorStop(1, "#BDB7CF");
      rr(ctx, x - 17, y - 32, 34, 30, [6, 6, 12, 12], pg);
      rr(ctx, x - 19, y - 35, 38, 7, 3.5, "#F7F5FB");
      const sway = Math.sin(t * 1.2 + (pr.seed ?? 0)) * 0.06;
      const leaves: [number, number, number][] = [
        [-0.9, 26, 9], [-0.45, 32, 10], [0, 36, 10], [0.45, 31, 10], [0.9, 25, 9], [-0.2, 22, 7], [0.25, 21, 7],
      ];
      leaves.forEach(([a, len, wd], k) => {
        ctx.save();
        ctx.translate(x, y - 34);
        ctx.rotate(a + sway);
        const lg = ctx.createLinearGradient(0, 0, 0, -len);
        lg.addColorStop(0, "#1F7A49");
        lg.addColorStop(1, k % 2 ? "#4ADE80" : "#34C26E");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(wd, -len * 0.5, 0, -len);
        ctx.quadraticCurveTo(-wd, -len * 0.5, 0, 0);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case "crates": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.3);
      glow(ctx, 0, 0, 70, SOFT_SHADOW, 0.455);
      ctx.restore();
      const box = (bx: number, by: number, w: number, h: number, accent: string) => {
        rr(ctx, bx, by, w, h, 8, "#222839");
        rr(ctx, bx, by, w, 10, [8, 8, 2, 2], "#2D3448");
        rr(ctx, bx + 8, by + 18, w - 16, 4, 2, alpha(accent, 0.7));
      };
      box(x - 46, y - 40, 52, 40, LAVENDER);
      box(x + 2, y - 34, 42, 34, MINT);
      box(x - 34, y - 72, 42, 32, LAVENDER);
      break;
    }
    case "lamp": {
      glow(ctx, x, y - 50, 70, LAVENDER, 0.18);
      rr(ctx, x - 12, y - 6, 24, 8, 4, "#2A3144");
      rr(ctx, x - 2, y - 52, 4, 48, 2, "#3A4258");
      ctx.beginPath();
      ctx.ellipse(x, y - 58, 16, 9, 0, 0, TAU);
      ctx.fillStyle = "#F3EEFF";
      ctx.fill();
      break;
    }
    case "rack": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.3);
      glow(ctx, 0, 0, 52, SOFT_SHADOW, 0.45);
      ctx.restore();
      const w = 64;
      const h = 108;
      const rg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      rg.addColorStop(0, "#1C2130");
      rg.addColorStop(1, "#131722");
      rr(ctx, x - w / 2, y - h, w, h, 10, rg);
      rr(ctx, x - w / 2, y - h, w, 14, [10, 10, 3, 3], "#2A3144");
      for (let row = 0; row < 6; row++) {
        const ry = y - h + 22 + row * 13;
        rr(ctx, x - w / 2 + 7, ry, w - 14, 9, 3, "#0D1017");
        for (let d = 0; d < 4; d++) {
          const s = Math.sin(t * (3 + d) + row * 1.7 + (pr.seed ?? 0) * 2.1 + d);
          const col = s > 0.6 ? (d === 3 && row % 3 === 0 ? ROSE : MINT) : s > 0 ? LAVENDER : "rgba(255,255,255,0.12)";
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x - w / 2 + 14 + d * 7, ry + 4.5, 1.8, 0, TAU);
          ctx.fill();
        }
        rr(ctx, x + 6, ry + 3, 16, 3, 1.5, "rgba(255,255,255,0.08)");
      }
      ctx.strokeStyle = alpha(MINT, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h, w, h, 10);
      ctx.stroke();
      break;
    }
    case "console": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.3);
      glow(ctx, 0, 0, 70, SOFT_SHADOW, 0.455);
      ctx.restore();
      rr(ctx, x - 44, y - 34, 88, 34, 10, "#1D2333");
      rr(ctx, x - 40, y - 54, 80, 26, 8, "#262D40");
      const c = pr.seed ? LAVENDER : MINT;
      rr(ctx, x - 34, y - 50, 68, 18, 5, alpha(c, 0.25));
      for (let k = 0; k < 5; k++) {
        const hgt = 4 + 8 * Math.abs(Math.sin(t * 2 + k));
        rr(ctx, x - 28 + k * 12, y - 34 - hgt, 6, hgt, 2, alpha(c, 0.85));
      }
      break;
    }
    case "core": {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.32);
      glow(ctx, 0, 0, 110, SOFT_SHADOW, 0.45);
      ctx.restore();
      const c1 = coreActive ? MINT : LAVENDER;
      // pedestal
      const pg = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
      pg.addColorStop(0, "#1C2130");
      pg.addColorStop(0.5, "#2A3248");
      pg.addColorStop(1, "#151925");
      ctx.beginPath();
      ctx.ellipse(x, y - 14, 84, 22, 0, 0, TAU);
      ctx.fillStyle = "#151925";
      ctx.fill();
      rr(ctx, x - 84, y - 50, 168, 36, 0, pg);
      ctx.beginPath();
      ctx.ellipse(x, y - 50, 84, 22, 0, 0, TAU);
      ctx.fillStyle = "#2E3650";
      ctx.fill();
      ctx.strokeStyle = alpha(c1, 0.6);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // beam
      const beamA = coreActive ? 0.35 : 0.12;
      const bg = ctx.createLinearGradient(0, y - 200, 0, y - 50);
      bg.addColorStop(0, alpha(c1, 0));
      bg.addColorStop(1, alpha(c1, beamA));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x - 50, y - 50);
      ctx.lineTo(x - 26, y - 210);
      ctx.lineTo(x + 26, y - 210);
      ctx.lineTo(x + 50, y - 50);
      ctx.closePath();
      ctx.fill();
      // orb + rings
      const oy = y - 118 + Math.sin(t * 1.5) * 6;
      glow(ctx, x, oy, coreActive ? 120 : 80, c1, coreActive ? 0.5 : 0.3);
      const og = ctx.createRadialGradient(x - 8, oy - 8, 2, x, oy, 26);
      og.addColorStop(0, "#FFFFFF");
      og.addColorStop(0.35, coreActive ? "#BBF7D0" : "#DDD6FE");
      og.addColorStop(1, c1);
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(x, oy, 22, 0, TAU);
      ctx.fill();
      const speed = coreActive ? 2.4 : 0.8;
      [[46, 14, MINT, 1], [56, 18, LAVENDER, -1]].forEach(([rx, ry, col, dir], k) => {
        ctx.save();
        ctx.translate(x, oy);
        ctx.rotate((k ? -0.35 : 0.3) + Math.sin(t * 0.5) * 0.1);
        ctx.strokeStyle = alpha(col as string, 0.85);
        ctx.lineWidth = 2;
        const a0 = t * speed * (dir as number);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx as number, ry as number, 0, a0, a0 + Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }
  }
}

// ───────────────────────── walls & doors ─────────────────────────

export function drawDividerSegment(ctx: Ctx, i: number, upper: boolean) {
  const dx = (i + 1) * ROOM_W;
  const y0 = upper ? TOP - WALL_FACE - 10 : DOOR_Y1;
  const y1 = upper ? DOOR_Y0 : BOTTOM;
  slab(ctx, dx - SIDE / 2, y0, SIDE, y1 - y0);
}

function slab(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rr(ctx, x, y, w, h, 6, "#1E2332");
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 4, "#262C3E");
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(x + 3, y + 3, 1, h - 6);
}

export function drawDoor(ctx: Ctx, i: number, open: number, t: number, clock: number) {
  const dx = (i + 1) * ROOM_W;
  const h = DOOR_Y1 - DOOR_Y0;
  const half = h / 2;
  const slide = half * easeInOut(open);
  const locked = clock < 0;
  const color = locked ? ROSE : MINT;

  // unlock sequence: expanding rings + bright flash, fading as the door opens
  if (clock >= 0 && clock < 1.8) {
    const u = clock / 1.8;
    glow(ctx, dx, DOOR_Y0 + half, 90 + 120 * u, MINT, 0.55 * (1 - u));
    ctx.save();
    ctx.translate(dx, DOOR_Y0 + half);
    ctx.scale(0.55, 1);
    for (let k = 0; k < 3; k++) {
      const r = ((clock * 140 + k * 40) % 160) + 10;
      ctx.strokeStyle = alpha(MINT, Math.max(0, 0.7 * (1 - r / 170) * (1 - u)));
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  // floor glow through the doorway
  glow(ctx, dx, DOOR_Y0 + half, 110, color, locked ? 0.12 : 0.22 * open);

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx - SIDE / 2 - 2, DOOR_Y0, SIDE + 4, h);
  ctx.clip();
  const panel = (py: number) => {
    const g = ctx.createLinearGradient(dx - 12, 0, dx + 12, 0);
    g.addColorStop(0, "#2B3248");
    g.addColorStop(1, "#1C2131");
    rr(ctx, dx - 10, py, 20, half, 5, g);
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    rr(ctx, dx - 1.5, py + 8, 3, half - 16, 1.5, alpha(color, 0.9));
    ctx.restore();
  };
  panel(DOOR_Y0 - slide);
  panel(DOOR_Y0 + half + slide);
  ctx.restore();

  // status light above the door
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = alpha(color, locked ? pulse : 1);
  ctx.beginPath();
  ctx.arc(dx, DOOR_Y0 - 12, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawOuterWalls(ctx: Ctx) {
  slab(ctx, -SIDE, TOP - WALL_FACE - 10, SIDE, BOTTOM - TOP + WALL_FACE + 10);
  slab(ctx, WORLD_W, TOP - WALL_FACE - 10, SIDE, BOTTOM - TOP + WALL_FACE + 10);
}

export function drawFrontWall(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, BOTTOM, 0, BOTTOM + 24);
  g.addColorStop(0, "#262C3E");
  g.addColorStop(1, "#171B27");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-SIDE, BOTTOM, WORLD_W + SIDE * 2, 22, [0, 0, 8, 8]);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(-SIDE, BOTTOM, WORLD_W + SIDE * 2, 1);
}

export function easeInOut(u: number) {
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
}
