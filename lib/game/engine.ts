import { CHARACTERS, getCharacter, type Character } from "../characters";
import { drawChibi } from "../chibi";
import {
  alpha, glow, drawBackWall, drawDividerSegment, drawDoor, drawFloor, drawFrontWall, drawOuterWalls, drawPrompt, drawProp,
  drawTerminal,
} from "./scene";
import {
  BOTTOM, CHAR_SCALE, DOOR_Y0, DOOR_Y1, FEET_R, MINT, PROPS, ROOMS, ROOM_W, TERMINAL_HIT, TOP, VIEW_H, VIEW_W,
  WORLD_W, circleHitsRect, doorRect, staticColliders, type Rect,
} from "./world";

export interface EngineCallbacks {
  onNearTerminal: (room: number | null) => void;
  onInteract: (room: number) => void;
  onEnterRoom: (room: number) => void;
}

interface Actor {
  c: Character;
  x: number;
  y: number;
  facing: 1 | -1;
  walk: number;
  moving: boolean;
  nextBlink: number;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  r: number;
}

const SPEED = 235; // px / s
const TRAIL_STEP = 3; // px between breadcrumbs
const SPACING = 19; // breadcrumbs between party members (~57px)

/**
 * Room404Engine — a tiny fixed-timestep-free canvas engine.
 * React owns UI state; the engine owns the world and reports events through callbacks.
 */
