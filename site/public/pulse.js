// The heart's program, and the beat it keeps. Blood decides how hard the heart squeezes; this file only asks.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const pulse = { bpm: 58, rest: 58, lub: 1, dub: .55, phase: 0, force: 0, twin: false, place: [0, 0, 1] };

const module = await WebAssembly.compileStreaming(fetch("/_b/heart.wasm"));
/** A fresh copy of the program, with memory of its own. `hears` gets what it tells the page. */
export function start(hears = {}) {
  const { exports: x } = new WebAssembly.Instance(module, { env: {
    page_list: (line, owner, at, len, room) => hears.list?.(line, owner, at >>> 0, Number(len), room),
    page_number: (line, value) => hears.number?.(line, value),
  } });
  x.__wasm_call_ctors?.();
  return x;
}

const heart = start();
export const squeeze = (phase = pulse.phase) => heart.heart_squeeze(phase, pulse.lub, pulse.dub);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  pulse.bpm += (pulse.rest - pulse.bpm) * dt * 1.5; pulse.force *= Math.exp(-dt * 4);
  pulse.phase = (pulse.phase + dt * pulse.bpm / 60) % 1;
  requestAnimationFrame(frame);
}
if (!still) requestAnimationFrame(frame);
