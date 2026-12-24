// Draws what the heart's program is doing: its beat, its memory and who holds what.
import { pulse, squeeze, start } from "/pulse.js";
import "/heart.js";

const $ = (id) => document.getElementById(id), body = document.body;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = $("memory"), pen = canvas.getContext("2d"), field = $("field"), press = $("press");
const RED = "#e0213c", BONE = "#e9d9d2", AMBER = "#e2a14a", DIM = "#6d5a5c";
const TONE = [RED, BONE, AMBER, RED, RED, RED], NAME = ["beats", "gaps", "echoes", "archive", "next", "nobody"];
const ACROSS = 10, MARK = 0x4232414c;
let scene = "rise", W = 0, H = 0;

/* The program's memory. `lists` is what Blood said; every value drawn is read from the bytes. */
let program, heart, lists = [], base = 0, kept, held = 0, drops = [], steps = [], step = 0, live = true, moved = 0;
const bytes = () => live ? new DataView(program.memory.buffer) : steps[step].bytes;
const f32 = (at) => { const v = bytes(), i = live ? at : at - base + 16; return i >= 0 && i + 4 <= v.byteLength ? v.getFloat32(i, true) : 0; };

function fresh() {
  live = true; lists = []; base = 0; held = 0; drops = []; moved = 0;
  program = start({ list(_, owner, at, len, room) { if (owner < 5 && room) { if (!base) base = at; if (owner === 0 && lists[0] && lists[0].at !== at) moved++; lists[owner] = { at, len, room, size: owner === 1 ? 4 : 8 }; } } });
  heart = program.heart_new(); kept = performance.now();
}
const remember = (force) => { if ((lists[0]?.len ?? 0) < 40) program.heart_remember(heart, (performance.now() - kept) / 1000, force); };

function record() {
  steps = []; step = 0; base = 0; drops = [];
  let peak = 0;
  const run = start({
    number(_, value) { peak = value; },
    list(line, owner, at, len, room) {
      if (!base) base = at;
      const copy = new Uint8Array(480); copy.set(new Uint8Array(run.memory.buffer, base - 16, 480));
      steps.push({ line, owner, bytes: new DataView(copy.buffer), peak, lists: owner === 5 ? [] : Object.assign([], { [owner]: { at, len, room, size: 8 } }) });
    },
  });
  run.heart_visit(); live = false; show();
}

/* Where things are on the screen. */
let unit = 40, rows = 5, left = 0, top = 0;
const spot = (at) => { const n = (at - base) / 8, row = Math.floor(n / ACROSS + 1e-6); return [left + (n - row * ACROSS + .5) * unit, top + (row + .5) * unit * 1.18]; };
function measure() {
  const r = field.getBoundingClientRect(), end = Math.max(0, ...lists.filter(Boolean).map((l) => l.at + l.room * l.size)) - base;
  const want = Math.max(live && lists[0] ? 5 : 4, Math.ceil(end / 80)); rows += (want - rows) * .12; if (Math.abs(want - rows) < .01) rows = want;
  unit = Math.min(r.width / ACROSS, r.height / rows / 1.18); left = r.left + (r.width - unit * ACROSS) / 2; top = r.top;
  return r;
}

const disc = (x, y, r) => { pen.beginPath(); pen.arc(x, y, Math.max(0, r), 0, 7); };
function drop(d) {
  if (d.tone === RED) {
    const g = pen.createRadialGradient(d.x - d.r * .35, d.y - d.r * .4, d.r * .1, d.x, d.y, d.r);
    g.addColorStop(0, "#ff5a68"); g.addColorStop(.35, "#d81b36"); g.addColorStop(1, "#6d0616"); pen.fillStyle = g;
  } else pen.fillStyle = d.tone;
  disc(d.x, d.y, d.r); pen.fill();
  if (d.tone === RED && d.r > 5) { pen.fillStyle = "rgba(255,235,230,.75)"; pen.beginPath(); pen.ellipse(d.x - d.r * .34, d.y - d.r * .42, d.r * .2, d.r * .11, -.6, 0, 7); pen.fill(); }
}

