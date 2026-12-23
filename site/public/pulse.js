// The heartbeat, the keyboard, saved progress and the hidden things.
const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const kept = (() => { try { return JSON.parse(localStorage.blood ?? "{}"); } catch { return {}; } })();
kept.given ??= []; kept.found ??= [];
const keep = () => { try { localStorage.blood = JSON.stringify(kept); } catch {} };

export const pulse = { bpm: 58, rest: 58, phase: 0, beats: 0, force: 0, cold: false, flat: 0, twin: false };
const bump = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));
/** How hard the heart is squeezing now, 0 to 1. Two bumps: lub, dub. */
export const squeeze = (p = pulse.phase) => pulse.flat ? 0 : bump(p, .12, .05) + .55 * bump(p, .32, .06) + (pulse.twin ? .8 * bump(p, .62, .05) : 0);
const ecg = (p) => pulse.flat ? 0 : .12 * bump(p, .02, .03) - .18 * bump(p, .09, .012) + bump(p, .12, .014) - .3 * bump(p, .15, .014) + .22 * bump(p, .34, .05);

let note;
export function say(words) { note?.remove(); note = Object.assign(document.createElement("div"), { className: "note", textContent: words }); note.setAttribute("role", "status"); document.body.append(note); const mine = note; setTimeout(() => mine.remove(), 4200); }

const SECRETS = {
  kit: ["Kit's page", "Type the first name of the person who inspired this site."],
  flatline: ["The stopped heart", "Press the heart on the front page many times, quickly."],
  cold: ["The cold heart", "Enter the Konami code."],
  effect: ["The second heart", "Type the name of the library that effect.institute teaches."],
  rewind: ["Undo", "Undo a step in any lesson."],
  bleed: ["The tab title", "Switch to another tab, then come back."],
  night: ["The night visit", "Visit between 3 and 4 in the morning."],
  donor: ["All five lessons", "Try the example in every lesson."],
};
export function find(id) { if (kept.found.includes(id)) return false; kept.found.push(id); keep(); say(`You found ${kept.found.length} of ${Object.keys(SECRETS).length} hidden things: ${SECRETS[id][0]}.`); draw(); return true; }

let sound;
function thump(at, pitch, loud) { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.setValueAtTime(pitch, at); o.frequency.exponentialRampToValueAtTime(34, at + .13); g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(.001, at + .2); o.connect(g).connect(sound.destination); o.start(at); o.stop(at + .22); }
document.getElementById("sound")?.addEventListener("click", (e) => { if (sound) { sound.close(); sound = null; } else sound = new AudioContext(); e.target.setAttribute("aria-pressed", !!sound); e.target.textContent = sound ? "sound off" : "sound on"; });

const trace = document.getElementById("trace"), pen = trace?.getContext("2d"), bpm = document.getElementById("bpm"), wave = new Float32Array(240);
let last = performance.now(), head = 0, shown = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const goal = pulse.cold ? 24 : pulse.rest + Math.min(40, scrollY / 60);
  pulse.bpm += (goal - pulse.bpm) * dt * .5; pulse.force *= Math.exp(-dt * 4);
  if (!pulse.flat) pulse.phase += dt * pulse.bpm / 60;
  if (pulse.phase >= 1) { pulse.phase -= 1; pulse.beats++; if (sound) { const t = sound.currentTime; thump(t + .1, 72, .5); thump(t + .1 + .2 * 60 / pulse.bpm, 58, .3); } }
  if (pen) {
    for (let n = Math.max(1, Math.round(dt * 90)); n--;) { wave[head] = ecg(pulse.phase); head = (head + 1) % 240; }
    pen.clearRect(0, 0, 240, 36); pen.strokeStyle = "#dc1f3a"; pen.lineWidth = 1.6; pen.beginPath();
    for (let x = 0; x < 240; x++) { const gap = (x - head + 240) % 240 < 12, y = 27 - wave[x] * 22; gap ? pen.moveTo(x, y) : pen.lineTo(x, y); }
    pen.stroke();
  }
  const n = pulse.flat ? 0 : Math.round(pulse.bpm); if (bpm && n !== shown) bpm.textContent = shown = n;
  if (!still) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

