import { CHARACTERS, getCharacter } from "./characters";
import { drawChibi } from "./chibi";
import { LESSON } from "./lesson";

/**
 * Renders a 1080×1920 (9:16) "Squad Card" for Instagram / TikTok stories.
 * Pure Canvas 2D — same vector chibis as the game, so the share image matches what students played.
 */

export interface SquadCardData {
  leaderId: string;
  time: string;
  score: number;
  grade: string;
  idioms: number;
}

const W = 1080;
const H = 1920;
const MINT = "#4ADE80";
const LAV = "#A78BFA";

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export async function renderSquadCard(data: SquadCardData): Promise<string> {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily || "Inter, system-ui, sans-serif";
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim() || "ui-monospace, monospace";

  // ── background ──
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0E1120");
  bg.addColorStop(0.55, "#0B0D13");
  bg.addColorStop(1, "#090A10");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 160, 260, 620, "rgba(167,139,250,0.28)");
  glow(ctx, 960, 1180, 640, "rgba(74,222,128,0.16)");
  glow(ctx, 540, 1900, 700, "rgba(244,114,182,0.12)");

  // grid
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 72) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // ── header: logo ──
  const lg = ctx.createLinearGradient(80, 110, 172, 202);
  lg.addColorStop(0, MINT);
  lg.addColorStop(1, LAV);
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.roundRect(80, 110, 92, 92, 26);
  ctx.fill();
  ctx.fillStyle = "#0B0D13";
  ctx.beginPath();
  ctx.roundRect(83, 113, 86, 86, 23);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 28px ${mono}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("404", 126, 157);
  ctx.textAlign = "left";
  ctx.font = `700 42px ${font}`;
  ctx.fillText("Room 404", 196, 144);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `500 26px ${font}`;
  ctx.fillText("AI escape rooms", 196, 184);

  // ── headline ──
  ctx.fillStyle = MINT;
  ctx.font = `600 30px ${mono}`;
  ctx.fillText("M I S S I O N   C O M P L E T E", 80, 330);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 112px ${font}`;
  ctx.fillText("Room 404", 76, 450);
  const hg = ctx.createLinearGradient(80, 0, 760, 0);
  hg.addColorStop(0, MINT);
  hg.addColorStop(1, LAV);
  ctx.fillStyle = hg;
  ctx.fillText("cleared.", 76, 570);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `500 44px ${font}`;
  ctx.fillText(`in ${data.time}  ·  ${data.grade}`, 82, 660);

  // ── squad stage ──
  const leader = getCharacter(data.leaderId);
  const squad = [leader, ...CHARACTERS.filter((c) => c.id !== leader.id)];
  const stageTop = 730;
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, stageTop, W - 112, 800, 48);
  ctx.fill();
  ctx.stroke();

  const cols = [230, 540, 850];
  const rows = [stageTop + 340, stageTop + 720];
  squad.forEach((c, i) => {
    const x = cols[i % 3];
    const y = rows[Math.floor(i / 3)];
    // floor glow
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.28);
    glow(ctx, 0, 0, 150, i === 0 ? "rgba(240,180,164,0.45)" : "rgba(167,139,250,0.3)");
    ctx.restore();
    drawChibi(ctx, c, { x, y: y - 6, scale: 4.4, t: i * 0.7 });
    // name tag
    ctx.font = `600 30px ${font}`;
    const label = i === 0 ? `★ ${c.name}` : c.name;
    const tw = ctx.measureText(label).width + 36;
    ctx.fillStyle = i === 0 ? "rgba(240,180,164,0.18)" : "rgba(255,255,255,0.07)";
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y + 14, tw, 46, 23);
    ctx.fill();
    ctx.fillStyle = i === 0 ? "#F6CFC4" : "rgba(255,255,255,0.88)";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + 38);
    ctx.textAlign = "left";
  });

  // ── stats ──
  const stats = [
    { k: "SCORE", v: `${data.score}/100` },
    { k: "GRADE", v: data.grade },
    { k: "IDIOMS", v: `${data.idioms}/${data.idioms}` },
  ];
  const sy = 1570;
  const sw = (W - 112 - 40) / 3;
  stats.forEach((s, i) => {
    const x = 56 + i * (sw + 20);
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    ctx.beginPath();
    ctx.roundRect(x, sy, sw, 150, 32);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = `600 24px ${mono}`;
    ctx.fillText(s.k, x + 32, sy + 48);
    ctx.fillStyle = i === 1 ? MINT : "#FFFFFF";
    ctx.font = `700 56px ${font}`;
    ctx.fillText(s.v, x + 30, sy + 110);
  });

  // ── footer ──
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `500 30px ${font}`;
  ctx.fillText(`${LESSON.topic} · Class ${LESSON.className}`, 80, 1795);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 34px ${font}`;
  ctx.fillText("Can your class beat us?  #Room404Challenge", 80, 1852);

  return canvas.toDataURL("image/png");
}