function room(list, tone) {
  const n0 = (list.at - base) / 8, n1 = n0 + list.room * list.size / 8; pen.strokeStyle = tone; pen.lineWidth = 1; pen.globalAlpha *= .5;
  for (let a = n0; a < n1 - .01;) { const row = Math.floor(a / ACROSS + 1e-6), b = Math.min(n1, (row + 1) * ACROSS), x = left + (a - row * ACROSS) * unit, y = top + row * unit * 1.18; pen.beginPath(); pen.roundRect(x + 1.5, y + 1.5, (b - a) * unit - 3, unit * 1.1, unit * .24); pen.stroke(); a = b; }
  pen.globalAlpha *= 2;
}

function drawMemory(alpha) {
  if (!base) return;
  if (!live) lists = steps[step].lists;
  const cells = Math.round(rows) * ACROSS, owned = (at) => lists.some((l) => l && at >= l.at && at < l.at + l.room * l.size);
  pen.globalAlpha = alpha; pen.font = `${Math.max(9, Math.min(12, unit * .27))}px "OpenMono Kinky", monospace`; pen.textBaseline = "middle";
  for (let i = 0; i < cells; i++) {
    const at = base + i * 8, [x, y] = spot(at); pen.fillStyle = "#3a2a2d"; disc(x, y, 1.3); pen.fill();
    if (owned(at)) continue;
    // Bytes that belong to nobody keep their old contents until something else is written there.
    const left = f32(at + 4); if (left > .04 && left < 1.7) { pen.strokeStyle = "#7c3b45"; pen.setLineDash([2, 3]); disc(x, y, unit * .4 * Math.sqrt(left)); pen.stroke(); pen.setLineDash([]); }
  }
  if (innerWidth > 900) { pen.fillStyle = DIM; pen.textAlign = "right"; for (let r = 0; r < Math.round(rows); r++) pen.fillText(String(base + r * 80), left - 14, top + (r + .5) * unit * 1.18); }
  pen.textAlign = "left";
  lists.forEach((l, owner) => {
    if (!l) return;
    room(l, TONE[owner]); const [x, y] = spot(l.at + l.len * l.size + (l.size === 4 && l.len % 2 ? 4 : 0));
    const full = Math.floor(((l.at + l.len * l.size - base) / 8) % ACROSS + 1e-6) === 0 && l.len; if (!full || l.size === 4) { pen.fillStyle = TONE[owner]; pen.fillText(NAME[owner], x - unit * .32, y); }
  });
}

function drawDrops(alpha, dt) {
  const want = []; if (alpha > .02 && base) lists.forEach((l, owner) => {
    if (!l) return;
    for (let i = 0; i < l.len; i++) {
      const at = l.at + i * l.size, [cx, y] = spot(l.size === 4 ? base + Math.floor((at - base) / 8) * 8 : at), force = l.size === 4 ? f32(at) : f32(at + 4);
      const x = l.size === 4 ? cx + ((at - base) % 8 ? .22 : -.22) * unit : cx;
      want.push([live ? `${owner}:${i}` : `${l.at}:${i}`, x, y, l.size === 4 ? unit * (.07 + .09 * Math.min(1, force / 2)) : unit * .44 * Math.sqrt(Math.min(1.1, force)), TONE[owner], i]);
    }
  });
  const from = press.getBoundingClientRect(), seen = new Set();
  for (const [id, x, y, r, tone, i] of want) {
    seen.add(id); let d = drops.find((d) => d.id === id);
    if (!d) { drops.push(d = { id, x: tone === RED && live ? from.left + from.width / 2 : x, y: tone === RED && live ? from.top + from.height * .7 : y, r: 0, vx: 0, vy: 0, tone }); }
    if (still) { Object.assign(d, { x, y, r }); continue; }
    if (d.tx !== undefined && Math.hypot(d.tx - x, d.ty - y) > unit * 1.5) d.wait = i * .035;
    d.tx = x; d.ty = y; if (d.wait > 0) { d.wait -= dt; continue; }
    const k = 130, c = 17; d.vx += ((x - d.x) * k - d.vx * c) * dt; d.vy += ((y - d.y) * k - d.vy * c) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += (r - d.r) * Math.min(1, dt * 9);
  }
  drops = drops.filter((d) => seen.has(d.id) || (d.r *= Math.exp(-dt * 10)) > .4);
  pen.globalAlpha = alpha; drops.forEach(drop);
}

