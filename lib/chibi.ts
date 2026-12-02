import type { Character } from "./characters";

/**
 * Parametric chibi renderer.
 * Local space: origin = feet, character is ~63 units tall, 3/4 view facing +x.
 * Everything is drawn with arcs, ellipses, roundRects and bezier curves.
 */

type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

export interface ChibiPose {
  x: number;
  y: number;
  scale: number;
  facing?: 1 | -1;
  walk?: number;
  moving?: boolean;
  t?: number;
  blink?: boolean;
  shadow?: boolean;
  /** 0..1 mouth openness for a talking animation */
  talk?: number;
  /** near eye closes in a happy wink */
  wink?: boolean;
  /** Miss Aidana holds her MacBook open (hint pose) */
  laptopOpen?: boolean;
  /** small laptop / hand gesture rotation (radians) */
  gesture?: number;
}

const TAU = Math.PI * 2;
const BLUSH = "rgba(251, 113, 133, 0.45)";
const INK = "#24171F";

// ───────────────────────── helpers ─────────────────────────

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: Fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: Fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function vgrad(ctx: Ctx, y0: number, y1: number, a: string, b: string) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

/** A smooth tapered hair strand / curtain hanging on one side of the head. */
function strand(
  ctx: Ctx,
  side: number,
  top: number,
  bottom: number,
  inner: number,
  outer: number,
  wave = 0,
  freq = 1,
  phase = 0,
  point = 0.75,
) {
  const N = 40;
  const outerPts: [number, number][] = [];
  const innerPts: [number, number][] = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const y = top + (bottom - top) * t;
    const w = Math.sin(t * TAU * freq + phase) * wave * Math.min(1, t * 3);
    const taper = t > 0.68 ? Math.pow((t - 0.68) / 0.32, 1.5) * point : 0;
    let xo = outer + w;
    let xi = inner + w * 0.85;
    const mid = (xo + xi) / 2;
    xo += (mid - xo) * taper;
    xi += (mid - xi) * taper;
    outerPts.push([side * xo, y]);
    innerPts.push([side * xi, y]);
  }
  ctx.beginPath();
  ctx.moveTo(innerPts[0][0], innerPts[0][1]);
  for (const p of outerPts) ctx.lineTo(p[0], p[1]);
  for (let k = innerPts.length - 1; k >= 0; k--) ctx.lineTo(innerPts[k][0], innerPts[k][1]);
  ctx.closePath();
  ctx.fill();
}

/** Starts the hair cap path at the left temple and ends at the right temple. */
function capPath(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-17.8, -42);
  ctx.bezierCurveTo(-19.8, -57.5, -9, -62.6, 0.5, -62.5);
  ctx.bezierCurveTo(10.5, -62.4, 19.8, -57, 17.8, -42);
}

// ───────────────────────── main ─────────────────────────

export function drawChibi(ctx: Ctx, c: Character, pose: ChibiPose) {
  const {
    x, y, scale, facing = 1, walk = 0, moving = false, t = 0, blink = false, shadow = true,
    talk = 0, wink = false, laptopOpen = false, gesture = 0,
  } = pose;

  ctx.save();
  ctx.translate(x, y);

  if (shadow) {
    ctx.save();
    ctx.scale(1, 0.32);
    // soft, blurred oval drop shadow under the feet
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 16 * scale);
    g.addColorStop(0, "rgba(0, 0, 0, 0.35)");
    g.addColorStop(0.5, "rgba(0, 0, 0, 0.26)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 16 * scale, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const swing = moving ? Math.sin(walk) : 0;
  const bob = moving ? -Math.abs(Math.cos(walk)) * 1.6 : Math.sin(t * 2.4) * 0.45;

  ctx.scale(scale * facing, scale);
  ctx.translate(0, bob);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const px = 1 / scale;

  backHair(ctx, c);
  if (c.backpack) backpackBack(ctx, c);
  legs(ctx, c, swing);
  torso(ctx, c);
  if (c.backpack) backpackStraps(ctx, c);
  arms(ctx, c, swing, laptopOpen);
  if (c.macbook) {
    if (laptopOpen) macbookOpen(ctx, c, gesture, t);
    else macbook(ctx, c);
  }
  head(ctx, c);
  face(ctx, c, blink, talk, wink);
  frontHair(ctx, c);
  accessories(ctx, c, px);

  ctx.restore();
}

// ───────────────────────── hair ─────────────────────────

function backHair(ctx: Ctx, c: Character) {
  ctx.fillStyle = c.hairShade;
  const dome = (rx = 19.2, ry = 18.6) => ell(ctx, 0, -45, rx, ry, c.hairShade);
  const both = (fn: (side: number) => void) => [-1, 1].forEach(fn);

  switch (c.hairStyle) {
    case "bangs":
      dome();
      ctx.fillStyle = c.hairShade;
      both((s) => strand(ctx, s, -48, -15, 8.5, 19.8, 0.7, 1.2, 0, 0.6));
      break;
    case "wavy":
      dome(19.6, 18.8);
      ctx.fillStyle = c.hairShade;
      both((s) => strand(ctx, s, -48, -19, 9, 20.6, 1.8, 1.7, s > 0 ? 0 : 1.4, 0.55));
      break;
    case "messy":
      dome(18.4, 17.6);
      break;
    case "sleek":
      dome();
      ctx.fillStyle = c.hairShade;
      both((s) => strand(ctx, s, -48, -5, 7.5, 19.2, 0, 1, 0, 0.45));
      break;
    case "silky":
      dome(19.4, 18.8);
      ctx.fillStyle = c.hairShade;
      both((s) => strand(ctx, s, -48, -3, 8, 20.2, 0.9, 0.9, s > 0 ? 0.4 : 0, 0.5));
      break;
    case "curls": {
      dome(19.6, 18.8);
      const pts: [number, number, number][] = [
        [16, -49, 4.8], [19, -43, 4.8], [19.6, -37, 4.6], [18.6, -31.2, 4.4], [15.6, -27, 4.2], [11.4, -25.4, 3.8],
      ];
      both((s) => pts.forEach(([px, py, r]) => ell(ctx, s * px, py, r, r, c.hairShade)));
      break;
    }
  }

  // soft vertical sheen on long hair
  if (c.hairStyle === "sleek" || c.hairStyle === "silky" || c.hairStyle === "bangs") {
    ctx.save();
    ctx.strokeStyle = c.hairShine;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 0.9;
    const bottom = c.hairStyle === "bangs" ? -18 : -8;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(s * 16.5, -40);
      ctx.quadraticCurveTo(s * 18, -26, s * 16.8, bottom);
      ctx.stroke();
    });
    ctx.restore();
  }
}

