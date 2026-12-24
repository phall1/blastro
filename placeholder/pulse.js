// The heartbeat alone, for site/public/heart.js. The full version is site/public/pulse.js.
export const pulse = { bpm: 58, phase: 0, force: 0, cold: false, flat: 0, twin: false };
const bump = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));
export const squeeze = () => bump(pulse.phase, .12, .05) + .55 * bump(pulse.phase, .32, .06);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  pulse.bpm += (58 - pulse.bpm) * dt * .5; pulse.force *= Math.exp(-dt * 4);
  pulse.phase = (pulse.phase + dt * pulse.bpm / 60) % 1;
  requestAnimationFrame(frame);
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(frame);
addEventListener("pointerdown", () => { pulse.force = 1; pulse.bpm = Math.min(190, pulse.bpm + 16); });