/** A vessel from one point to another. A little blood runs along it with each beat. */
function vessel(x1, y1, x2, y2, tone = RED, wide = 1.6, alpha = 1) {
  const mx = (x1 + x2) / 2, bend = Math.min(60, Math.abs(y2 - y1) * .3 + 14), curve = [mx, y1 + (y2 > y1 ? -1 : 1) * bend * .2, mx, y2 + (y2 > y1 ? -bend : bend)];
  pen.globalAlpha = alpha; pen.strokeStyle = tone; pen.lineWidth = wide; pen.beginPath(); pen.moveTo(x1, y1); pen.bezierCurveTo(...curve, x2, y2); pen.stroke();
  if (still) return;
  const t = pulse.phase, u = 1 - t, p = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  pen.fillStyle = tone; disc(p(x1, curve[0], curve[2], x2), p(y1, curve[1], curve[3], y2), wide * 1.9); pen.fill();
}

function drawBeat(r) {
  const n = 160, tall = r.height * .62, y0 = r.top + r.height * .82; pen.globalAlpha = 1; pen.strokeStyle = RED; pen.lineWidth = 2; pen.beginPath();
  for (let i = 0; i <= n; i++) { const x = r.left + r.width * i / n, y = y0 - squeeze(i / n) / 1.6 * tall; i ? pen.lineTo(x, y) : pen.moveTo(x, y); }
  pen.stroke(); const x = r.left + r.width * pulse.phase, now = squeeze(); pen.fillStyle = BONE; disc(x, y0 - now / 1.6 * tall, 5); pen.fill();
  pen.fillStyle = DIM; pen.font = '12px "OpenMono Kinky", monospace'; pen.textAlign = "left"; pen.fillText("one beat", r.left, y0 + 22); pen.textAlign = "right"; pen.fillText(now.toFixed(2), r.right, y0 + 22);
}

function drawBody() {
  const on = document.querySelector(".body")?.dataset.on; if (!on) return;
  const at = (id) => { const b = $(`part-${id}`).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  for (const a of document.querySelectorAll(".part")) for (const to of a.dataset.links.trim().split(" ").filter(Boolean)) {
    const from = a.id.slice(5), lit = from === on || to === on; vessel(...at(from), ...at(to), lit ? RED : "#4a1a22", lit ? 2 : 1, lit ? 1 : .8);
  }
}

/* One frame of everything. */
let last = performance.now(), shown = 0; const place = [0, 0, 1];
function paint(now) {
  const dt = Math.min(.034, Math.max(0, (now - last) / 1000)); last = now;
  const p = press.getBoundingClientRect(), m = Math.min(W, H), goal = [(2 * (p.left + p.width / 2) - W) / m, -(2 * (p.top + p.height / 2) - H) / m, p.width / (m * .66)];
  place.forEach((v, i) => place[i] += (goal[i] - v) * (still || !pulse.ready ? 1 : Math.min(1, dt * 5))); pulse.ready = true;
  pulse.place = [place[0], place[1] - .1 * place[2], place[2]];
  pen.clearRect(0, 0, W, H); const r = measure(), memory = ["keep", "point", "leave"].includes(scene);
  shown += ((memory ? 1 : 0) - shown) * (still ? 1 : Math.min(1, dt * 7));
  if (shown > .02) { drawMemory(shown); drawDrops(shown, dt); }
  if (scene === "beat") drawBeat(r);
  if (scene === "point" && held) {
    const c = $("first").getBoundingClientRect(), [x, y] = spot(held), value = f32(held + 4); vessel(c.right + 8, c.top + c.height / 2, x, y - unit * .1, BONE, 1.6, shown); pen.strokeStyle = BONE; disc(x, y, unit * .5); pen.stroke();
    $("first-is").textContent = value.toFixed(2);
  }
  if (scene === "leave" && steps.length && steps[step].owner < 5) { const c = $("owner").getBoundingClientRect(), [x, y] = spot(steps[step].lists[steps[step].owner].at); vessel(c.right + 8, c.top + c.height / 2, x - unit * .5, y, RED, 1.6, shown); }
  if (scene === "all") drawBody();
  pen.globalAlpha = 1; requestAnimationFrame(paint);
}

function fit() { const d = Math.min(2, devicePixelRatio); W = innerWidth; H = innerHeight; canvas.width = W * d; canvas.height = H * d; pen.setTransform(d, 0, 0, d, 0, 0); }
addEventListener("resize", fit); fit();

/* Scenes. */
function enter(name) {
  if (name === scene) return; scene = name; body.dataset.scene = name;
  if (name === "keep") { fresh(); tell(); }
  if (name === "point") { fresh(); for (const f of [.8, .55, .7, .4, .9, .6, .5]) program.heart_remember(heart, lists[0]?.len ?? 0, f); held = lists[0].at; presses = 0; hold(); }
  if (name === "leave") record();
}
const eye = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) enter(e.target.dataset.scene); }, { rootMargin: "-50% 0px -50% 0px" });
document.querySelectorAll("main > section").forEach((s) => eye.observe(s));

