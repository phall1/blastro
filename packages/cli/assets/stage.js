// Runs Blood programs that draw. Blood decides everything. This file carries calls in and out.
const read = new TextDecoder(), write = new TextEncoder(), modules = {};
const load = (name) => modules[name] ??= WebAssembly.compileStreaming(fetch(new URL(`${name}.wasm`, import.meta.url)));
const css = (c) => `#${c.toString(16).padStart(6, "0")}`, STOP = new Error("stopped at a report");
const VERTEX = `#version 300 es
void main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;

/** What a page can sound like. It wakes on the first press or key, as browsers ask, and sleeps while the page is hidden. */
class Ear {
  constructor() {
    const at = this.at = new AudioContext(), room = at.createConvolver(), wet = at.createGain(), press = at.createDynamicsCompressor();
    const n = at.sampleRate, echo = at.createBuffer(2, n * .7, n), hiss = this.hiss = at.createBuffer(1, n * 2, n);
    for (const c of [0, 1]) echo.getChannelData(c).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3.5; });
    hiss.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
    this.mix = at.createGain(); this.out = at.createGain();
    room.buffer = echo; wet.gain.value = .14;
    this.mix.connect(press); this.mix.connect(room).connect(wet).connect(press); press.connect(this.out).connect(at.destination);
    document.addEventListener("visibilitychange", () => document.hidden ? at.suspend() : at.resume());
  }
  sound(kind, from, to, secs, loud, side) {
    const { at } = this, now = at.currentTime, gain = at.createGain(), pan = at.createStereoPanner(), noisy = kind > 1, src = noisy ? at.createBufferSource() : at.createOscillator();
    let pitch = src.frequency, last = src;
    if (noisy) { src.buffer = this.hiss; src.loop = true; const f = at.createBiquadFilter(); f.type = kind === 2 ? "bandpass" : "lowpass"; pitch = f.frequency; last = src.connect(f); } else src.type = kind ? "triangle" : "sine";
    pitch.setValueAtTime(from, now); pitch.exponentialRampToValueAtTime(Math.max(1, to), now + secs);
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(loud, now + Math.min(.006, secs / 4)); gain.gain.exponentialRampToValueAtTime(.0001, now + secs);
    pan.pan.value = Math.max(-1, Math.min(1, side)); last.connect(gain).connect(pan).connect(this.mix);
    src.start(now, noisy ? Math.random() : 0); src.stop(now + secs + .02);
  }
}

class Program {
  constructor(name, module, stage) {
    this.name = name; this.reports = []; this.stop = 0;
    this.x = new WebAssembly.Instance(module, { env: stage.imports(this) }).exports;
    this.x.__wasm_call_ctors?.(); this.desk = this.x.blood_alloc(512, 16) >>> 0; this.state = this.x[`${name}_open`]();
  }
  text(at, n) { return read.decode(new Uint8Array(this.x.memory.buffer, at >>> 0, Number(n))); }
  floats(at, n) { return new Float32Array(this.x.memory.buffer, at >>> 0, Number(n)); }
  hear(what, id = "", a = 0, b = 0) {
    const put = (s, at) => write.encodeInto(s, new Uint8Array(this.x.memory.buffer, at, 256)).written;
    const n = put(what, this.desk), m = put(id, this.desk + 256);
    this.x[`${this.name}_hear`](this.state, this.desk, n, this.desk + 256, m, a, b);
  }
  report(...row) { this.reports.push(row); if (--this.stop === 0) throw STOP; }
}

class Stage extends HTMLElement {
  async connectedCallback() {
    this.style.cssText = "position:fixed;inset:0;pointer-events:none"; this.setAttribute("aria-hidden", "true");
    [this.back, this.front] = [0, 1].map(() => { const c = document.createElement("canvas"); c.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; this.append(c); return c; });
    this.pen = this.front.getContext("2d"); this.paths = {};
    const name = this.getAttribute("program"), names = [name, ...(this.getAttribute("with") ?? "").split(" ").filter(Boolean)];
    await Promise.all([...names.map(async (n) => modules[n] = await load(n)), document.fonts.ready]);
    const show = new Program(name, modules[name], this), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = (e) => e.target.closest?.("[id]")?.id ?? "";
    const wake = () => { if (!window.AudioContext) return; this.ear ??= new Ear(); this.ear.out.gain.value = +!this.muted; if (this.ear.at.state !== "running") this.ear.at.resume(); };
    for (const kind of ["pointerdown", "pointerup", "keydown"]) addEventListener(kind, wake);
    addEventListener("pointermove", (e) => show.hear("move", "", e.clientX, e.clientY));
    addEventListener("pointerdown", (e) => show.hear("down", id(e), e.clientX, e.clientY));
    for (const kind of ["pointerup", "pointercancel"]) addEventListener(kind, () => show.hear("up"));
    addEventListener("click", (e) => show.hear("press", id(e), e.detail));
    addEventListener("input", (e) => show.hear("input", id(e), Number(e.target.value)));
    addEventListener("keydown", (e) => show.hear("key", e.key));
    addEventListener("contextmenu", (e) => { if (e.target.hasAttribute?.("data-hold")) e.preventDefault(); });
    const eye = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) show.hear("seen", e.target.id); }, { rootMargin: "-50% 0px -50% 0px" });
    document.querySelectorAll("[data-scene][id]").forEach((s) => eye.observe(s));
    this.ahead = 0; this.last = 0;
    this.draw = (now) => {
      const wide = innerWidth, tall = innerHeight, dense = Math.min(2, devicePixelRatio), w = Math.round(wide * dense), h = Math.round(tall * dense);
      if (this.front.width !== w || this.front.height !== h) { this.front.width = w; this.front.height = h; }
      this.pen.setTransform(dense, 0, 0, dense, 0, 0); this.pen.clearRect(0, 0, wide, tall); this.last = now;
      show.x[`${name}_frame`](show.state, now / 1000 + this.ahead, wide, tall, devicePixelRatio, +still);
    };
    const frame = (now) => { this.draw(now); requestAnimationFrame(frame); };
    requestAnimationFrame((now) => { frame(now); this.dispatchEvent(new CustomEvent("blastro:start")); });
  }

  /** Lives through `secs` seconds at once, in silence, at 60 frames a second. For looking at what happens later. */
  skip(secs) {
    this.skipping = true;
    try { for (let i = Math.round(secs * 60); i > 0; i--) { this.ahead += 1 / 60; this.draw(this.last); } } finally { this.skipping = false; }
  }

  imports(me) {
    const calls = {}, gone = new Set(), pen = this.pen, $ = (at, n) => document.getElementById(me.text(at, n)), shape = (draw) => { pen.beginPath(); draw(); };
    const page = {
      page_words: (i, n, t, m) => { const e = $(i, n), s = me.text(t, m); if (e && e.textContent !== s) e.textContent = s; },
      page_set: (i, n, k, l, v, m) => $(i, n)?.setAttribute(`data-${me.text(k, l)}`, me.text(v, m)),
      page_hide: (i, n, hidden) => { const e = $(i, n); if (e) e.hidden = !!hidden; },
      page_measure: (i, n, at, m) => { const r = $(i, n)?.getBoundingClientRect(); if (r) me.floats(at, m).set([r.left, r.top, r.width, r.height]); },
      page_ink: (color, alpha, thick) => { pen.fillStyle = pen.strokeStyle = css(color); pen.globalAlpha = Math.max(0, Math.min(1, alpha)); pen.lineWidth = thick; },
      page_disc: (x, y, r) => shape(() => { pen.arc(x, y, Math.max(0, r), 0, 7); pen.fill(); }),
      page_ring: (x, y, r, dash) => shape(() => { pen.setLineDash(dash ? [dash, dash * 1.5] : []); pen.arc(x, y, Math.max(0, r), 0, 7); pen.stroke(); pen.setLineDash([]); }),
      page_ball: (x, y, r, light, dark) => shape(() => {
        const g = pen.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, Math.max(.1, r)); g.addColorStop(0, css(light)); g.addColorStop(1, css(dark));
        pen.fillStyle = g; pen.arc(x, y, Math.max(0, r), 0, 7); pen.fill();
      }),
      page_line: (at, n) => shape(() => { const p = me.floats(at, n); for (let i = 0; i < p.length; i += 2) pen.lineTo(p[i], p[i + 1]); pen.stroke(); }),
      page_curve: (at, n) => shape(() => { const [a, b, ...rest] = me.floats(at, n); pen.moveTo(a, b); pen.bezierCurveTo(...rest); pen.stroke(); }),
      page_frame: (x, y, w, h, round) => shape(() => { pen.roundRect(x, y, w, h, round); pen.stroke(); }),
      page_label: (x, y, size, lean, t, n) => { pen.font = `${size}px ${getComputedStyle(document.body).fontFamily}`; pen.textAlign = ["left", "center", "right"][lean]; pen.textBaseline = "middle"; pen.fillText(me.text(t, n), x, y); },
      page_shape: (at, n, x, y, wide, tall, turn, edge) => {
        const d = me.text(at, n), path = this.paths[d] ??= new Path2D(d); pen.save(); pen.translate(x, y); pen.rotate(turn); pen.scale(wide, tall);
        if (edge > 0) { pen.lineJoin = "round"; pen.lineWidth = edge / Math.max(.01, Math.sqrt(Math.abs(wide * tall))); pen.stroke(path); } else pen.fill(path, "evenodd");
        pen.restore();
      },
      page_skyline: (i, n, at, m) => { const e = $(i, n); if (e) this.skyline(e, me.floats(at, m)); },
      page_picture: (x, y, w, h, across, at, n) => {
        const tall = Number(n) / across, c = this.easel ??= document.createElement("canvas"); if (c.width !== across || c.height !== tall) { c.width = across; c.height = tall; }
        c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(me.x.memory.buffer, at >>> 0, Number(n) * 4), across, tall), 0, 0);
        pen.globalAlpha = 1; pen.imageSmoothingQuality = "high"; pen.drawImage(c, x, y, w, h);
      },
      page_shader: (at, n) => this.shader(me.text(at, n)),
      page_uniform: (i, n, at, m, lanes) => { const { gl, program } = this, name = me.text(i, n); gl?.[`uniform${lanes}fv`](this.places[name] ??= gl.getUniformLocation(program, name), me.floats(at, m)); },
      page_fill: (scale) => {
        const { gl, back } = this, w = Math.max(1, Math.round(innerWidth * scale)), h = Math.max(1, Math.round(innerHeight * scale)); if (!gl || this.skipping) return;
        if (back.width !== w || back.height !== h) { back.width = w; back.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(this.places.size ??= gl.getUniformLocation(this.program, "size"), w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      page_sound: (...how) => { if (!this.skipping && this.ear?.at.state === "running") this.ear.sound(...how); },
      page_mute: (off) => { this.muted = !!off; this.ear?.out.gain.setTargetAtTime(+!off, this.ear.at.currentTime, .05); },
      page_lab: (at, n) => { const name = me.text(at, n); this.lab = new Program(name, modules[name], this); },
      page_ask: (w, n, a, b, stop, at, room) => {
        const { lab } = this, what = me.text(w, n); lab.reports = []; lab.stop = stop;
        try { lab.hear(what, "", a, b); } catch (e) { if (e !== STOP) throw e; }
        const all = lab.reports.flat().slice(0, Number(room)); new Float64Array(me.x.memory.buffer, at >>> 0, all.length).set(all); return lab.reports.length;
      },
      page_peek: (at) => { const m = new DataView(this.lab.x.memory.buffer); return at + 4 <= m.byteLength ? m.getFloat32(at, true) : 0; },
      page_list: (line, owner, at, len, room) => me.report(line, owner, at >>> 0, Number(len), room),
      page_number: (line, value) => { me.reports.push([line, 99, value, 0, 0]); },
      page_clock: () => performance.now(),
      page_tally: (at, n) => { const k = `page_${me.text(at, n)}`, all = calls[k] ?? 0; calls[k] = 0; return all; },
      page_cut: (at, n, off) => gone[off ? "add" : "delete"](`page_${me.text(at, n)}`),
    };
    for (const [k, f] of Object.entries(page)) page[k] = (...a) => { calls[k] = (calls[k] ?? 0) + 1; return gone.has(k) ? 0 : f(...a); };
    return page;
  }

  /** Draws an element's text and looks down each column for the first ink. */
  skyline(e, into) {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), c = document.createElement("canvas"), pen = c.getContext("2d", { willReadFrequently: true });
    const w = c.width = Math.max(1, Math.round(r.width)), up = Math.ceil(r.height / 2), h = c.height = Math.round(r.height) + up * 2;
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; pen.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    const m = pen.measureText(e.textContent); pen.fillText(e.textContent, 0, up + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
    const { data } = pen.getImageData(0, 0, w, h);
    for (let i = 0; i < into.length; i++) { const x = Math.round(i / Math.max(1, into.length - 1) * (w - 1)); let y = 0; while (y < h && data[(y * w + x) * 4 + 3] < 128) y++; into[i] = y < h ? r.top - up + y : r.bottom; }
  }

  /** Answers 0 without a graphics card, 1 for a slow one and 2 for a fast one. */
  shader(source) {
    const wants = { antialias: false, alpha: false, powerPreference: "high-performance" };
    const fast = this.back.getContext("webgl2", { ...wants, failIfMajorPerformanceCaveat: true }), gl = this.gl = fast ?? this.back.getContext("webgl2", wants);
    if (!gl) return 0;
    const program = this.program = gl.createProgram(); this.places = {};
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return 0;
    gl.useProgram(program); gl.bindVertexArray(gl.createVertexArray()); return fast ? 2 : 1;
  }
}
customElements.define("b-stage", Stage);
