// The whole browser side of Blastro. Islands are pure: (state, message) goes into WebAssembly,
// (next state, HTML) comes out, and this file fits the HTML onto the page.
const text = new TextEncoder(), untext = new TextDecoder();
let engine;
const load = () => engine ??= WebAssembly.instantiateStreaming(fetch(new URL("islands.wasm", import.meta.url)), {})
  .then(({ instance: { exports: x } }) => (x.__wasm_call_ctors?.(), x));

let room = 16384;
function step(x, name, state, message) {
  const parts = [name, state, message].map((s) => text.encode(s));
  for (;;) {
    const sizes = [...parts.map((p) => p.length), room];
    const at = sizes.map((n) => x.blood_alloc(n || 1, 16) >>> 0);
    parts.forEach((p, i) => new Uint8Array(x.memory.buffer).set(p, at[i]));
    const n = x.blastro_step(...at.flatMap((a, i) => [a, sizes[i]])) >>> 0;
    const reply = n <= room ? untext.decode(new Uint8Array(x.memory.buffer, at[3], n)) : null;
    at.forEach((a, i) => x.blood_free(a, sizes[i] || 1));
    if (reply === null) { room = n * 2; continue; }
    if (!reply) throw new Error(`Blastro: ${name} refused ${message}`);
    const seam = reply.indexOf("\n");
    return [reply.slice(0, seam), reply.slice(seam + 1)];
  }
}

const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.id || "") === (b.id || "");
function fit(from, to) {
  if (from.nodeType !== 1) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
  for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
  for (const { name, value } of to.attributes) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  if ("value" in from && to.hasAttribute("value") && from.value !== to.getAttribute("value")) from.value = to.getAttribute("value");
  if ("checked" in from) from.checked = to.hasAttribute("checked");
  children(from, to);
}
function children(from, to) {
  let a = from.firstChild;
  for (let b = to.firstChild; b;) {
    const next = b.nextSibling;
    if (a && same(a, b)) { fit(a, b); a = a.nextSibling; }
    else if (a) { from.insertBefore(b, a); const old = a; a = a.nextSibling; old.remove(); }
    else from.append(b);
    b = next;
  }
  while (a) { const next = a.nextSibling; a.remove(); a = next; }
}

class Island extends HTMLElement {
  #queue = []; #x; #timers = []; #heard = new Set();
  connectedCallback() {
    this.past = [];
    const go = () => load().then((x) => { this.#x = x; this.#listen(); this.toggleAttribute("ready", true); for (const m of this.#queue.splice(0)) this.send(m); });
    const when = this.getAttribute("when");
    if (when === "load") return void go();
    if (when === "idle") return void (window.requestIdleCallback ?? setTimeout)(go);
    const eye = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { eye.disconnect(); go(); } }, { rootMargin: "200px" });
    eye.observe(this);
  }
  disconnectedCallback() { this.#timers.forEach(clearInterval); }
  /** Sends one message, as the JSON Blood reads. */
  send(message) {
    if (!this.#x) return void this.#queue.push(message);
    const before = this.getAttribute("state");
    const [state, html] = step(this.#x, this.getAttribute("name"), before, message);
    this.past.push(before);
    if (this.past.length > 500) this.past.shift();
    this.#show(state, html);
    this.dispatchEvent(new CustomEvent("blastro:step", { bubbles: true, detail: { message, state } }));
  }
  /** Shows any earlier state: a view depends on nothing else. */
  rewind(state = this.past.pop()) {
    if (state && this.#x) this.#show(...step(this.#x, this.getAttribute("name"), state, ""));
  }
  #show(state, html) {
    this.setAttribute("state", state);
    const next = document.createElement("template");
    next.innerHTML = html;
    children(this, next.content);
    this.#listen();
  }
  #listen() {
    this.#timers.splice(0).forEach(clearInterval);
    for (const el of this.querySelectorAll("*")) for (const { name, value } of el.attributes) {
      if (!name.startsWith("data-on-")) continue;
      const kind = name.slice(8), every = /^every-(\d+)$/.exec(kind);
      if (every) { this.#timers.push(setInterval(() => { if (!document.hidden) this.send(value); }, +every[1])); continue; }
      if (this.#heard.has(kind)) continue;
      this.#heard.add(kind);
      this.addEventListener(kind, (e) => {
        const hit = e.target.closest?.(`[data-on-${kind}]`);
        if (!hit || !this.contains(hit)) return;
        if (kind === "submit") e.preventDefault();
        const typed = kind === "submit" ? new FormData(hit).values().next().value ?? "" : e.target.value ?? "";
        this.send(hit.getAttribute(name).replaceAll('"@value"', () => JSON.stringify(typed)));
      }, kind === "focus" || kind === "blur");
    }
  }
}
customElements.define("b-island", Island);
