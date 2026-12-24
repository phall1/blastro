// A drop of something alive: one ray-marched liquid, drawn in a fragment shader.
import { pulse, squeeze } from "/pulse.js";
const canvas = document.getElementById("heart"), wants = { antialias: false, alpha: false, powerPreference: "high-performance" };
// Without a graphics card, each frame can block the page for seconds. Those visitors get one small, still picture.
const fast = canvas.getContext("webgl2", { ...wants, failIfMajorPerformanceCaveat: true }), gl = fast ?? canvas.getContext("webgl2", wants);
let still = !fast || matchMedia("(prefers-reduced-motion: reduce)").matches;
const VERT = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size, hand; uniform vec3 place; uniform float t, sq, force, twin; out vec4 color;
float join(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float drop(vec3 p, float s){ return length(p) - s; }
float map(vec3 p){
  float s = 1. - .13 * sq;
  vec3 q = p; q.xy = mat2(.98, -.17, .17, .98) * q.xy;
  float d = join(drop(q - vec3(-.42, .36, 0), .5 * s), drop(q - vec3(.4, .4, .04), .45 * s), .16);
  d = join(d, drop(q - vec3(0, -.06, .06), .55 * s), .34);
  d = join(d, drop(q - vec3(.03, -.5, .04), .3 * s), .5);
  d = join(d, drop(q - vec3(.05, -.84, .02), .1 * s), .42);
  for (int i = 0; i < 6; i++) {
    float f = float(i), a = t * (.22 + f * .035) + f * 1.9, r = 1.05 + .28 * sin(t * .4 + f * 2.3) + .5 * force;
    d = join(d, drop(p - vec3(cos(a) * r, sin(a * 1.13 + f) * r * .8, sin(a) * .5), .1 + .035 * sin(f * 5.)), .38);
  }
  if (twin > .5) d = min(d, join(drop(p - vec3(1.5, .72, -.3), .2 * (1. + .2 * sq)), drop(p - vec3(1.7, .74, -.3), .18 * (1. + .2 * sq)), .16));
  d = join(d, drop(p - vec3(hand, .45), .15), .55);
  return d + .016 * sin(7. * p.x + t) * sin(8. * p.y - t * 1.3) * sin(6. * p.z + t * .7) + force * .05 * sin(18. * length(p.xy) - t * 14.);
}
vec3 normal(vec3 p){ vec2 e = vec2(.002, 0); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
float box(vec3 d, vec3 at, float w, float h){ vec3 q = d / max(dot(d, normalize(at)), .001) - normalize(at); return dot(d, at) > 0. ? smoothstep(w, w * .55, abs(q.x)) * smoothstep(h, h * .55, abs(q.y)) : 0.; }
vec3 room(vec3 d){ return vec3(1., .9, .84) * box(d, vec3(-.7, .8, .7), .22, .5) * 2.4 + vec3(1., .5, .4) * box(d, vec3(.9, .1, .5), .1, .8) * 1.1 + vec3(.1, .012, .02) * (.6 + .6 * d.y); }
void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y); vec2 wall = uv; uv = (uv - place.xy) / place.z; uv.y -= .16; float close = clamp(place.z, 0., 1.);
  vec3 eye = vec3(0, 0, 3.6), ray = normalize(vec3(uv, -2.35)); float d = 0., near = 9.; vec3 p = eye;
  for (int i = 0; i < 64; i++) { p = eye + ray * d; float m = map(p); near = min(near, m); if (m < .002 || d > 6.) break; d += m * .82; }
  vec3 back = mix(mix(vec3(.028, .012, .016), vec3(.20, .014, .035), close * close), vec3(.028, .01, .014), smoothstep(.1, 1.9, length(wall))) + vec3(.38, .015, .05) * exp(-near * 5.) * (.45 + .4 * sq) * mix(.6, 1., close);
  if (d < 6.) {
    vec3 n = normal(p), r = reflect(ray, n); float face = max(dot(-ray, n), 0.), rim = pow(1. - face, 4.), thick = smoothstep(0., .5, -map(p + ray * .5));
    vec3 body = mix(vec3(.86, .05, .1), vec3(.27, 0., .03), thick) * (.3 + .75 * max(dot(n, normalize(vec3(-.5, .8, .6))), 0.));
    back = body + room(r) * (.1 + .9 * rim) + vec3(.55, .03, .07) * rim * .7 + vec3(.3, .01, .02) * sq * face;
  }
  back = back / (1. + back * .32); color = vec4(pow(back, vec3(.88)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1);
}`;
if (gl) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program); gl.bindVertexArray(gl.createVertexArray());
  const at = Object.fromEntries(["size", "hand", "place", "t", "sq", "force", "twin"].map((n) => [n, gl.getUniformLocation(program, n)]));
  // Start small and sharpen while frames arrive on time, so a slow card never has to draw a big one.
  let top = Math.min(devicePixelRatio, 1.5), scale = .25, stalls = 0, quick = 0, seen = true, slow = 0, time = 0, last = 0; const hand = [1.6, -.5], goal = [1.6, -.5];
  const fit = () => { canvas.width = canvas.clientWidth * scale; canvas.height = canvas.clientHeight * scale; gl.viewport(0, 0, canvas.width, canvas.height); if (still) paint(0); };
  addEventListener("pointermove", (e) => { const b = canvas.getBoundingClientRect(), m = Math.min(b.width, b.height); const [x, y, z] = pulse.place ?? [0, 0, 1]; goal[0] = ((2 * (e.clientX - b.left) - b.width) / m - x) / z * 1.35; goal[1] = ((-(2 * (e.clientY - b.top) - b.height) / m - y) / z - .16) * 1.35; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen && !still) { seen = true; last = 0; requestAnimationFrame(paint); } seen = e.isIntersecting; }).observe(canvas);
  function paint(now) {
    const gap = last ? Math.max(0, now - last) : 0, dt = Math.min(.05, gap / 1000); last = now;
    // Three frames in a row over a quarter of a second: this card can't animate it, so stop on this one.
    stalls = gap > 250 && gap < 10000 ? stalls + 1 : 0; if (stalls === 3) { still = true; fit(); return; } time += dt * (pulse.cold ? .3 : pulse.flat ? .12 : 1);
    // Drop resolution, not frames, on a slow graphics card.
    if (scale < top) { quick = gap > 0 && gap < 40 ? quick + 1 : 0; if (quick === 4) { scale = Math.min(top, scale * 1.6); quick = 0; fit(); } }
    slow = dt > .04 ? slow + 1 : Math.max(0, slow - 1); if (slow > 12 && scale > .25) { top = scale *= .7; slow = 0; fit(); }
    hand.forEach((v, i) => hand[i] += (goal[i] - v) * Math.min(1, dt * 5));
    gl.uniform2f(at.size, canvas.width, canvas.height); gl.uniform2f(at.hand, ...hand); gl.uniform3f(at.place, ...(pulse.place ?? [0, 0, 1])); gl.uniform1f(at.t, time + 4); gl.uniform1f(at.sq, squeeze()); gl.uniform1f(at.force, pulse.force); gl.uniform1f(at.twin, +pulse.twin);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (seen && !still) requestAnimationFrame(paint);
  }
  new ResizeObserver(fit).observe(canvas); if (!still) requestAnimationFrame(paint);
}