let pokes = 0, calm;
document.getElementById("poke")?.addEventListener("click", () => {
  if (pulse.flat) { pulse.flat = 0; pokes = 0; pulse.bpm = 130; pulse.force = 2; say("The heart is beating again."); find("flatline"); return; }
  pulse.force = 1; pulse.bpm = Math.min(190, pulse.bpm + 16); clearTimeout(calm); calm = setTimeout(() => pokes = 0, 2500);
  if (++pokes === 12) { pulse.flat = 1; say("You stopped the heart. Press it again to restart it."); }
});

const CODE = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" ");
let typed = "", keys = [];
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "checkbox") return;
  keys = [...keys, e.key].slice(-10); if (e.key.length === 1) typed = (typed + e.key.toLowerCase()).slice(-12);
  if (CODE.every((k, i) => k === keys[i])) { keys = []; pulse.cold = root.toggleAttribute("data-cold"); say(pulse.cold ? "The heart is cold. Enter the code again to warm it." : "The heart is warm again."); find("cold"); return; }
  if (typed.endsWith("kit")) { typed = ""; find("kit"); location.href = "/kit/"; return; }
  if (typed.endsWith("effect")) { typed = ""; pulse.twin = root.toggleAttribute("data-effect"); say(pulse.twin ? "Two hearts: one for Blood, one for Effect." : "One heart again."); find("effect"); return; }
  if (e.key === "Backspace") { const i = document.querySelector("b-island[ready]"); if (i?.past.length) { e.preventDefault(); i.rewind(); find("rewind"); } return; }
  const lesson = document.querySelector(".lesson"); if (!lesson) return;
  // A letter that might be starting a secret word waits its turn, so only the arrows turn pages.
  const turn = { ArrowRight: "next", ArrowLeft: "prev" }[e.key];
  if (turn && !CODE.slice(0, keys.length).some((_, i) => i > 1 && keys.slice(-i - 1).every((k, j) => k === CODE[j]))) lesson.querySelector(`[rel=${turn}]`).click();
});

const slug = document.querySelector(".lesson")?.dataset.slug;
document.addEventListener("blastro:step", () => { if (slug && !kept.given.includes(slug)) { kept.given.push(slug); keep(); if (kept.given.length === 5) find("donor"); } });
const title = document.title;
document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) document.title = "Paused | Blood Institute"; else if (document.title !== title) { document.title = title; find("bleed"); } });
if (new Date().getHours() === 3) find("night");
if (new URLSearchParams(location.search).get("guest") === "kit") { pulse.rest = 84; pulse.twin = true; root.toggleAttribute("data-effect", true); say("Two hearts: one for Blood, one for Effect."); }

function row(list, words, got) { const li = document.createElement("li"); li.textContent = words; li.toggleAttribute("data-got", got); list.append(li); }
function draw() {
  for (const a of document.querySelectorAll("[data-lesson]")) a.toggleAttribute("data-done", kept.given.includes(a.dataset.lesson));
  const given = document.getElementById("given"), found = document.getElementById("found"); if (!given) return;
  given.replaceChildren(); found.replaceChildren();
  for (const [id, name] of [["ownership", "Ownership"], ["effects", "Effects"], ["concurrency", "Concurrency"], ["model-checking", "Model checking"], ["shrinking", "Property tests"]]) row(given, `${name}: ${kept.given.includes(id) ? "tried" : "not tried yet"}`, kept.given.includes(id));
  for (const [id, [name, hint]] of Object.entries(SECRETS)) row(found, kept.found.includes(id) ? name : `Not found yet. ${hint}`, kept.found.includes(id));
}
draw();
console.log("%cBlood Institute", "font:600 24px monospace;color:#dc1f3a", "\n\nEvery example keeps its past states. In a lesson, run:\n\n  document.querySelector('b-island').past\n\nThis site has eight hidden things. /progress/ lists the ones you have found.");
