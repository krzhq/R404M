/** World layout: three rooms side by side, joined by sliding doors. */

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const ROOM_W = 960;
export const ROOM_H = 530;
export const TOP = 130; // y of the floor's top edge
export const WALL_FACE = 70; // visible height of the back wall
export const BOTTOM = TOP + ROOM_H;
export const SIDE = 26; // thickness of side walls / dividers
export const WORLD_W = ROOM_W * 3;

export const DOOR_Y0 = TOP + 200;
export const DOOR_Y1 = TOP + 330;

export const CHAR_SCALE = 1.7;
export const FEET_R = 12;

export const MINT = "#4ADE80";
export const LAVENDER = "#A78BFA";
export const ROSE = "#FB7185";
export const FLOOR = "#12151E";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomDef {
  name: string;
  code: string;
  accent: string;
  accent2: string;
  terminalX: number; // world x
}

export const ROOMS: RoomDef[] = [
  { name: "The Archive", code: "01", accent: LAVENDER, accent2: "#C4B5FD", terminalX: 700 },
  { name: "Server Matrix", code: "02", accent: MINT, accent2: "#86EFAC", terminalX: ROOM_W + 700 },
  { name: "Command Core", code: "03", accent: MINT, accent2: LAVENDER, terminalX: ROOM_W * 2 + 760 },
];

export const TERMINAL_HIT = { dy: 72, radius: 92 };

export type PropKind = "table" | "plant" | "crates" | "rack" | "core" | "console" | "lamp";

export interface Prop {
  kind: PropKind;
  x: number;
  y: number; // base (sort) y
  room: number;
  collider?: Rect;
  seed?: number;
}

const p = (kind: PropKind, room: number, x: number, y: number, cw = 0, ch = 0, seed = 0): Prop => ({
  kind,
  room,
  x,
  y,
  seed,
  collider: cw ? { x: x - cw / 2, y: y - ch, w: cw, h: ch } : undefined,
});

export const PROPS: Prop[] = [
  // Archive
  p("table", 0, 340, TOP + 330, 170, 46),
  p("plant", 0, 64, TOP + 52, 40, 26),
  p("plant", 0, 896, BOTTOM - 26, 40, 26, 1),
  p("crates", 0, 150, BOTTOM - 40, 90, 40),
  p("lamp", 0, 540, TOP + 470, 24, 16),
  // Server Matrix
  ...[0, 1, 2, 3].map((i) => p("rack", 1, ROOM_W + 150 + i * 74, TOP + 190, 70, 34, i)),
  ...[0, 1, 2, 3].map((i) => p("rack", 1, ROOM_W + 560 + i * 74, BOTTOM - 70, 70, 34, i + 4)),
  p("plant", 1, ROOM_W + 900, TOP + 52, 40, 26, 2),
  // Command Core
  p("core", 2, ROOM_W * 2 + 440, TOP + 330, 170, 60),
  p("console", 2, ROOM_W * 2 + 190, TOP + 130, 90, 30),
  p("console", 2, ROOM_W * 2 + 190, BOTTOM - 70, 90, 30, 1),
  p("plant", 2, ROOM_W * 2 + 900, BOTTOM - 26, 40, 26, 3),
];

/** Walls, dividers and terminal bodies. Door blockers are added dynamically. */
export function staticColliders(): Rect[] {
  const r: Rect[] = [
    { x: -500, y: -500, w: WORLD_W + 1000, h: TOP + 500 },
    { x: -500, y: BOTTOM, w: WORLD_W + 1000, h: 500 },
    { x: -500, y: -500, w: 500, h: 2000 },
    { x: WORLD_W, y: -500, w: 500, h: 2000 },
  ];
  for (let i = 1; i < 3; i++) {
    const dx = i * ROOM_W;
    r.push({ x: dx - SIDE / 2, y: TOP, w: SIDE, h: DOOR_Y0 - TOP });
    r.push({ x: dx - SIDE / 2, y: DOOR_Y1, w: SIDE, h: BOTTOM - DOOR_Y1 });
  }
  ROOMS.forEach((room) => r.push({ x: room.terminalX - 40, y: TOP, w: 80, h: 36 }));
  PROPS.forEach((pr) => pr.collider && r.push(pr.collider));
  return r;
}

export function doorRect(i: number): Rect {
  const dx = (i + 1) * ROOM_W;
  return { x: dx - SIDE / 2, y: DOOR_Y0, w: SIDE, h: DOOR_Y1 - DOOR_Y0 };
}

export function circleHitsRect(cx: number, cy: number, r: number, b: Rect) {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}
