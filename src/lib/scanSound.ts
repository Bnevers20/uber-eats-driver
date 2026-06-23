/**
 * Single-shot scanner beep. Lazy-instantiates an AudioContext on first
 * play (browsers require a user gesture before audio works), so just
 * importing this module costs nothing. Used in ShopItem's Scan button.
 */
let ctx: AudioContext | null = null;

export function playBeep(): void {
  if (typeof window === "undefined") return;
  try {
    ctx =
      ctx ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type           = "square";
    osc.frequency.value = 1800;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Audio context unavailable — fail silently. The scan still works.
  }
}