function tell() {
  const n = lists[0]?.len ?? 0, l = lists[0];
  $("kept").textContent = !n ? "Hold longer for a stronger beat." : moved && l.at !== base && n < 11 ? "It ran out of room, and the gaps were in the way. So every beat moved, and the old place is free."
    : n >= 40 ? "Forty beats. That's enough for this page." : n < 7 ? `${n} of 7 places used. Fill them.` : n === 7 ? "Full. What happens to one more?" : `${n} beats, with room for ${l.room}.`;
}
let presses = 0;
const HELD = ["The page wrote down where the first beat is. Press the heart again.", "Every beat moved. The page is still reading the old place, where 0.80 has already become 0.00. Press again.", "Something else moved in. The page asked for your first beat and got a stranger's."];
function hold() { $("held").textContent = HELD[Math.min(presses, 2)]; $("first-at").textContent = held; $("refused").hidden = presses < 2; $("first").toggleAttribute("data-wrong", presses > 1); }

let down = 0;
function beat(force) {
  pulse.force = Math.max(pulse.force, force); pulse.phase = .06; pulse.bpm = Math.min(170, pulse.bpm + 10);
  if (scene === "keep") { remember(force); tell(); }
  if (scene === "point" && presses < 2) { presses++; presses === 1 ? remember(force) : program.heart_echo(heart); hold(); }
}
press.addEventListener("pointerdown", () => down = performance.now());
press.addEventListener("click", (e) => { beat(e.detail && down ? Math.min(1, .42 + (performance.now() - down) / 1100) : .7); down = 0; });
press.addEventListener("contextmenu", (e) => e.preventDefault());

for (const id of ["lub", "dub", "rate"]) $(id).addEventListener("input", (e) => { const v = +e.target.value; e.target.nextElementSibling.textContent = id === "rate" ? v : v.toFixed(2); if (id === "rate") { pulse.rest = v; pulse.bpm = v; } else pulse[id] = v; });

/* The walk through `visit`. The code is the program's own source, so lines are counted, not written here. */
const walk = $("walk").firstElementChild; walk.innerHTML = walk.innerHTML.trimEnd().split("\n").map((l) => `<span class="line">${l || " "}</span>`).join("");
const TOLD = [
  () => "beats owns six beats. Owning them means one thing: it has to let them go.",
  (s) => `peak looked, and answered ${s.peak.toFixed(2)}. Looking changes nothing. beats still owns them.`,
  () => "move hands them over. No beat went anywhere. Only the owner changed.",
  (s) => `archive looks too, and also gets ${s.peak.toFixed(2)}.`,
  () => "archive ended while it owned the beats, so they're gone. Nobody cleaned up later. The compiler put it here when it built the program.",
  () => "The next six beats land in the same place. That's how we know it was free.",
];
function show() {
  const s = steps[step]; $("told").textContent = TOLD[step](s); $("owner-is").textContent = NAME[s.owner];
  [...walk.children].forEach((l, i) => l.toggleAttribute("data-on", i + 1 === s.line)); $("back").disabled = step === 0; $("next").textContent = step === steps.length - 1 ? "Again" : "Next line";
}
const go = (by) => { step = (step + by + steps.length) % steps.length; show(); };
$("next").addEventListener("click", () => go(1)); $("back").addEventListener("click", () => step && go(-1));

let typed = "";
addEventListener("keydown", (e) => { if (e.key.length === 1) typed = (typed + e.key.toLowerCase()).slice(-3); if (typed === "kit") { typed = ""; pulse.twin = !pulse.twin; } });
requestAnimationFrame(paint);