export class Room404Engine {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private t = 0;
  private keys = new Set<string>();
  private leader: Actor;
  private party: Actor[];
  private trail: { x: number; y: number }[] = [];
  private camX = 0;
  private solved = [false, false, false];
  private doors = [0, 0];
  private doorClock = [-1, -1]; // seconds since unlock (-1 = locked)
  private shake = 0;
  // chaos events
  private blackoutTarget = 0;
  private blackout = 0; // 0..1 darkness level
  private blackoutAge = 0;
  private alarm = false;
  private alarmLevel = 0;
  private paused = false;
  private near: number | null = null;
  private room = 0;
  private particles: Particle[] = [];
  private colliders: Rect[] = staticColliders();
  private view = { s: 1, ox: 0, oy: 0, dpr: 1, w: 0, h: 0 };
  private font = "Inter, ui-sans-serif, system-ui";
  private ro: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement, leaderId: string, private cb: EngineCallbacks) {
    this.ctx = canvas.getContext("2d")!;
    const fam = getComputedStyle(document.body).fontFamily;
    if (fam) this.font = fam;

    const leaderChar = getCharacter(leaderId);
    const sx = 470;
    const sy = TOP + 200;
    this.leader = this.makeActor(leaderChar, sx, sy);
    for (let k = 0; k <= SPACING * 6 + 2; k++) this.trail.push({ x: sx - k * TRAIL_STEP, y: sy });
    this.party = CHARACTERS.filter((c) => c.id !== leaderChar.id).map((c, k) => {
      const p = this.trail[(k + 1) * SPACING];
      return this.makeActor(c, p.x, p.y);
    });
    this.camX = this.targetCam();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  // ───────── public API (called by React) ─────────

  start() {
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
  }

  /** Power failure: everything goes dark except a flashlight circle around the leader. */
  setBlackout(on: boolean) {
    this.blackoutTarget = on ? 1 : 0;
    if (on) this.blackoutAge = 0;
  }

  /** Red rotating alarm beacons + pulsing red vignette. */
  setAlarm(on: boolean) {
    this.alarm = on;
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.keys.clear();
  }

  solve(i: number) {
    if (this.solved[i]) return;
    this.solved[i] = true;
    this.burst(ROOMS[i].terminalX, TOP - 10, 46, [MINT, "#C4B5FD", "#FFFFFF"]);
    if (i === 2) this.burst(ROOM_W * 2 + 440, TOP + 210, 70, [MINT, "#A78BFA", "#FFFFFF"]);
    if (i < 2) {
      this.doorClock[i] = 0;
      this.burst((i + 1) * ROOM_W, (DOOR_Y0 + DOOR_Y1) / 2, 40, [MINT, "#86EFAC", "#FFFFFF"]);
    }
    this.shake = 0.35;
    this.setNear(null);
  }

  // ───────── input ─────────

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.code;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) {
      e.preventDefault();
      if (!this.paused) this.keys.add(k);
    }
    if (k === "KeyE" && !this.paused && this.near !== null && !e.repeat) this.cb.onInteract(this.near);
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
  private onBlur = () => this.keys.clear();

  // ───────── simulation ─────────

  private makeActor(c: Character, x: number, y: number): Actor {
    return { c, x, y, facing: 1, walk: 0, moving: false, nextBlink: 1 + Math.random() * 3, phase: Math.random() * 6 };
  }

  private blocked(x: number, y: number) {
    for (const r of this.colliders) if (circleHitsRect(x, y, FEET_R, r)) return true;
    for (let i = 0; i < 2; i++) if (this.doors[i] < 0.75 && circleHitsRect(x, y, FEET_R, doorRect(i))) return true;
    return false;
  }

  private update(dt: number) {
    this.t += dt;
    const L = this.leader;

    // leader movement
    let ix = 0;
    let iy = 0;
    if (!this.paused) {
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) ix -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) ix += 1;
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) iy -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) iy += 1;
    }
    const len = Math.hypot(ix, iy);
    const ox = L.x;
    const oy = L.y;
    if (len > 0) {
      const vx = (ix / len) * SPEED * dt;
      const vy = (iy / len) * SPEED * dt;
      if (!this.blocked(L.x + vx, L.y)) L.x += vx;
      else if (vy === 0) {
        // corner assist: slide toward the doorway when walking into a door frame
        const nearDivider = Math.abs(L.x - Math.round(L.x / ROOM_W) * ROOM_W) < 60;
        const mid = (DOOR_Y0 + DOOR_Y1) / 2;
        if (nearDivider && L.y > DOOR_Y0 - 70 && L.y < DOOR_Y1 + 70) {
          const step = Math.sign(mid - L.y) * Math.min(Math.abs(mid - L.y), SPEED * dt);
          if (!this.blocked(L.x, L.y + step)) L.y += step;
        }
      }
      if (!this.blocked(L.x, L.y + vy)) L.y += vy;
      if (ix !== 0) L.facing = ix > 0 ? 1 : -1;
    }
    const moved = Math.hypot(L.x - ox, L.y - oy);
    L.moving = moved > 0.01;
    L.walk += moved * 0.24;

    // breadcrumb trail
    const head = this.trail[0];
    if (Math.hypot(L.x - head.x, L.y - head.y) >= TRAIL_STEP) {
      this.trail.unshift({ x: L.x, y: L.y });
      if (this.trail.length > SPACING * 6 + 4) this.trail.pop();
    }

    // party follows the trail ("train")
    const k = 1 - Math.exp(-dt * 14);
    this.party.forEach((a, idx) => {
      const target = this.trail[Math.min((idx + 1) * SPACING, this.trail.length - 1)];
      const px = a.x;
      const py = a.y;
      a.x += (target.x - a.x) * k;
      a.y += (target.y - a.y) * k;
      const d = Math.hypot(a.x - px, a.y - py);
      a.moving = d > 0.15;
      a.walk += d * 0.24;
      if (Math.abs(a.x - px) > 0.12) a.facing = a.x > px ? 1 : -1;
    });

    // blinking
    [L, ...this.party].forEach((a) => {
      if (this.t > a.nextBlink + 0.13) a.nextBlink = this.t + 2 + Math.random() * 3.5;
    });

    // doors
    // door sequence: 0.45s unlock flash, then the panels slide open over 1.1s
    for (let i = 0; i < 2; i++) {
      if (this.doorClock[i] < 0) continue;
      this.doorClock[i] += dt;
      this.doors[i] = Math.max(0, Math.min(1, (this.doorClock[i] - 0.45) / 1.1));
    }
    this.shake = Math.max(0, this.shake - dt);
    this.blackoutAge += dt;
    const bSpeed = this.blackoutTarget > this.blackout ? 4 : 1.2;
    this.blackout += Math.sign(this.blackoutTarget - this.blackout) * Math.min(Math.abs(this.blackoutTarget - this.blackout), dt * bSpeed);
    this.alarmLevel += ((this.alarm ? 1 : 0) - this.alarmLevel) * Math.min(1, dt * 4);

    // room tracking
    const room = Math.max(0, Math.min(2, Math.floor(L.x / ROOM_W)));
    if (room !== this.room) {
      this.room = room;
      this.cb.onEnterRoom(room);
    }

    // terminal proximity
    let near: number | null = null;
    ROOMS.forEach((r, i) => {
      if (!this.solved[i] && Math.hypot(L.x - r.terminalX, L.y - (TOP + TERMINAL_HIT.dy)) < TERMINAL_HIT.radius) near = i;
    });
    this.setNear(near);

    // camera
    this.camX += (this.targetCam() - this.camX) * (1 - Math.exp(-dt * 6));

    // particles
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      p.vx *= 0.98;
    });
  }

  private setNear(n: number | null) {
    if (n !== this.near) {
      this.near = n;
      this.cb.onNearTerminal(n);
    }
  }

  private targetCam() {
    return Math.max(-60, Math.min(WORLD_W + 60 - VIEW_W, this.leader.x - VIEW_W / 2));
  }

  private burst(x: number, y: number, n: number, colors: string[]) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 200;
      const max = 0.8 + Math.random() * 0.8;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: max, max,
        color: colors[k % colors.length], r: 1.5 + Math.random() * 2.5,
      });
    }
  }

  // ───────── rendering ─────────

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    const s = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
    this.view = { s, dpr, w: rect.width, h: rect.height, ox: (rect.width - VIEW_W * s) / 2, oy: (rect.height - VIEW_H * s) / 2 };
  }

  private render() {
    const { ctx } = this;
    const { s, dpr, ox, oy, w, h } = this.view;
    const t = this.t;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#07080C";
    ctx.fillRect(0, 0, w, h);

    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ctx.save();
    const sk = this.shake > 0 ? (this.shake / 0.35) * 4 : 0;
    ctx.translate(-Math.round(this.camX) + Math.sin(t * 90) * sk, Math.cos(t * 75) * sk * 0.6);

    const visible = [0, 1, 2].filter((i) => i * ROOM_W < this.camX + VIEW_W + 40 && (i + 1) * ROOM_W > this.camX - 40);
    const coreActive = this.solved[2];

    visible.forEach((i) => drawFloor(ctx, i, t, coreActive));
    visible.forEach((i) => drawBackWall(ctx, i, t, this.font, this.solved));
    visible.forEach((i) => drawTerminal(ctx, i, t, this.solved[i], this.near === i, this.font));
    drawOuterWalls(ctx);

    // y-sorted pass: props, party, divider segments, doors
    type Item = { y: number; draw: () => void };
    const items: Item[] = [];
    PROPS.forEach((p) => visible.includes(p.room) && items.push({ y: p.y, draw: () => drawProp(ctx, p, t, coreActive) }));
    [this.leader, ...this.party].forEach((a) =>
      items.push({
        y: a.y,
        draw: () =>
          drawChibi(ctx, a.c, {
            x: a.x, y: a.y, scale: CHAR_SCALE, facing: a.facing, walk: a.walk, moving: a.moving, t: t + a.phase,
            blink: t > a.nextBlink && t < a.nextBlink + 0.13,
          }),
      }),
    );
    for (let i = 0; i < 2; i++) {
      items.push({ y: DOOR_Y0 - 1, draw: () => drawDividerSegment(ctx, i, true) });
      items.push({ y: DOOR_Y1 - 2, draw: () => drawDoor(ctx, i, this.doors[i], t, this.doorClock[i]) });
      items.push({ y: BOTTOM, draw: () => drawDividerSegment(ctx, i, false) });
    }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

    // leader marker
    const L = this.leader;
    ctx.save();
    ctx.translate(L.x, L.y);
    ctx.scale(1, 0.34);
    ctx.strokeStyle = alpha(L.c.accent, 0.7 + 0.3 * Math.sin(t * 4));
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawFrontWall(ctx);

    // particles
    this.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (this.blackout > 0.001) this.drawBlackout(ctx, t);
    if (this.alarmLevel > 0.01) this.drawAlarmBeacons(ctx, t);

    // interaction prompt
    if (this.near !== null && !this.paused) {
      const r = ROOMS[this.near];
      drawPrompt(ctx, r.terminalX + 150, TOP - 8, t, this.font, "Hack terminal", r.accent);
    }

    ctx.restore();

    // vignette
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.75);
    vg.addColorStop(0, "rgba(7,8,12,0)");
    vg.addColorStop(1, "rgba(7,8,12,0.65)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // alarm: pulsing red edges
    if (this.alarmLevel > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.7);
      rg.addColorStop(0, "rgba(251,113,133,0)");
      rg.addColorStop(1, `rgba(251,113,133,${(0.12 + 0.18 * pulse) * this.alarmLevel})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  private drawBlackout(ctx: CanvasRenderingContext2D, t: number) {
    // flicker while the power dies
    let lvl = this.blackout;
    if (this.blackoutTarget === 1 && this.blackoutAge < 0.7) lvl *= Math.sin(this.blackoutAge * 60) > 0 ? 1 : 0.35;
    const L = this.leader;
    const fx = L.x + L.facing * 18;
    const fy = L.y - 44;
    const r = 210 + Math.sin(t * 3) * 6;
    const g = ctx.createRadialGradient(fx, fy, 50, fx, fy, r);
    g.addColorStop(0, "rgba(3,4,8,0)");
    g.addColorStop(0.5, `rgba(3,4,8,${0.5 * lvl})`);
    g.addColorStop(1, `rgba(3,4,8,${0.95 * lvl})`);
    ctx.fillStyle = g;
    ctx.fillRect(this.camX - 200, -200, VIEW_W + 400, VIEW_H + 400);
    // warm flashlight tint
    glow(ctx, fx, fy, 150, "#FFF4D6", 0.07 * lvl);
    // emergency lights still glow faintly in the dark
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ROOMS.forEach((room, i) => glow(ctx, room.terminalX, TOP - 16, 70, this.solved[i] ? MINT : room.accent, 0.22 * lvl));
    for (let i = 0; i < 2; i++) glow(ctx, (i + 1) * ROOM_W, DOOR_Y0 - 12, 34, this.solved[i] ? MINT : "#FB7185", 0.35 * lvl);
    ctx.restore();
  }

  private drawAlarmBeacons(ctx: CanvasRenderingContext2D, t: number) {
    const a = this.alarmLevel;
    for (let x = 120; x < WORLD_W; x += 240) {
      const y = TOP - 66;
      const ang = t * 5 + x * 0.01;
      // rotating beam
      ctx.save();
      ctx.translate(x, y);
      const beam = ctx.createRadialGradient(0, 0, 0, 0, 0, 230);
      beam.addColorStop(0, `rgba(251,113,133,${0.32 * a})`);
      beam.addColorStop(1, "rgba(251,113,133,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 230, ang - 0.28, ang + 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // beacon dome
      ctx.save();
      ctx.shadowColor = "#FB7185";
      ctx.shadowBlur = 16 * a;
      ctx.fillStyle = `rgba(251,113,133,${0.55 + 0.45 * Math.abs(Math.sin(t * 5 + x)) * a})`;
      ctx.beginPath();
      ctx.arc(x, y, 7, Math.PI, 0);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#2A3144";
      ctx.beginPath();
      ctx.roundRect(x - 10, y, 20, 4, 2);
      ctx.fill();
    }
  }
}
