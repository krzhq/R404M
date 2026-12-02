/**
 * Tiny synthesized sound effects (Web Audio API) — no audio files needed.
 * Browsers only allow audio after a user gesture; every call here follows a key press or click.
 */

let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", peak = 0.12) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Short bright blip for a correct answer. */
export function playCorrect() {
  tone(880, 0, 0.18, "sine", 0.09);
  tone(1318.5, 0.07, 0.24, "sine", 0.08);
}

/** Soft low buzz for a wrong answer. */
export function playWrong() {
  tone(196, 0, 0.22, "triangle", 0.1);
  tone(174.6, 0.09, 0.26, "triangle", 0.08);
}

/** Door-unlock chime: rising arpeggio with a shimmering tail. */
export function playUnlock() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, i * 0.09, 0.55, "sine", 0.1));
  tone(2093, 0.36, 0.9, "sine", 0.035);
  tone(130.8, 0, 0.6, "triangle", 0.06);
}

/** Soft "ding-dong" when Miss Aidana pops in. */
export function playHintOpen() {
  tone(659.25, 0, 0.35, "sine", 0.07);
  tone(987.77, 0.12, 0.45, "sine", 0.06);
}

/** Soft close "pop" when the hint is dismissed. */
export function playSoftClose() {
  tone(783.99, 0, 0.16, "sine", 0.05);
  tone(523.25, 0.06, 0.22, "sine", 0.045);
}

/** Power-down sweep for the blackout event. */
export function playPowerDown() {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(320, t0);
  osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.9);
  gain.gain.setValueAtTime(0.05, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + 1.05);
}

/** One two-tone alarm "whoop" (call repeatedly while the alarm runs). */
export function playAlarmBeep() {
  tone(880, 0, 0.18, "square", 0.025);
  tone(660, 0.2, 0.18, "square", 0.025);
}