function frontHair(ctx: Ctx, c: Character) {
  const g = ctx.createLinearGradient(0, -63, 0, -16);
  g.addColorStop(0, c.hair);
  g.addColorStop(0.45, c.hair);
  g.addColorStop(1, c.hairShade);
  ctx.fillStyle = g;
  const both = (fn: (side: number) => void) => [-1, 1].forEach(fn);

  switch (c.hairStyle) {
    case "bangs": {
      capPath(ctx);
      ctx.quadraticCurveTo(17.4, -50, 13.6, -45);
      ctx.quadraticCurveTo(12.6, -51, 10.2, -53.2);
      ctx.quadraticCurveTo(9, -49.5, 7, -46.6);
      ctx.quadraticCurveTo(5.8, -51.2, 4, -53.6);
      ctx.quadraticCurveTo(2.8, -49.8, 1, -47);
      ctx.quadraticCurveTo(-0.6, -51.6, -2.6, -53.6);
      ctx.quadraticCurveTo(-3.6, -49.6, -5.6, -46.6);
      ctx.quadraticCurveTo(-6.8, -51, -8.6, -53);
      ctx.quadraticCurveTo(-9.8, -49, -12.2, -45.4);
      ctx.quadraticCurveTo(-14.8, -50.5, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      both((s) => strand(ctx, s, -50, -28, 13.3, 18.4, 0.5, 1, 0, 0.95));
      break;
    }
    case "wavy": {
      capPath(ctx);
      ctx.quadraticCurveTo(17, -49.5, 13.8, -44.6);
      ctx.quadraticCurveTo(11.5, -50.5, 6, -52.6);
      ctx.quadraticCurveTo(0, -54.2, -5, -57.6);
      ctx.quadraticCurveTo(-9.5, -52, -13.4, -46.8);
      ctx.quadraticCurveTo(-15.6, -45.2, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      both((s) => strand(ctx, s, -50, -25, 13.1, 18.8, 1.3, 1.6, s > 0 ? 0 : 1.2, 0.9));
      break;
    }
    case "messy": {
      capPath(ctx);
      ctx.quadraticCurveTo(17.2, -48, 15, -46.2);
      ctx.quadraticCurveTo(14, -51, 11.6, -50.6);
      ctx.quadraticCurveTo(10.2, -48.4, 8.6, -46.6);
      ctx.quadraticCurveTo(7.2, -51.4, 5, -52.2);
      ctx.quadraticCurveTo(3.8, -48.6, 2, -47.2);
      ctx.quadraticCurveTo(0.2, -52, -2.2, -52.2);
      ctx.quadraticCurveTo(-3.2, -49, -5.2, -47.4);
      ctx.quadraticCurveTo(-6.6, -51.6, -8.6, -52);
      ctx.quadraticCurveTo(-10, -48.6, -12.2, -46.4);
      ctx.quadraticCurveTo(-14, -50, -15.6, -47.2);
      ctx.quadraticCurveTo(-17, -45, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      // tufts sticking out on top
      const tuft = (x: number, y: number, w: number, h: number, lean: number) => {
        ctx.beginPath();
        ctx.moveTo(x - w, y + 2.5);
        ctx.quadraticCurveTo(x + lean * 0.3, y - h * 0.5, x + lean, y - h);
        ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.2, x + w, y + 2.5);
        ctx.closePath();
        ctx.fill();
      };
      ctx.fillStyle = c.hair;
      tuft(-7, -60.5, 3.6, 4.6, -3.2);
      tuft(1, -61.6, 3.6, 5.2, 2);
      tuft(8.6, -59.6, 3.2, 4.4, 4.2);
      ctx.fillStyle = g;
      both((s) => strand(ctx, s, -48, -37.5, 14.6, 17.8, 0, 1, 0, 1));
      break;
    }
    case "sleek": {
      capPath(ctx);
      ctx.quadraticCurveTo(13.5, -52.5, 1, -58.4);
      ctx.quadraticCurveTo(-11.5, -52.5, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      both((s) => strand(ctx, s, -52, -19, 12.8, 18.3, 0, 1, 0, 0.7));
      // crisp sheen lines on the curtains
      ctx.save();
      ctx.strokeStyle = c.hairShine;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.7;
      both((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 15.6, -47);
        ctx.lineTo(s * 15.8, -24);
        ctx.stroke();
      });
      ctx.restore();
      break;
    }
    case "silky": {
      capPath(ctx);
      ctx.quadraticCurveTo(17.2, -50, 13.2, -46.6);
      ctx.quadraticCurveTo(6.5, -49, -1, -53.6);
      ctx.quadraticCurveTo(-6, -56.8, -9.2, -58.2);
      ctx.quadraticCurveTo(-14.2, -54, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      both((s) => strand(ctx, s, -52, -15, 12.9, 18.7, 0.5, 0.8, 0, 0.8));
      break;
    }
    case "curls": {
      capPath(ctx);
      ctx.quadraticCurveTo(14, -50.5, 0, -51.6);
      ctx.quadraticCurveTo(-14, -50.5, -17.8, -42);
      ctx.closePath();
      ctx.fill();
      const curl = (x: number, y: number, r: number) => {
        ell(ctx, x, y, r, r, c.hair);
        ctx.save();
        ctx.strokeStyle = c.hairShine;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.6, Math.PI * 1.1, Math.PI * 1.6);
        ctx.stroke();
        ctx.restore();
      };
      [[-13.2, -48.6], [-8.8, -50.3], [-4.3, -50.9], [0.3, -51.1], [4.9, -50.7], [9.4, -49.9], [13.6, -48.2]].forEach(
        ([x, y]) => curl(x, y, 3.4),
      );
      both((s) => [[16.6, -45], [17.6, -40.4], [16.6, -35.8], [17.4, -31.2]].forEach(([x, y]) => curl(s * x, y, 3.1)));
      break;
    }
  }

  // anime "angel ring" highlight
  ctx.save();
  ctx.strokeStyle = c.hairShine;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(1.5, -55.4, 10.6, 3.4, -0.06, Math.PI * 1.04, Math.PI * 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(1.5, -55.4, 10.6, 3.4, -0.06, Math.PI * 1.7, Math.PI * 1.84);
  ctx.stroke();
  ctx.restore();
}

// ───────────────────────── body ─────────────────────────

function shoe(ctx: Ctx, c: Character) {
  if (c.pants === "skirt") {
    ell(ctx, 0.9, -1.5, 2.6, 1.5, c.shoes);
    return;
  }
  rr(ctx, -2.7, -3.4, 6.6, 3.4, [1.6, 2.3, 1.4, 1.4], c.shoes);
  if (c.sole) rr(ctx, -2.7, -1.2, 6.6, 1.2, [0, 0, 1.2, 1.2], c.sole);
}

function legs(ctx: Ctx, c: Character, swing: number) {
  const s = swing * 1.9;
  const xs = [-3.5 + s, 3.5 - s];
  xs.forEach((lx, idx) => {
    const far = idx === 0;
    const lift = Math.max(0, far ? swing : -swing) * 0.9;
    const col = far ? c.bottomShade : c.bottom;
    ctx.save();
    ctx.translate(lx, -lift);
    shoe(ctx, c);
    switch (c.pants) {
      case "skirt":
        rr(ctx, -1.5, -10, 3, 8.4, 1.5, far ? c.skinShade : c.skin);
        break;
      case "flare":
        ctx.beginPath();
        ctx.moveTo(-2.5, -14.5);
        ctx.lineTo(2.5, -14.5);
        ctx.bezierCurveTo(2.6, -8, 3.3, -5.5, 4.1, -2.2);
        ctx.lineTo(-4.1, -2.2);
        ctx.bezierCurveTo(-3.3, -5.5, -2.6, -8, -2.5, -14.5);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(1.4, -13);
        ctx.quadraticCurveTo(1.8, -7, 2.8, -3);
        ctx.stroke();
        break;
      case "loose":
        rr(ctx, -3.3, -14.5, 6.6, 12.6, [2, 2, 2.4, 2.4], col);
        break;
      case "cargo":
        rr(ctx, -3.1, -14.5, 6.2, 12.4, 2.2, col);
        rr(ctx, 1.3, -10.6, 2.2, 3.6, 0.8, c.bottomShade);
        break;
      case "slacks":
        rr(ctx, -2.7, -14.5, 5.4, 12.4, 2, col);
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(0.6, -13);
        ctx.lineTo(0.6, -3);
        ctx.stroke();
        break;
      default:
        rr(ctx, -2.7, -14.5, 5.4, 12.4, 2.2, col);
    }
    ctx.restore();
  });
}

function torso(ctx: Ctx, c: Character) {
  const body = (x: number, y: number, w: number, h: number, r: number[]) =>
    rr(ctx, x, y, w, h, r, vgrad(ctx, y, y + h, c.top, c.topShade));

  switch (c.outfit) {
    case "teacher": {
      // navy pencil skirt
      ctx.beginPath();
      ctx.moveTo(-8.6, -16.6);
      ctx.lineTo(8.6, -16.6);
      ctx.lineTo(7.4, -8.2);
      ctx.quadraticCurveTo(0, -7.3, -7.4, -8.2);
      ctx.closePath();
      ctx.fillStyle = vgrad(ctx, -16.6, -8, c.bottom, c.bottomShade);
      ctx.fill();
      // blouse
      body(-9.2, -28.6, 18.4, 13.6, [6, 6, 3.5, 3.5]);
      rr(ctx, -8.6, -16.4, 17.2, 1.1, 0.55, "rgba(0,0,0,0.12)");
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(-4.8, -28.4);
      ctx.lineTo(-0.3, -24.4);
      ctx.lineTo(-1.3, -28.7);
      ctx.closePath();
      ctx.moveTo(4.8, -28.4);
      ctx.lineTo(0.3, -24.4);
      ctx.lineTo(1.3, -28.7);
      ctx.closePath();
      ctx.fill();
      [-23.2, -20.4, -17.8].forEach((by) => ell(ctx, 0, by, 0.55, 0.55, c.topDetail));
      break;
    }
    case "rashguard": {
      body(-9.4, -28.6, 18.8, 16.6, [6, 6, 3, 3]);
      ctx.save();
      ctx.strokeStyle = c.topDetail;
      ctx.lineWidth = 0.45;
      ctx.setLineDash([1.1, 0.9]);
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 3.4, -28.2);
        ctx.quadraticCurveTo(s * 6.5, -25, s * 8.6, -21.5);
        ctx.moveTo(s * 7.6, -20);
        ctx.lineTo(s * 7.4, -13);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(-6, -15.2);
      ctx.lineTo(6, -15.2);
      ctx.stroke();
      ctx.restore();
      ell(ctx, 0, -28.2, 3.8, 1.2, c.topShade);
      break;
    }
    case "hoodie": {
      ell(ctx, 0, -27.6, 9.8, 4.2, c.topShade);
      body(-11.8, -28.8, 23.6, 18.2, [7.5, 7.5, 4.5, 4.5]);
      ell(ctx, 0, -27.4, 7.2, 2.6, c.topDetail);
      rr(ctx, -6.2, -19.6, 12.4, 6.2, [2.8, 2.8, 1.8, 1.8], c.topDetail);
      ctx.strokeStyle = "#D7D8DD";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(-2, -26);
      ctx.lineTo(-2.4, -20.8);
      ctx.moveTo(2, -26);
      ctx.lineTo(2.5, -21.4);
      ctx.stroke();
      ell(ctx, -2.4, -20.5, 0.45, 0.7, "#9A9BA3");
      ell(ctx, 2.5, -21.1, 0.45, 0.7, "#9A9BA3");
      rr(ctx, -11.8, -12.4, 23.6, 1.8, 0.9, c.topShade);
      break;
    }
    case "sweater": {
      body(-12, -28.8, 24, 18, [7.5, 7.5, 4.5, 4.5]);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-12, -28.8, 24, 18, [7.5, 7.5, 4.5, 4.5]);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 0.5;
      for (let kx = -10.8; kx < 12; kx += 2.2) {
        ctx.beginPath();
        ctx.moveTo(kx, -27);
        ctx.lineTo(kx, -12);
        ctx.stroke();
      }
      ctx.restore();
      rr(ctx, -12, -13.2, 24, 2.4, 1.2, c.topShade);
      ell(ctx, 0, -28, 5.6, 1.9, c.topDetail);
      break;
    }
    case "retro": {
      body(-9, -28.6, 18, 15.2, [6, 6, 3, 3]);
      rr(ctx, -4.2, -28.8, 8.4, 3.2, [0, 0, 1.6, 1.6], c.skin);
      ctx.fillStyle = c.topDetail;
      for (let kx = -8.4; kx <= 8.5; kx += 1.68) {
        ctx.beginPath();
        ctx.arc(kx, -13.4, 0.85, 0, Math.PI);
        ctx.fill();
      }
      for (let kx = -4; kx <= 4.1; kx += 1.6) {
        ctx.beginPath();
        ctx.arc(kx, -25.5, 0.7, 0, Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = c.topDetail;
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(-8.8, -13.6);
      ctx.lineTo(8.8, -13.6);
      ctx.moveTo(-4.2, -25.6);
      ctx.lineTo(4.2, -25.6);
      ctx.stroke();
      ell(ctx, -1.05, -25.3, 1, 0.7, c.topDetail, -0.3);
      ell(ctx, 1.05, -25.3, 1, 0.7, c.topDetail, 0.3);
      ell(ctx, 0, -25.3, 0.5, 0.5, c.topDetail);
      break;
    }
    case "polo": {
      body(-10.4, -28.8, 20.8, 16.6, [6.5, 6.5, 4, 4]);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-10.4, -28.8, 20.8, 16.6, [6.5, 6.5, 4, 4]);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 0.45;
      for (let kx = -9.6; kx < 11; kx += 1.9) {
        ctx.beginPath();
        ctx.moveTo(kx, -26);
        ctx.lineTo(kx, -13);
        ctx.stroke();
      }
      ctx.restore();
      rr(ctx, -1, -28, 2, 6, 0.8, c.topShade);
      ell(ctx, 0, -26.3, 0.45, 0.45, "#F6EFE2");
      ell(ctx, 0, -24.1, 0.45, 0.45, "#F6EFE2");
      ctx.fillStyle = c.topDetail;
      ctx.beginPath();
      ctx.moveTo(-5.2, -28.9);
      ctx.lineTo(-0.5, -28.1);
      ctx.lineTo(-2.6, -24.4);
      ctx.closePath();
      ctx.moveTo(5.2, -28.9);
      ctx.lineTo(0.5, -28.1);
      ctx.lineTo(2.6, -24.4);
      ctx.closePath();
      ctx.fill();
      rr(ctx, -10.4, -13.8, 20.8, 1.6, 0.8, c.topShade);
      break;
    }
  }
}

function arms(ctx: Ctx, c: Character, swing: number, laptopOpen = false) {
  const wide = c.outfit === "hoodie" || c.outfit === "sweater";
  const w = wide ? 6 : 5;
  const L = wide ? 12.2 : 11.6;
  const sx = wide ? 10.6 : 9.4;
  [-1, 1].forEach((side) => {
    const ang = c.macbook
      ? laptopOpen
        ? side < 0 ? -0.24 : -0.36
        : side < 0 ? -0.55 : -0.38
      : -side * 0.14 - side * swing * 0.32;
    ctx.save();
    ctx.translate(side * sx, -26.6);
    ctx.rotate(ang);
    rr(ctx, -w / 2, -1, w, L, w / 2, side < 0 ? c.topShade : c.top);
    if (c.outfit === "sweater" || c.outfit === "polo" || c.outfit === "hoodie") {
      rr(ctx, -w / 2, L - 2.6, w, 2.2, 1, c.topShade);
    }
    if (c.outfit === "rashguard") {
      ctx.strokeStyle = c.topDetail;
      ctx.lineWidth = 0.4;
      ctx.setLineDash([1, 0.9]);
      ctx.beginPath();
      ctx.moveTo(0, 0.5);
      ctx.lineTo(0, L - 1.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (!c.macbook) ell(ctx, 0, L + 0.6, 2.25, 2.25, c.skin);
    ctx.restore();
  });
}

function macbook(ctx: Ctx, c: Character) {
  ctx.save();
  ctx.translate(5.5, -19.4);
  ctx.rotate(-0.06);
  const g = ctx.createLinearGradient(-8.5, -6, 8.5, 6);
  g.addColorStop(0, "#F8D9CB");
  g.addColorStop(0.5, "#E9B6A3");
  g.addColorStop(1, "#D3917C");
  rr(ctx, -8.6, -6, 17.2, 12, 2.2, g);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.roundRect(-8.2, -5.6, 16.4, 11.2, 1.9);
  ctx.stroke();
  rr(ctx, -8.6, 4.6, 17.2, 1.4, [0, 0, 2, 2], "rgba(120,60,50,0.25)");
  // glowing logo (a soft apple-like fruit — generic, no bite)
  ctx.shadowColor = "rgba(255,255,255,0.95)";
  ctx.shadowBlur = 8;
  ell(ctx, 0, 0.3, 1.6, 1.75, "#FFFFFF");
  ell(ctx, 0.7, -1.9, 0.7, 0.36, "#FFFFFF", -0.6);
  ctx.restore();
  // hands holding the laptop
  ell(ctx, -2.9, -16, 2.3, 2.3, c.skin);
  ell(ctx, 14, -15.1, 2.3, 2.3, c.skin);
}

/** Open laptop held in front of the chest: we see the glowing lid back + the base. */
function macbookOpen(ctx: Ctx, c: Character, gesture: number, t: number) {
  ctx.save();
  ctx.translate(3.6, -15);
  ctx.rotate(gesture);
  // screen light spilling up onto her face
  const glowG = ctx.createRadialGradient(0, -10, 0, 0, -10, 16);
  glowG.addColorStop(0, `rgba(255, 236, 228, ${0.18 + 0.05 * Math.sin(t * 6)})`);
  glowG.addColorStop(1, "rgba(255, 236, 228, 0)");
  ctx.fillStyle = glowG;
  ctx.beginPath();
  ctx.arc(0, -10, 16, 0, TAU);
  ctx.fill();
  // lid (back side facing us)
  const g = ctx.createLinearGradient(-9, -14, 9, 0);
  g.addColorStop(0, "#F9DCCF");
  g.addColorStop(0.5, "#EAB7A4");
  g.addColorStop(1, "#D4917C");
  rr(ctx, -9.4, -13.6, 18.8, 12.6, 2.2, g);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.roundRect(-9, -13.2, 18, 11.8, 1.9);
  ctx.stroke();
  // base / keyboard deck seen at an angle
  rr(ctx, -10.4, -1.4, 20.8, 3, [0.8, 0.8, 1.6, 1.6], "#C98471");
  rr(ctx, -10.4, -1.4, 20.8, 0.9, 0.45, "#F3CDBE");
  // glowing logo
  ctx.save();
  ctx.shadowColor = "rgba(255,255,255,0.95)";
  ctx.shadowBlur = 9;
  ell(ctx, 0, -7.2, 1.7, 1.85, "#FFFFFF");
  ell(ctx, 0.75, -9.4, 0.72, 0.37, "#FFFFFF", -0.6);
  ctx.restore();
  ctx.restore();
  // hands on the base corners
  ell(ctx, -6.6, -14.4, 2.3, 2.3, c.skin);
  ell(ctx, 13.8, -14.2, 2.3, 2.3, c.skin);
}

function backpackBack(ctx: Ctx, c: Character) {
  const main = c.backpack!;
  const shade = c.backpackShade ?? main;

  if (c.backpackPattern === "checker") {
    // mini backpack with a black & white checkerboard print
    const x = -18.4;
    const y = -28.4;
    const w = 9.4;
    const h = 14.6;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [4.2, 2.6, 2.6, 4.2]);
    ctx.clip();
    ctx.fillStyle = main;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = shade;
    const sq = 2.35;
    for (let row = 0; row * sq < h; row++) {
      for (let col = 0; col * sq < w; col++) {
        if ((row + col) % 2 === 0) ctx.fillRect(x + col * sq, y + row * sq, sq, sq);
      }
    }
    // soft shading on the back edge for volume
    const sg = ctx.createLinearGradient(x, 0, x + w, 0);
    sg.addColorStop(0, "rgba(0,0,0,0.25)");
    sg.addColorStop(0.6, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    // top handle
    ctx.strokeStyle = shade;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 0.4, 2, Math.PI, 0);
    ctx.stroke();
    return;
  }

  rr(ctx, -18.8, -29.6, 10.6, 18, [4.6, 3, 3, 5], vgrad(ctx, -29.6, -11.6, main, shade));
  rr(ctx, -18.2, -20.4, 6.4, 5.6, 2.2, shade);
  rr(ctx, -18.8, -29.6, 10.6, 5.2, [4.6, 3, 1.5, 1.5], main);
}

function backpackStraps(ctx: Ctx, c: Character) {
  const strap = c.backpackStrap ?? c.backpackShade ?? c.backpack!;
  const wide = c.outfit === "hoodie" || c.outfit === "sweater";
  const [l, r] = wide ? [-9.6, 6.6] : [-8.4, 5.4];
  rr(ctx, l, -28.6, 2.6, 13, 1.3, strap);
  rr(ctx, r, -28.6, 2.6, 13, 1.3, strap);
  if (c.backpackPattern === "checker") {
    // tiny checker buckles on the straps
    [l, r].forEach((sx) => {
      rr(ctx, sx - 0.2, -22.2, 3, 2.4, 0.6, c.backpackShade ?? "#111");
      ctx.fillStyle = c.backpack!;
      ctx.fillRect(sx + 0.4, -21.8, 0.8, 0.8);
      ctx.fillRect(sx + 1.2, -20.9, 0.8, 0.8);
    });
  }
}

// ───────────────────────── head & face ─────────────────────────

function head(ctx: Ctx, c: Character) {
  rr(ctx, -2.8, -31.6, 5.6, 5, 2, c.skinShade);
  ell(ctx, -15.8, -41, 2.4, 3, c.skinShade);
  ell(ctx, 16, -41, 2.4, 3, c.skinShade);
  const g = ctx.createRadialGradient(-3, -50, 2, 0, -44, 18.5);
  g.addColorStop(0, c.skin);
  g.addColorStop(0.72, c.skin);
  g.addColorStop(1, c.skinShade);
  ell(ctx, 0, -44, 16.6, 15.6, g);
}

function eye(ctx: Ctx, c: Character, x: number, y: number, s: number, outer: number, blink: boolean, happy = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = INK;

  if (happy) {
    // wink: an upward "^" arc with a tiny lash flick
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-3.3, 1.2);
    ctx.quadraticCurveTo(0, -2.4, 3.3, 1.2);
    ctx.moveTo(outer * 3.1, 0.6);
    ctx.lineTo(outer * 4.3, -0.4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (blink) {
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.3, 0.6);
    ctx.quadraticCurveTo(0, 2.6, 3.3, 0.6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // sclera
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.4, 4.4, 0, 0, TAU);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  ctx.save();
  ctx.clip();
  // iris: deep at top, bright glow at the bottom
  const g = ctx.createLinearGradient(0, -4, 0, 4.6);
  g.addColorStop(0, c.eyeDeep);
  g.addColorStop(0.45, c.eye);
  g.addColorStop(1, c.eyeGlow);
  ell(ctx, 0.4, 0.5, 2.95, 3.95, g);
  // pupil
  ell(ctx, 0.4, 0.2, 1.45, 2.1, "#120B10");
  // lid shadow
  ell(ctx, 0, -4.2, 3.6, 1.8, "rgba(0,0,0,0.18)");
  ctx.restore();

  // upper lash line
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0.2, 3.7, 4.6, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // outer flick (longer wing for Douyin makeup)
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(outer * 3.2, -2.3);
  ctx.lineTo(outer * (c.douyin ? 5.6 : 4.5), c.douyin ? -3.8 : -3.2);
  ctx.stroke();
  // lower lash hint
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.ellipse(0, 0.2, 3.3, 4.3, 0, Math.PI * 0.3, Math.PI * 0.7);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // TWO specular highlights: one large, one small
  ell(ctx, -0.9, -1.4, 1.25, 1.35, "#FFFFFF");
  ell(ctx, 1.35, 1.9, 0.6, 0.6, "#FFFFFF");
  ctx.restore();
}

function face(ctx: Ctx, c: Character, blink: boolean, talk = 0, wink = false) {
  const fx = 2.2;

  // brows
  ctx.strokeStyle = c.hairShade;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(fx - 9, -48.3);
  ctx.quadraticCurveTo(fx - 6, -49.6, fx - 3.4, -48.6);
  ctx.moveTo(fx + 3.6, -48.6);
  ctx.quadraticCurveTo(fx + 6.4, -49.8, fx + 9.4, -48.4);
  ctx.stroke();

  eye(ctx, c, fx - 6.2, -41.6, 0.9, -1, blink);
  eye(ctx, c, fx + 6.4, -41.6, 1, 1, blink && !wink, wink);

  // blush
  const bl = c.douyin ? "rgba(251, 113, 133, 0.6)" : BLUSH;
  ell(ctx, fx - 8.8, -35.9, c.douyin ? 3.9 : 3.1, c.douyin ? 2 : 1.6, bl);
  ell(ctx, fx + 9.6, -35.9, c.douyin ? 3.9 : 3.1, c.douyin ? 2 : 1.6, bl);

  if (c.douyin) {
    // aegyo-sal shimmer + glitter
    ctx.strokeStyle = "rgba(255, 200, 210, 0.9)";
    ctx.lineWidth = 0.7;
    [fx - 6.2, fx + 6.4].forEach((ex) => {
      ctx.beginPath();
      ctx.ellipse(ex, -37, 2.8, 0.9, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    });
    [[fx - 10, -38.6], [fx + 11, -38.8], [fx - 4, -36.2], [fx + 8.6, -36.6]].forEach(([gx, gy]) =>
      ell(ctx, gx, gy, 0.38, 0.38, "#FFFFFF"),
    );
  }

  // nose
  ctx.strokeStyle = c.skinShade;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(fx + 0.9, -37.9);
  ctx.lineTo(fx + 0.5, -37.1);
  ctx.stroke();

  // mouth
  if (c.douyin) {
    const lg = ctx.createRadialGradient(fx + 0.5, -33.9, 0.2, fx + 0.5, -33.9, 1.9);
    lg.addColorStop(0, "#C8344F");
    lg.addColorStop(1, "#EE7A8C");
    ctx.beginPath();
    ctx.moveTo(fx - 1.6, -34.2);
    ctx.quadraticCurveTo(fx + 0.5, -35.3, fx + 2.6, -34.2);
    ctx.quadraticCurveTo(fx + 0.5, -32.6, fx - 1.6, -34.2);
    ctx.fillStyle = lg;
    ctx.fill();
    ell(ctx, fx + 0.1, -33.6, 0.55, 0.22, "rgba(255,255,255,0.7)");
  } else if (talk > 0.05) {
    // open, speaking mouth
    const h = 0.6 + 2.1 * talk;
    ctx.beginPath();
    ctx.moveTo(fx - 1.5, -34.7);
    ctx.quadraticCurveTo(fx + 0.4, -35.1, fx + 2.3, -34.7);
    ctx.quadraticCurveTo(fx + 0.4, -34.7 + h * 1.4, fx - 1.5, -34.7);
    ctx.fillStyle = "#8E3442";
    ctx.fill();
    ell(ctx, fx + 0.5, -34.6 + h * 0.75, 1.1, 0.45 * Math.min(1, h), "#E8798A");
  } else {
    ctx.strokeStyle = "#9C4752";
    ctx.lineWidth = wink ? 1 : 0.85;
    ctx.beginPath();
    ctx.moveTo(fx - (wink ? 1.8 : 1.2), -34.5);
    ctx.quadraticCurveTo(fx + 0.4, wink ? -32.4 : -33, fx + (wink ? 2.6 : 2), -34.5);
    ctx.stroke();
  }
}

// ───────────────────────── accessories ─────────────────────────

function accessories(ctx: Ctx, c: Character, px: number) {
  const fx = 2.2;

  if (c.roundGlasses) {
    ctx.strokeStyle = "#2F343E";
    ctx.lineWidth = Math.max(1.5 * px, 0.62);
    ctx.fillStyle = "rgba(200, 230, 255, 0.12)";
    [[fx - 6.2, 4.3], [fx + 6.4, 4.6]].forEach(([gx, r]) => {
      ctx.beginPath();
      ctx.arc(gx, -41.3, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(fx - 1.9, -42);
    ctx.quadraticCurveTo(fx + 0.1, -43.4, fx + 1.8, -42);
    ctx.moveTo(fx + 11, -42);
    ctx.lineTo(fx + 14.6, -43);
    ctx.stroke();
    // lens glare so the glasses read even at small sizes
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = Math.max(1 * px, 0.4);
    [[fx - 6.2, 4.3], [fx + 6.4, 4.6]].forEach(([gx, r]) => {
      ctx.beginPath();
      ctx.arc(gx, -41.3, r - 1.1, Math.PI * 1.15, Math.PI * 1.45);
      ctx.stroke();
    });
  }

  if (c.narrowGlasses) {
    ctx.strokeStyle = "#16141C";
    ctx.lineWidth = Math.max(1.7 * px, 0.48);
    ctx.fillStyle = "rgba(167, 139, 250, 0.08)";
    [[fx - 6.2, -1], [fx + 6.4, 1]].forEach(([gx, o]) => {
      ctx.beginPath();
      ctx.roundRect(gx - 4.7, -43.4, 9.4, 4.4, o < 0 ? [2.4, 1.2, 1.2, 1.6] : [1.2, 2.4, 1.6, 1.2]);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(fx - 1.5, -42.4);
    ctx.lineTo(fx + 1.7, -42.4);
    ctx.moveTo(fx + 11.1, -42.8);
    ctx.lineTo(fx + 14.8, -43.6);
    ctx.stroke();
  }

  if (c.headphones) {
    const cream = "#F5F1EA";
    ctx.strokeStyle = cream;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0.4, -45.5, 20.4, 19.2, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    [-1, 1].forEach((s) => {
      rr(ctx, s * 20.6 - 2.9, -47.4, 5.8, 9.6, 2.9, cream);
      rr(ctx, s * 20.6 - 1.6, -45.8, 3.2, 6.4, 1.6, "#FB7185");
    });
    // the wire
    ctx.strokeStyle = cream;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(20.6, -37.8);
    ctx.bezierCurveTo(22.4, -29, 14.4, -22.4, 6.6, -15.2);
    ctx.stroke();
    ell(ctx, 6.4, -15, 0.8, 0.8, cream);
  }
}
